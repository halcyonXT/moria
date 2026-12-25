import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import SUNDER from '../assets/sunder.mp3';
import SACRIFICE from '../assets/sacrifice.mp3';
import Animations from './Animations';
import { getVolume } from '../settings';
import { getEnemyAction } from './enemyAI';
import {
    boardSize, HAND_MAX, TROOPS_MAX, CARDS_PER_DRAW, POINTS_PER_TURN, POINT_COST, RESOURCE_MAX, KARMA_MAX, KARMA_COST,
    clamp, createCard, getOtherSide, getMovement, getTargets, getControl, getTerritory, getTints, getTroopCount, getMarks,
    resolveAttack, regenerate, exhaust, getSummonKey, imbueCard, enchantCard,
} from './rules';

const GameContext = createContext(null);

// ---------- constants ----------

const PLAYER = "blue";
const ENEMY = "red";
const ENEMY_DELAY = 700; // ms between enemy actions

const PEACE_KARMA = 5;
const TERRITORY_KARMA = 4; // the most you can gain or lose from territory
const TERRITORY_LEAD = 100; // how many points ahead you need to be to get all of it

const NOTHING_SELECTED = { id: "none" };
const TURN_DEFAULT = { side: PLAYER, points: POINTS_PER_TURN, peace: true };
const RESOURCES_DEFAULT = { soul: 0, blood: 0, karma: 100 };

// ---------- helpers ----------

/** luck is 0 to 1. Rolls 0-1 at 10 karma, 1-2 at 50, 1-3 at 80, 1-4 at 100 */
const getKarmaRoll = (karma, luck) => {
    const min = karma >= 40 ? 1 : 0;
    const max = 1 + Math.round(karma / 35);
    return min + Math.floor(luck * (max - min + 1));
};

/** [4, 5] becomes { 4: true, 5: true } */
const toLookup = (tiles) => Object.fromEntries(tiles.map((tile) => [tile, true]));

const playSfx = (src, onDone) => {
    const sfx = new Audio(src);
    sfx.volume = getVolume("effects");
    sfx.addEventListener('ended', onDone, { once: true });
    sfx.play().catch(onDone); // if the sound can't play, still finish the action
};

// ---------- provider ----------

export function GameProvider({ children }) {
    const [turn, setTurn] = useState(TURN_DEFAULT);
    const [hands, setHands] = useState({ blue: [], red: [] });
    const [board, setBoard] = useState({});
    const [selected, setSelected] = useState(NOTHING_SELECTED);
    const [resources, setResources] = useState({ blue: RESOURCES_DEFAULT, red: RESOURCES_DEFAULT });

    // rolled once per turn, so the forecast always matches what you get
    const [karmaLuck, setKarmaLuck] = useState(() => Math.random());

    // tiles that can't be clicked while an animation plays on them
    const lockedTiles = useRef(new Set());

    const isPlayerTurn = turn.side === PLAYER;
    const canAfford = (action) => turn.points >= POINT_COST[action];

    // ----- what the board shows -----

    const getCardMovement = (card) => getMovement(card, board);
    const getCardTargets = (card) => getTargets(card, board);
    const getCardControl = (card) => getControl(card);

    const isMineSelected = selected.side === PLAYER;
    const moveAction = selected.index ? "move" : "place";
    const boardAvailable = isMineSelected && canAfford(moveAction) ? toLookup(getCardMovement(selected)) : {};
    const boardTargets = isMineSelected && canAfford("attack") ? toLookup(getCardTargets(selected)) : {};

    const tints = useMemo(() => getTints(board), [board]);
    const territory = useMemo(() => getTerritory(tints), [tints]);
    const marks = useMemo(() => getMarks(board, turn.side), [board, turn.side]);

    const troops = { blue: getTroopCount(board, "blue"), red: getTroopCount(board, "red") };

    // ----- resources and karma -----

    /** getChanges receives that side's resources and returns the ones to change */
    const changeResources = (side, getChanges) => {
        setResources(prev => ({
            ...prev,
            [side]: { ...prev[side], ...getChanges(prev[side]) },
        }));
    };

    const spendPoints = (action, { breaksPeace = false } = {}) => {
        setTurn(prev => ({
            ...prev,
            points: prev.points - POINT_COST[action],
            peace: prev.peace && !breaksPeace,
        }));
    };

    /** what the current side's karma changes by when their turn ends */
    const forecast = useMemo(() => {
        const { side } = turn;
        const lead = clamp((territory[side] - territory[getOtherSide(side)]) / TERRITORY_LEAD, -1, 1);

        const fromTerritory = Math.round(lead * TERRITORY_KARMA);
        const fromRoll = getKarmaRoll(resources[side].karma, karmaLuck);
        const fromPeace = turn.peace ? PEACE_KARMA : 0;

        return {
            side,
            territory: fromTerritory,
            roll: fromRoll,
            peace: fromPeace,
            total: fromTerritory + fromRoll + fromPeace,
        };
    }, [turn, territory, resources, karmaLuck]);

    // ----- actions, used by both you and the enemy -----

    const draw = () => {
        const { side } = turn;
        const count = Math.min(CARDS_PER_DRAW, HAND_MAX - hands[side].length);
        if (count <= 0 || !canAfford("draw")) return;

        const cards = Array.from({ length: count }, () => createCard(side));
        setHands(prev => ({ ...prev, [side]: [...cards, ...prev[side]] }));
        spendPoints("draw");
    };

    const place = (card, to) => {
        setHands(prev => ({ ...prev, [card.side]: prev[card.side].filter(({ id }) => id !== card.id) }));
        setBoard(prev => ({ ...prev, [to]: exhaust({ ...card, index: to }) }));
        spendPoints("place");
    };

    const move = (card, to) => {
        setBoard(prev => {
            const next = { ...prev, [to]: exhaust({ ...prev[card.index], index: to }) };
            delete next[card.index];
            return next;
        });
        spendPoints("move");
    };

    const attack = (from, to) => {
        const { side } = board[from];
        const { board: nextBoard, leftover } = resolveAttack(board, from, to);

        Animations.attack.begin(from, to);
        setBoard(nextBoard);
        changeResources(side, ({ blood, soul }) => ({
            blood: Math.min(blood + leftover.blood, RESOURCE_MAX),
            soul: Math.min(soul + leftover.soul, RESOURCE_MAX),
        }));
        spendPoints("attack", { breaksPeace: true });
    };

    const endTurn = () => {
        const nextSide = getOtherSide(turn.side);
        changeResources(turn.side, ({ karma }) => ({
            karma: clamp(karma + forecast.total, 0, KARMA_MAX),
        }));
        setKarmaLuck(Math.random());
        setSelected(NOTHING_SELECTED);
        setBoard(prev => regenerate(prev, nextSide));
        setTurn({ ...TURN_DEFAULT, side: nextSide });
    };

    // ----- sunder and sacrifice -----

    const removeFromBoard = (index) => {
        setBoard(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    const canConsume = (type, card) => (
        !!card.index && canAfford("consume") && resources[turn.side].karma >= KARMA_COST[type]
    );

    /** takes the card's soul or blood, pays for it and locks its tile */
    const consume = (type, card) => {
        changeResources(turn.side, (current) => ({
            [type]: Math.min(current[type] + card.stats[type], RESOURCE_MAX),
            karma: current.karma - KARMA_COST[type],
        }));
        spendPoints("consume", { breaksPeace: true });
        lockedTiles.current.add(card.index);
        setSelected(NOTHING_SELECTED);
    };

    const sacrifice = (card) => {
        if (!canConsume("blood", card)) return;
        const { index } = card;
        const endAnimation = Animations.sacrifice.begin(card);

        consume("blood", card);
        playSfx(SACRIFICE, () => {
            endAnimation();
            removeFromBoard(index);
            lockedTiles.current.delete(index);
        });
    };

    const sunder = (card) => {
        if (!canConsume("soul", card)) return;
        const { index } = card;
        const revealTile = Animations.sunder.begin(card);
        if (!revealTile) return;

        consume("soul", card);
        playSfx(SUNDER, () => {
            removeFromBoard(index);
            // give React time to render the empty tile
            setTimeout(() => {
                revealTile();
                lockedTiles.current.delete(index);
            }, 100);
        });
    };

    // ----- summon, imbue and enchant -----

    /** type is "blood" or "soul" */
    const canSummon = (type) => {
        const { side } = turn;
        return canAfford("summon") && resources[side][type] >= RESOURCE_MAX && hands[side].length < HAND_MAX;
    };

    /** spends the full bar and puts the summon in the hand */
    const summon = (type) => {
        if (!canSummon(type)) return;
        const { side } = turn;
        const card = createCard(side, getSummonKey(type, resources[side].karma));
        setHands(prev => ({ ...prev, [side]: [card, ...prev[side]] }));
        changeResources(side, () => ({ [type]: 0 }));
        spendPoints("summon");
    };

    /** the card has to be on the board and yours, with some of the resource to spend */
    const canUpgrade = (action, type, card) => (
        !!card.index && card.side === turn.side && canAfford(action) && resources[turn.side][type] > 0
    );

    /** spends all of the resource on the card */
    const upgrade = (action, type, card, getUpgraded) => {
        if (!canUpgrade(action, type, card)) return;
        const { side } = turn;
        const upgraded = getUpgraded(board[card.index], resources[side][type], resources[side].karma);
        setBoard(prev => ({ ...prev, [card.index]: upgraded }));
        changeResources(side, () => ({ [type]: 0 }));
        spendPoints(action);
        setSelected(NOTHING_SELECTED);
    };

    const imbue = (card) => upgrade("imbue", "blood", card, imbueCard);
    const enchant = (card) => upgrade("enchant", "soul", card, enchantCard);

    // ----- your clicks -----

    const select = (index, card) => {
        if (!isPlayerTurn || lockedTiles.current.has(index)) return;

        if (boardTargets[index]) {
            attack(selected.index, index);
            setSelected(NOTHING_SELECTED);
        } else if (card) { // clicking the selected card again deselects it
            setSelected(card.id === selected.id ? NOTHING_SELECTED : card);
        } else if (boardAvailable[index]) {
            if (selected.index) move(selected, index);
            else place(selected, index);
            setSelected(NOTHING_SELECTED);
        }
    };

    // ----- the enemy's turn -----

    // does one action, then this runs again with the new state until it has nothing left to do
    useEffect(() => {
        if (turn.side !== ENEMY) return;

        const timer = setInterval(() => {
            if (lockedTiles.current.size > 0) return; // wait for sunder and sacrifice to finish
            clearInterval(timer);

            const action = getEnemyAction({ board, hand: hands[ENEMY], turn, resources: resources[ENEMY] });
            if (!action) return endTurn();
            const { type, card, to, resource } = action;
            if (type === "attack") attack(card.index, to);
            if (type === "place") place(card, to);
            if (type === "move") move(card, to);
            if (type === "draw") draw();
            if (type === "summon") summon(resource);
            if (type === "imbue") imbue(card);
            if (type === "enchant") enchant(card);
            if (type === "sunder") sunder(card);
            if (type === "sacrifice") sacrifice(card);
        }, ENEMY_DELAY);

        return () => clearInterval(timer);
    }, [turn, board, hands, resources, forecast]);

    const value = {
        boardSize,
        board,
        boardAvailable,
        boardTargets,
        territory,
        tints,
        marks,
        troops,
        troopsMax: TROOPS_MAX,
        forecast,
        hand: hands[PLAYER],
        enemyHand: hands[ENEMY],
        selected,
        turn,
        ...resources[PLAYER], // your soul, blood, karma
        enemyResources: resources[ENEMY],
        getCardMovement,
        getCardTargets,
        getCardControl,
        select,
        canSummon: (type) => isPlayerTurn && canSummon(type),
        canImbue: isPlayerTurn && canUpgrade("imbue", "blood", selected),
        canEnchant: isPlayerTurn && canUpgrade("enchant", "soul", selected),
        // the buttons, they only work on your turn
        draw: () => { if (isPlayerTurn) draw(); },
        endTurn: () => { if (isPlayerTurn) endTurn(); },
        sunder: () => { if (isPlayerTurn) sunder(selected); },
        sacrifice: () => { if (isPlayerTurn) sacrifice(selected); },
        summon: (type) => { if (isPlayerTurn) summon(type); },
        imbue: () => { if (isPlayerTurn) imbue(selected); },
        enchant: () => { if (isPlayerTurn) enchant(selected); },
    };

    return (
        <GameContext.Provider value={value}>
            {children}
        </GameContext.Provider>
    );
}

export function useGame() {
    const ctx = useContext(GameContext);
    if (!ctx) throw new Error('useGame must be used inside a <GameProvider>');
    return ctx;
}
