import { createContext, useContext, useMemo, useRef, useState } from 'react';
import { CARDS, getRandomCard } from '../cards';
import SUNDER from '../assets/sunder.mp3';
import SACRIFICE from '../assets/sacrifice.mp3';
import Animations from './Animations';

const GameContext = createContext(null);

// ---------- constants ----------

const boardSize = 9;
const tileCount = boardSize * boardSize; // tiles are indexed 1 to 81

const RESOURCE_MAX = 10;
const KARMA_COST = { blood: 10, soul: 20 };

const NOTHING_SELECTED = { id: "none" };
const TURN_DEFAULT = { drawMax: 9999, drawn: 0, side: "blue" };

const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [ 0, -1],          [ 0, 1],
    [ 1, -1], [ 1, 0], [ 1, 1],
];

// ---------- helpers ----------

const getUID = () => Math.random().toString(36).slice(2);

const addUnique = (arr, el) => arr.includes(el) ? arr : [...arr, el];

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

const getMovementTiles = ({ index, stats: { range } }, board) => {
    const available = {};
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

            const target = row * boardSize + col + 1;
            if (board[target]) break; // blocked by another card

            available[target] = true;
        }
    }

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

// ---------- provider ----------

export function GameProvider({ children }) {
    const [turn, setTurn] = useState(TURN_DEFAULT);
    const [hand, setHand] = useState([]);
    const [enemyHand, setEnemyHand] = useState([]);
    const [board, setBoard] = useState({});
    const [selected, setSelected] = useState(NOTHING_SELECTED);
    const [resources, setResources] = useState({ soul: 0, blood: 0, karma: 100 });

    // tiles that can't be clicked while an animation plays on them
    const lockedTiles = useRef(new Set());

    const boardAvailable = useMemo(() => getAvailableTiles(selected, board), [selected, board]);

    // ----- sunder and sacrifice -----

    const removeFromBoard = (index) => {
        setBoard(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    const canConsume = (type) => (
        selected.id !== "none" && selected.index && resources.karma >= KARMA_COST[type]
    );

    /** takes the selected card's soul or blood, pays the karma and locks its tile */
    const consumeSelected = (type) => {
        const amount = selected.stats[type];
        setResources(prev => ({
            ...prev,
            [type]: Math.min(prev[type] + amount, RESOURCE_MAX),
            karma: prev.karma - KARMA_COST[type],
        }));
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

    const endTurn = () => {
        setTurn(prev => ({ ...TURN_DEFAULT, side: prev.side === "blue" ? "red" : "blue" }));
    };

    const value = {
        boardSize,
        board,
        boardAvailable,
        hand,
        setHand,
        enemyHand,
        selected,
        turn,
        ...resources, // soul, blood, karma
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