import { createContext, useContext, useMemo, useRef, useState, useEffect } from 'react';
import { CARDS, getRandomCard } from '../cards';
import SUNDER from '../assets/sunder.mp3';
import SACRIFICE from '../assets/sacrifice.mp3';
import Animations from './Animations';

const GameContext = createContext(null);

// ---------- constants ----------

const boardSize = 9;
const tileCount = boardSize * boardSize; // tiles are indexed 1 to 81

const RESOURCE_MAX = 10;
const KARMA_MAX = 100;
const KARMA_COST = { blood: 10, soul: 20 };
const PEACE_KARMA = 10;
const TERRITORY_KARMA = 10; // gained at full control, lost if the enemy has it

const NOTHING_SELECTED = { id: "none" };
const TURN_DEFAULT = { drawMax: 9999, drawn: 0, side: "blue", peace: true };

const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [ 0, -1],          [ 0, 1],
    [ 1, -1], [ 1, 0], [ 1, 1],
];

// ---------- helpers ----------

const getUID = () => Math.random().toString(36).slice(2);

const addUnique = (arr, el) => arr.includes(el) ? arr : [...arr, el];

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

// Hollows are the only cards with no blood and no soul
const isHollow = ({ stats }) => !stats.maxBlood && !stats.maxSoul;

const createCard = (side) => {
    const key = getRandomCard();
    const base = CARDS[key];
    return {
        id: getUID(),
        key,
        side,
        index: null, // null while in hand
        traits: null,
        afflictions: [],
        stats: {
            ...base,
            maxBlood: base.blood,
            maxSoul: base.soul,
            maxDefense: base.defense,
        },
    };
};

const playSfx = (src, onDone) => {
    const sfx = new Audio(src);
    sfx.addEventListener('ended', onDone, { once: true });
    sfx.play().catch(onDone); // if the sound can't play, still finish the action
};

// ---------- range ----------

/** visits every tile in a card's range; return false from visit to stop going in that direction */
const walkRange = ({ index, stats: { range } }, visit) => {
    const startRow = Math.floor((index - 1) / boardSize);
    const startCol = (index - 1) % boardSize;

    for (const [rowStep, colStep] of DIRECTIONS) {
        const isDiagonal = rowStep !== 0 && colStep !== 0;
        // diagonals reach 1 less, but never below 1
        const reach = isDiagonal && range > 1 ? range - 1 : range;

        for (let step = 1; step <= reach; step++) {
            const row = startRow + rowStep * step;
            const col = startCol + colStep * step;
            const isOnBoard = row >= 0 && row < boardSize && col >= 0 && col < boardSize;
            if (!isOnBoard) break;
            if (visit(row * boardSize + col + 1) === false) break;
        }
    }
};

const getMovementTiles = (card, board) => {
    const available = {};
    walkRange(card, (tile) => {
        if (board[tile]) return false; // blocked by another card
        available[tile] = true;
    });
    return available;
};

// a card can be placed on the bottom rows, as many rows as its range
const getPlacementTiles = ({ stats: { range } }, board) => {
    const available = {};
    const firstTile = Math.max(1, tileCount - boardSize * range + 1);

    for (let i = firstTile; i <= tileCount; i++) {
        if (!board[i]) available[i] = true;
    }

    return available;
};

const getAvailableTiles = (card, board) => {
    if (card.id === "none" || card.afflictions.includes("exhausted")) return {};
    return card.index ? getMovementTiles(card, board) : getPlacementTiles(card, board);
};

// ---------- territory ----------

/** tiles: who controls each tile, blue and red: how many tiles each side controls */
const getTerritory = (board) => {
    const power = {}; // above 0 is blue, below 0 is red

    for (const card of Object.values(board)) {
        if (isHollow(card)) continue;
        const { range } = card.stats;
        const strength = card.side === "blue" ? range : -range;
        const addPower = (tile) => { power[tile] = (power[tile] ?? 0) + strength; };

        addPower(card.index);
        walkRange(card, (tile) => {
            addPower(tile);
            return !board[tile]; // reaches the first card in the way, but not past it
        });
    }

    const territory = { tiles: {}, blue: 0, red: 0 };
    for (const [tile, value] of Object.entries(power)) {
        if (value === 0) continue; // tied, nobody controls it
        const side = value > 0 ? "blue" : "red";
        territory.tiles[tile] = side;
        territory[side]++;
    }
    return territory;
};

// ---------- karma ----------

/** luck is 0 to 1. Rolls 1-3 at 10 karma, 5-10 at 80, 6-12 at 100 */
const getKarmaRoll = (karma, luck) => {
    const min = Math.max(1, Math.round(karma / 16));
    const max = 2 + Math.round(karma / 10);
    return min + Math.floor(luck * (max - min + 1));
};

// ---------- provider ----------

const RESOURCES_DEFAULT = { soul: 0, blood: 0, karma: 100 };

const getOtherSide = (side) => side === "blue" ? "red" : "blue";

export function GameProvider({ children }) {
    const [turn, setTurn] = useState(TURN_DEFAULT);
    const [hand, setHand] = useState([]);
    const [enemyHand, setEnemyHand] = useState([]);
    const [board, setBoard] = useState({});
    const [selected, setSelected] = useState(NOTHING_SELECTED);
    const [resources, setResources] = useState({ blue: RESOURCES_DEFAULT, red: RESOURCES_DEFAULT });

    // rolled once per turn, so the forecast always matches what you get
    const [karmaLuck, setKarmaLuck] = useState(() => Math.random());

    // tiles that can't be clicked while an animation plays on them
    const lockedTiles = useRef(new Set());

    const boardAvailable = useMemo(() => getAvailableTiles(selected, board), [selected, board]);
    const territory = useMemo(() => getTerritory(board), [board]);

    // ----- resources and karma -----

    /** getChanges receives that side's resources and returns the ones to change */
    const changeResources = (side, getChanges) => {
        setResources(prev => ({
            ...prev,
            [side]: { ...prev[side], ...getChanges(prev[side]) },
        }));
    };

    const breakPeace = () => setTurn(prev => ({ ...prev, peace: false }));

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

    // ----- sunder and sacrifice -----

    const removeFromBoard = (index) => {
        setBoard(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    const canConsume = (type) => (
        selected.id !== "none" && selected.index && resources[turn.side].karma >= KARMA_COST[type]
    );

    /** gives the selected card's soul or blood to the current side, takes the karma and locks the tile */
    const consumeSelected = (type) => {
        const amount = selected.stats[type];
        changeResources(turn.side, (current) => ({
            [type]: Math.min(current[type] + amount, RESOURCE_MAX),
            karma: current.karma - KARMA_COST[type],
        }));
        breakPeace();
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

    // ----- cards -----

    const place = (index, card) => {
        const isFromHand = !card.index;
        if (isFromHand) setHand(prev => prev.filter(item => item.id !== card.id));

        setBoard(prev => {
            const next = { ...prev };
            if (!isFromHand) delete next[card.index];
            next[index] = {
                ...card,
                index,
                // afflictions: isFromHand ? card.afflictions : addUnique(card.afflictions, "exhausted"),
            };
            return next;
        });
    };

    const select = (index, card) => {
        if (lockedTiles.current.has(index)) return;

        if (card) { // clicking the selected card again deselects it
            setSelected(card.id === selected.id ? NOTHING_SELECTED : card);
            return;
        }

        if (!boardAvailable[index]) return;
        place(index, selected);
        setSelected(NOTHING_SELECTED);
    };

    const draw = (isEnemy = false) => {
        if (turn.drawn >= turn.drawMax) return;
        const card = createCard(isEnemy ? "red" : "blue");
        const addToHand = isEnemy ? setEnemyHand : setHand;

        setTurn(prev => ({ ...prev, drawn: prev.drawn + 1 }));
        addToHand(prev => [card, ...prev]);
    };

    // ----- turns -----

    const endTurn = () => {
        changeResources(turn.side, ({ karma }) => ({
            karma: clamp(karma + forecast.total, 0, KARMA_MAX),
        }));
        setKarmaLuck(Math.random());
        setTurn({ ...TURN_DEFAULT, side: getOtherSide(turn.side) });
    };

    // the enemy's turn, for now it just waits and passes
    useEffect(() => {
        if (turn.side !== "red") return;
        const timer = setTimeout(endTurn, 500);
        return () => clearTimeout(timer);
    }, [turn.side, forecast]);

    const value = {
        boardSize,
        board,
        boardAvailable,
        territory,
        forecast,
        hand,
        setHand,
        enemyHand,
        selected,
        turn,
        ...resources.blue, // your soul, blood, karma
        enemyResources: resources.red,
        select,
        place,
        draw,
        sunder,
        sacrifice,
        endTurn,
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