import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import SUNDER from '../assets/sunder.mp3';
import SACRIFICE from '../assets/sacrifice.mp3';
import Animations from './Animations';
import { getEnemyAction } from './enemyAI';
import {
    boardSize, tileCount, HAND_MAX, CARDS_PER_DRAW, POINTS_PER_TURN, POINT_COST, RESOURCE_MAX, KARMA_MAX,
    clamp, createCard, getOtherSide, getMovement, getTargets, getControl, getTerritory, getTints,
    resolveAttack, regenerate, exhaust, getSummonKey, imbueCard, enchantCard,
} from './rules';

const GameContext = createContext(null);

// ---------- constants ----------

const PLAYER = "blue";
const ENEMY = "red";
const ENEMY_DELAY = 700; // ms between enemy actions

const KARMA_COST = { blood: 10, soul: 20 };
const PEACE_KARMA = 5;
const TERRITORY_KARMA = 4; // gained at full control, lost if the enemy has it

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

    const territory = useMemo(() => getTerritory(board), [board]);
    const tints = useMemo(() => getTints(board), [board]);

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
        const lead = (territory[side] - territory[getOtherSide(side)]) / tileCount;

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

    const canConsume = (type) => (
        isPlayerTurn && selected.index && canAfford("consume") && resources[PLAYER].karma >= KARMA_COST[type]
    );

    /** takes the selected card's soul or blood, pays for it and locks its tile */
    const consumeSelected = (type) => {
        const amount = selected.stats[type];
        changeResources(PLAYER, (current) => ({
            [type]: Math.min(current[type] + amount, RESOURCE_MAX),
            karma: current.karma - KARMA_COST[type],
        }));
        spendPoints("consume", { breaksPeace: true });
        lockedTiles.current.add(selected.index);
        setSelected(NOTHING_SELECTED);
    };

    const sacrifice = () => {
        if (!canConsume("blood")) return;
        const { index } = selected;
        const endAnimation = Animations.sacrifice.begin(selected);

        consumeSelected("blood");
        playSfx(SACRIFICE, () => {
            endAnimation();
            removeFromBoard(index);
            lockedTiles.current.delete(index);
        });
    };

    const sunder = () => {
        if (!canConsume("soul")) return;
        const { index } = selected;
        const revealTile = Animations.sunder.begin(selected);
        if (!revealTile) return;

        consumeSelected("soul");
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
    const canSummon = (type) => (
        isPlayerTurn && canAfford("summon") && resources[PLAYER][type] >= RESOURCE_MAX && hands[PLAYER].length < HAND_MAX
    );

    /** spends the full bar and puts the summon in your hand */
    const summon = (type) => {
        if (!canSummon(type)) return;
        const card = createCard(PLAYER, getSummonKey(type, resources[PLAYER].karma));
        setHands(prev => ({ ...prev, [PLAYER]: [card, ...prev[PLAYER]] }));
        changeResources(PLAYER, () => ({ [type]: 0 }));
        spendPoints("summon");
    };

    /** needs one of your cards selected on the board, and some of the resource to spend */
    const canUpgrade = (action, type) => (
        isPlayerTurn && isMineSelected && !!selected.index && canAfford(action) && resources[PLAYER][type] > 0
    );
    const canImbue = canUpgrade("imbue", "blood");
    const canEnchant = canUpgrade("enchant", "soul");

    /** spends all of the resource on the selected card */
    const upgradeSelected = (action, type, getUpgraded) => {
        const { index } = selected;
        const upgraded = getUpgraded(board[index], resources[PLAYER][type], resources[PLAYER].karma);
        setBoard(prev => ({ ...prev, [index]: upgraded }));
        changeResources(PLAYER, () => ({ [type]: 0 }));
        spendPoints(action);
        setSelected(NOTHING_SELECTED);
    };

    const imbue = () => { if (canImbue) upgradeSelected("imbue", "blood", imbueCard); };
    const enchant = () => { if (canEnchant) upgradeSelected("enchant", "soul", enchantCard); };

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

            const action = getEnemyAction({ board, hand: hands[ENEMY], points: turn.points });
            if (!action) endTurn();
            else if (action.type === "attack") attack(action.from, action.to);
            else if (action.type === "place") place(action.card, action.to);
            else if (action.type === "move") move(action.card, action.to);
            else if (action.type === "draw") draw();
        }, ENEMY_DELAY);

        return () => clearInterval(timer);
    }, [turn, board, hands, forecast]);

    const value = {
        boardSize,
        board,
        boardAvailable,
        boardTargets,
        territory,
        tints,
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
        draw: () => { if (isPlayerTurn) draw(); },
        endTurn: () => { if (isPlayerTurn) endTurn(); },
        sunder,
        sacrifice,
        canSummon,
        summon,
        canImbue,
        imbue,
        canEnchant,
        enchant,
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
