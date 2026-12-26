import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import SUNDER from '../assets/audio/sunder.mp3';
import SACRIFICE from '../assets/audio/sacrifice.mp3';
import Animations from './Animations';
import { getSettings, getVolume } from '../settings';
import { chooseCard, getEnemyAction } from './enemyAI';
import { useVanishCheck } from './useVanishCheck';
import {
    boardSize, HAND_MAX, TROOPS_MAX, CARDS_PER_DRAW, POINTS_PER_TURN, POINT_COST, RESOURCE_MAX,
    KARMA_MAX, KARMA_START, KARMA_COST, DOMINION_TURNS,
    clamp, createCard, getOtherSide, getMovement, getTargets, getControl, getTerritory, getTints, getTroopCount, getMarks,
    resolveAttack, regenerate, exhaust, tireFromMoving, getMoveCost, getAttackKarma, rollSummon, canFitSummon, rollHollow, getImbueOptions, getEnchantOptions,
    getImbueRange, getEnchantOdds,
    getLuck, getDrawOdds, rollCards, keepCards, getDoomed, getTithe,
    canHoldPower, getForecast, getGoal, getRound, getShare, getStreak, isDominating, getWinner,
} from './rules';

const GameContext = createContext(null);

// ---------- constants ----------

const PLAYER = "blue";
const ENEMY = "red";

const REVEAL_DELAY = 1100; // ms to see what you picked and what fate did, before it's yours

const HISTORY_MAX = 60; // how many past actions it remembers

const NOTHING_SELECTED = { id: "none" };
const TURN_DEFAULT = { side: PLAYER, points: POINTS_PER_TURN, peace: true, number: 1 };
const RESOURCES_DEFAULT = { soul: 0, blood: 0, karma: KARMA_START };
const STREAKS_DEFAULT = { blue: 0, red: 0 };

// ---------- helpers ----------

/** what you hold while picking a tile for your summon, you only find out who answered once it lands */
const createSummoning = (type) => (
    { id: `summon-${type}`, side: PLAYER, summons: type, index: null, traits: [], afflictions: [], stats: { range: 1 } }
);

/** [4, 5] becomes { 4: true, 5: true } */
const toLookup = (tiles) => Object.fromEntries(tiles.map((tile) => [tile, true]));

const playSfx = (src, onEnd) => {
    let isDone = false;
    const onDone = () => {
        if (isDone) return; // only once, even if the sound fails and ends
        isDone = true;
        onEnd();
    };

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

    // how many turns in a row each side held most of the board
    const [streaks, setStreaks] = useState(STREAKS_DEFAULT);
    const [winner, setWinner] = useState(null); // { side, reason }

    // everything that happened, newest last
    const [history, setHistory] = useState([]);

    // turns since anyone attacked, the enemy gets bored of waiting
    const [calmTurns, setCalmTurns] = useState(0);

    // rolled once per turn, so the forecast always matches what you get
    const [karmaLuck, setKarmaLuck] = useState(() => Math.random());

    // how everything looked before each action you can still take back, newest last
    const [past, setPast] = useState([]);

    // what you're picking from right now: { type, count, cards } for draws, { type, card, options } for imbues and enchants.
    // Once you picked, kept is the list of what stays
    const [offer, setOffer] = useState(null);
    const offerTimer = useRef(null);

    // tiles that can't be clicked while an animation plays on them
    const lockedTiles = useRef(new Set());

    const allowVanishing = useVanishCheck({ board, history });

    const isPlayerTurn = turn.side === PLAYER && !winner;
    const canPlay = isPlayerTurn && !offer; // everything else waits while you're picking
    const getCost = (action, card) => action === "move" ? getMoveCost(card) : POINT_COST[action];
    /** card is only for moves, some of them are free */
    const canAfford = (action, card) => turn.points >= getCost(action, card);

    // ----- what the board shows -----

    const getCardMovement = (card) => getMovement(card, board);
    const getCardTargets = (card) => getTargets(card, board);
    const getCardControl = (card) => getControl(card, board);

    const isMineSelected = selected.side === PLAYER;
    const moveAction = selected.summons ? "summon" : (selected.index ? "move" : "place");
    const boardAvailable = isMineSelected && canAfford(moveAction, selected) ? toLookup(getCardMovement(selected)) : {};
    const boardTargets = isMineSelected && canAfford("attack") ? toLookup(getCardTargets(selected)) : {};

    // what an attack on every target would do, it really runs the attack so it's always right
    const previews = {};
    for (let tile in boardTargets) previews[tile] = resolveAttack(board, selected.index, tile);

    const tints = useMemo(() => getTints(board), [board]);
    const territory = useMemo(() => getTerritory(tints), [tints]);
    const marks = useMemo(() => getMarks(board, turn.side), [board, turn.side]);

    const troops = { blue: getTroopCount(board, "blue"), red: getTroopCount(board, "red") };

    // this turn and the one before it, that's what the arrows and the log show
    const recent = useMemo(() => history.filter((event) => event.turn >= turn.number - 1), [history, turn.number]);

    const goal = getGoal(getRound(turn.number));
    const dominion = {
        turns: DOMINION_TURNS,
        goal,
        blue: { share: getShare(territory, "blue"), streak: streaks.blue, isHolding: isDominating(territory, "blue", goal) },
        red: { share: getShare(territory, "red"), streak: streaks.red, isHolding: isDominating(territory, "red", goal) },
    };

    /** remembers something that happened, turnNumber is only for things that happen as the next turn starts */
    const remember = (event, turnNumber = turn.number) => {
        const id = Math.random().toString(36).slice(2);
        setHistory(prev => [...prev, { id, turn: turnNumber, ...event }].slice(-HISTORY_MAX));
    };

    // ----- resources and karma -----

    /** getChanges receives that side's resources and returns the ones to change */
    const changeResources = (side, getChanges) => {
        setResources(prev => ({
            ...prev,
            [side]: { ...prev[side], ...getChanges(prev[side]) },
        }));
    };

    const spendPoints = (action, { card, breaksPeace = false } = {}) => {
        setTurn(prev => ({
            ...prev,
            points: prev.points - getCost(action, card),
            peace: prev.peace && !breaksPeace,
        }));
    };

    /** what the current side's karma changes by when their turn ends */
    const forecast = useMemo(() => {
        const { side, peace, points } = turn;
        return getForecast({ side, territory, karma: resources[side].karma, luck: karmaLuck, isPeaceful: peace, points, tithe: getTithe(board, side) });
    }, [turn, board, territory, resources, karmaLuck]);

    // ----- undo -----

    /** call it before an action that can be taken back */
    const saveForUndo = () => {
        if (turn.side !== PLAYER) return;
        // a card that's still being sundered or sacrificed is already paid for, undoing something else can't bring it back
        const alive = Object.fromEntries(Object.entries(board).filter(([tile]) => !lockedTiles.current.has(Number(tile))));
        setPast(prev => [...prev, { turn, hands, board: alive, resources, calmTurns, history }]);
    };

    /** call it when something random happens, otherwise you could undo and roll again until you like it */
    const forgetPast = () => setPast([]);

    const undo = () => {
        const last = past.at(-1);
        if (!last || lockedTiles.current.size > 0) return; // wait for sunder and sacrifice to finish
        allowVanishing();
        setTurn(last.turn);
        setHands(last.hands);
        setBoard(last.board);
        setResources(last.resources);
        setCalmTurns(last.calmTurns);
        setHistory(last.history);
        setSelected(NOTHING_SELECTED);
        setPast(prev => prev.slice(0, -1));
    };

    // ----- actions, used by both you and the enemy -----

    const draw = () => {
        const { side } = turn;
        const count = Math.min(CARDS_PER_DRAW, HAND_MAX - hands[side].length);
        if (count <= 0 || !canAfford("draw")) return;

        forgetPast();
        spendPoints("draw");
        const cards = rollCards(side, getLuck(board, side, resources[side].karma));
        if (side === PLAYER) return openOffer({ type: "draw", count, cards });
        takeCards(side, keepCards(cards, chooseCard(cards), count));
    };

    const takeCards = (side, cards) => {
        setHands(prev => ({ ...prev, [side]: [...cards, ...prev[side]] }));
        remember({ side, type: "draw", count: cards.length });
    };

    // ----- picking -----

    const openOffer = (next) => {
        setSelected(NOTHING_SELECTED);
        setOffer(next);
    };

    /** shows what was picked for a moment, then does it */
    const closeOffer = (kept, onEnd) => {
        setOffer(prev => ({ ...prev, kept }));
        offerTimer.current = setTimeout(() => {
            offerTimer.current = null;
            setOffer(null);
            onEnd();
        }, REVEAL_DELAY);
    };

    /** picked is one of the cards for draws, or one of the options for imbues and enchants */
    const pick = (picked) => {
        if (!offer || offerTimer.current) return; // the timer runs once you've picked
        if (offer.type === "draw") {
            const kept = keepCards(offer.cards, picked, offer.count);
            closeOffer(kept, () => takeCards(PLAYER, kept));
        } else {
            closeOffer([picked], () => applyUpgrade(offer.type, picked));
        }
    };

    const place = (card, to) => {
        saveForUndo();
        setHands(prev => ({ ...prev, [card.side]: prev[card.side].filter(({ id }) => id !== card.id) }));
        setBoard(prev => ({ ...prev, [to]: exhaust({ ...card, index: to }) }));
        remember({ side: card.side, type: "place", key: card.key, to });
        spendPoints("place");
    };

    const move = (card, to) => {
        saveForUndo();
        setBoard(prev => {
            const next = { ...prev, [to]: tireFromMoving({ ...prev[card.index], index: to }) };
            delete next[card.index];
            return next;
        });
        remember({ side: card.side, type: "move", key: card.key, from: card.index, to });
        spendPoints("move", { card });
    };

    const attack = (from, to) => {
        const { side, key } = board[from];
        const { board: nextBoard, leftover, damage, isKill, kills, isPunished, fallen } = resolveAttack(board, from, to);

        saveForUndo();
        Animations.attack.begin(from, to);
        for (const { index } of fallen) Animations.death.begin(index);
        setCalmTurns(0);
        setBoard(nextBoard);
        changeResources(side, ({ blood, soul, karma }) => ({
            blood: Math.min(blood + leftover.blood, RESOURCE_MAX),
            soul: Math.min(soul + leftover.soul, RESOURCE_MAX),
            karma: Math.max(karma - getAttackKarma(board[from], kills), 0),
        }));
        remember({ side, type: "attack", key, targetKey: board[to].key, from, to, damage, isKill, gone: fallen.map(({ id }) => id) });
        if (isPunished) remember({ side, type: "retribution", key, targetKey: board[to].key, to: from });
        // whoever got caught in a rite
        for (const other of fallen) {
            if (other.index === to || (other.index === from && isPunished)) continue;
            remember({ side, type: "blast", key: other.key, to: other.index });
        }
        spendPoints("attack", { breaksPeace: true });
    };

    const endTurn = () => {
        forgetPast();
        const { side, number } = turn;
        const nextSide = getOtherSide(side);
        changeResources(side, ({ karma }) => ({
            karma: clamp(karma + forecast.total, 0, KARMA_MAX),
        }));
        setSelected(NOTHING_SELECTED);

        const turnsPlayed = getRound(number);
        const streak = getStreak({ territory, side, streak: streaks[side], turnsPlayed });
        setStreaks(prev => ({ ...prev, [side]: streak }));
        const won = getWinner({ board, side, streak, turnsPlayed });
        if (won) return setWinner(won);

        const hollow = rollHollow(board, nextSide, resources[nextSide].karma);
        if (hollow) remember({ side: nextSide, type: "hollow", key: hollow.key, to: hollow.index }, number + 1);

        setCalmTurns(prev => prev + 1);
        setKarmaLuck(Math.random());
        setBoard(prev => {
            const next = regenerate(prev, nextSide);
            return hollow ? { ...next, [hollow.index]: hollow } : next;
        });
        setTurn({ ...TURN_DEFAULT, side: nextSide, number: number + 1 });
    };

    /** a new match */
    const restart = () => {
        allowVanishing();
        lockedTiles.current.clear();
        clearTimeout(offerTimer.current);
        offerTimer.current = null;
        setOffer(null);
        setTurn(TURN_DEFAULT);
        setHands({ blue: [], red: [] });
        setBoard({});
        setSelected(NOTHING_SELECTED);
        setResources({ blue: RESOURCES_DEFAULT, red: RESOURCES_DEFAULT });
        setStreaks(STREAKS_DEFAULT);
        setHistory([]);
        setPast([]);
        setCalmTurns(0);
        setWinner(null);
    };

    // ----- sunder and sacrifice -----

    const removeFromBoard = ({ id, index }) => {
        setBoard(prev => {
            if (prev[index]?.id !== id) return prev; // someone else stands there now
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    const isOnBoard = (card) => !!card.index && board[card.index]?.id === card.id;

    const canConsume = (type, card) => (
        isOnBoard(card) && card.side === turn.side && canAfford("consume") && resources[turn.side].karma >= KARMA_COST[type]
    );

    /** takes the card's soul or blood, pays for it and locks its tile */
    const consume = (type, card) => {
        saveForUndo();
        changeResources(turn.side, (current) => ({
            [type]: Math.min(current[type] + card.stats[type], RESOURCE_MAX),
            karma: current.karma - KARMA_COST[type],
        }));
        remember({ side: turn.side, type: type === "blood" ? "sacrifice" : "sunder", key: card.key, to: card.index, gone: [card.id] });
        spendPoints("consume", { breaksPeace: true });
        lockedTiles.current.add(card.index);
        setSelected(NOTHING_SELECTED);
    };

    const sacrifice = (card) => {
        if (!canConsume("blood", card)) return;
        const { index } = card;
        const endAnimation = Animations.sacrifice.begin(card);
        if (!endAnimation) return;

        consume("blood", card);
        playSfx(SACRIFICE, () => {
            endAnimation();
            removeFromBoard(card);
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
            removeFromBoard(card);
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
        return canAfford("summon") && resources[side][type] >= RESOURCE_MAX && canFitSummon(board, side);
    };

    /** spends the full bar, whoever answers lands straight on the board */
    const summon = (type, to) => {
        if (!canSummon(type)) return;
        const { side } = turn;
        forgetPast();
        const card = createCard(side, rollSummon(type, getLuck(board, side, resources[side].karma)));
        setBoard(prev => ({ ...prev, [to]: exhaust({ ...card, index: to }) }));
        remember({ side, type: "summon", key: card.key, to });
        changeResources(side, () => ({ [type]: 0 }));
        spendPoints("summon");
    };

    /** the card has to be on the board and yours, with some of the resource to spend */
    const canUpgrade = (action, type, card) => (
        isOnBoard(card) && card.side === turn.side && canHoldPower(card) && canAfford(action) && resources[turn.side][type] > 0
    );

    /** spends all of the resource, then you pick what it turns into */
    const upgrade = (action, type, card, getOptions) => {
        if (!canUpgrade(action, type, card)) return;
        const { side } = turn;
        const { karma, [type]: amount } = resources[side];
        forgetPast();
        const options = getOptions(board[card.index], amount, getLuck(board, side, karma));
        changeResources(side, () => ({ [type]: 0 }));
        spendPoints(action);
        setSelected(NOTHING_SELECTED);

        // even if there's only one, otherwise you wouldn't see what you got
        if (side === PLAYER) return openOffer({ type: action, card, options });
        const best = chooseCard(options.map((option) => option.card));
        applyUpgrade(action, options.find((option) => option.card === best));
    };

    const applyUpgrade = (action, { card, blessing, pact }) => {
        setBoard(prev => ({ ...prev, [card.index]: card }));
        remember({ side: card.side, type: action, key: card.key, to: card.index, blessing, pact });
    };

    const imbue = (card) => upgrade("imbue", "blood", card, getImbueOptions);
    const enchant = (card) => upgrade("enchant", "soul", card, getEnchantOptions);

    // ----- contingency -----

    useEffect(() => {
        const karmas = { blue: resources.blue.karma, red: resources.red.karma };
        for (const { id, index, key, side } of getDoomed(board, karmas)) {
            if (lockedTiles.current.has(index)) continue; // already on its way out
            Animations.death.begin(index);
            removeFromBoard({ id, index });
            setSelected(prev => prev.id === id ? NOTHING_SELECTED : prev); // otherwise you could still move him
            remember({ side, type: "contingency", key, to: index, gone: [id] });
        }
    }, [board, resources]);

    // ----- your clicks -----

    /** lights up the tiles where your summon can land, clicking the button again cancels it */
    const startSummon = (type) => {
        if (!canSummon(type)) return;
        setSelected(selected.summons === type ? NOTHING_SELECTED : createSummoning(type));
    };

    const select = (index, card) => {
        if (!canPlay || lockedTiles.current.has(index)) return;

        if (boardTargets[index]) {
            attack(selected.index, index);
            setSelected(NOTHING_SELECTED);
        } else if (card) { // clicking the selected card again deselects it
            if (card.side !== PLAYER) return; // enemy cards are only there to be attacked
            setSelected(card.id === selected.id ? NOTHING_SELECTED : card);
        } else if (boardAvailable[index]) {
            if (selected.summons) summon(selected.summons, index);
            else if (selected.index) move(selected, index);
            else place(selected, index);
            setSelected(NOTHING_SELECTED);
        }
    };

    // ----- the enemy's turn -----

    // does one action, then this runs again with the new state until it has nothing left to do
    useEffect(() => {
        if (turn.side !== ENEMY || winner) return;

        const timer = setInterval(() => {
            if (lockedTiles.current.size > 0) return; // wait for sunder and sacrifice to finish
            clearInterval(timer);

            const action = getEnemyAction({ board, hand: hands[ENEMY], turn, calmTurns, streaks, resources: resources[ENEMY] });
            if (!action) return endTurn();
            const { type, card, to, resource } = action;
            if (type === "attack") attack(card.index, to);
            if (type === "place") place(card, to);
            if (type === "move") move(card, to);
            if (type === "draw") draw();
            if (type === "summon") summon(resource, to);
            if (type === "imbue") imbue(card);
            if (type === "enchant") enchant(card);
            if (type === "sunder") sunder(card);
            if (type === "sacrifice") sacrifice(card);
        }, getSettings().game.enemyDelay);

        return () => clearInterval(timer);
    }, [turn, board, hands, resources, forecast, calmTurns, streaks, winner]);

    const luck = getLuck(board, PLAYER, resources[PLAYER].karma);

    const value = {
        dev: { setBoard, setHands, setResources, setTurn, forgetPast, allowVanishing }, // only for src/dev, delete them together
        boardSize,
        board,
        boardAvailable,
        boardTargets,
        previews,
        territory,
        tints,
        marks,
        troops,
        troopsMax: TROOPS_MAX,
        forecast,
        recent,
        dominion,
        winner,
        restart,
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
        offer,
        pick,
        // what your buttons would give you right now
        drawOdds: getDrawOdds(luck),
        enchantOdds: getEnchantOdds(resources[PLAYER].soul, luck),
        imbueRange: getImbueRange(resources[PLAYER].blood, luck, selected.imbues),
        canSummon: (type) => canPlay && canSummon(type),
        canImbue: canPlay && canUpgrade("imbue", "blood", selected),
        canUndo: canPlay && past.length > 0,
        canEnchant: canPlay && canUpgrade("enchant", "soul", selected),
        // the buttons, they only work on your turn
        draw: () => { if (canPlay) draw(); },
        endTurn: () => { if (canPlay) endTurn(); },
        undo: () => { if (canPlay) undo(); },
        sunder: () => { if (canPlay) sunder(selected); },
        sacrifice: () => { if (canPlay) sacrifice(selected); },
        summon: (type) => { if (canPlay) startSummon(type); },
        imbue: () => { if (canPlay) imbue(selected); },
        enchant: () => { if (canPlay) enchant(selected); },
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
