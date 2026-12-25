import { CARDS, getRandomCard } from '../cards';

// ---------- constants ----------

export const boardSize = 9;
export const tileCount = boardSize * boardSize; // tiles are indexed 1 to 81

export const HAND_MAX = 6;
export const CARDS_PER_DRAW = 2;
export const POINTS_PER_TURN = 3;
export const POINT_COST = { draw: 1, place: 1, move: 0.5, attack: 1, consume: 1, summon: 1, imbue: 1, enchant: 1 };

export const RESOURCE_MAX = 10;
export const KARMA_MAX = 100;

// strongest first, high karma summons from the start of the list
const SUMMONS = {
    soul: ["magistrate", "jenstrinity", "wraith", "xix"], // Pike, Jen, Ashkarai, XIX
    blood: ["raziel", "bbiron", "sever", "blaspheme"], // Raziel, Iron, Sever, Azar
};

// strongest first, power is how good the enchant has to be to give it
const BLESSINGS = [
    { key: "preservation", power: 0.7 },
    { key: "recovery2", power: 0.4 },
    { key: "recovery", power: 0.15 },
];

// every imbue point goes to a random one of these, so attack is the rarest
const IMBUE_STATS = ["blood", "blood", "defense", "defense", "attack"];
const MAX_STATS = { blood: "maxBlood", soul: "maxSoul", defense: "maxDefense" };

const HOLLOWS = ["owl", "penance", "excess", "despot", "apparition"];
const DAMAGE_ORDER = ["defense", "blood", "soul"];
const TURN_AFFLICTIONS = ["wounded", "exhausted"]; // these clear when the card's side ends its turn

const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [ 0, -1],          [ 0, 1],
    [ 1, -1], [ 1, 0], [ 1, 1],
];

// ---------- helpers ----------

export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

export const getOtherSide = (side) => side === "blue" ? "red" : "blue";

export const isHollow = (card) => HOLLOWS.includes(card.key);

export const isExhausted = (card) => card.afflictions.includes("exhausted");

export const exhaust = (card) => ({ ...card, afflictions: [...card.afflictions, "exhausted"] });

export const getHealth = ({ stats }) => stats.defense + stats.blood + stats.soul;

const getRow = (tile) => Math.floor((tile - 1) / boardSize);
const getCol = (tile) => (tile - 1) % boardSize;

/** distance in steps, where a diagonal step counts as one */
export const getDistance = (a, b) => (
    Math.max(Math.abs(getRow(a) - getRow(b)), Math.abs(getCol(a) - getCol(b)))
);

export const createCard = (side, key = getRandomCard()) => {
    const base = CARDS[key];
    return {
        id: Math.random().toString(36).slice(2),
        key,
        side,
        index: null, // null while in hand
        traits: [], // blessings
        afflictions: [],
        stats: {
            ...base,
            maxBlood: base.blood,
            maxSoul: base.soul,
            maxDefense: base.defense,
        },
    };
};

// ---------- movement and attack range ----------

/** visits every tile in a card's range; return false from visit to stop going in that direction */
const walkRange = ({ index, stats: { range } }, visit) => {
    for (const [rowStep, colStep] of DIRECTIONS) {
        const isDiagonal = rowStep !== 0 && colStep !== 0;
        // diagonals reach 1 less, but never below 1
        const reach = isDiagonal && range > 1 ? range - 1 : range;

        for (let step = 1; step <= reach; step++) {
            const row = getRow(index) + rowStep * step;
            const col = getCol(index) + colStep * step;
            const isOnBoard = row >= 0 && row < boardSize && col >= 0 && col < boardSize;
            if (!isOnBoard) break;
            if (visit(row * boardSize + col + 1) === false) break;
        }
    }
};

// each side places cards on its own edge, as many rows deep as the card's range
const getPlacementTiles = (card, board) => {
    const tiles = [];
    for (let tile = 1; tile <= tileCount; tile++) {
        const rowsFromEdge = card.side === "blue" ? boardSize - 1 - getRow(tile) : getRow(tile);
        if (rowsFromEdge < card.stats.range && !board[tile]) tiles.push(tile);
    }
    return tiles;
};

/** every tile the card can go to: its moves if it's on the board, its placements if it's in hand */
export const getMovement = (card, board) => {
    if (isExhausted(card)) return [];
    if (!card.index) return getPlacementTiles(card, board);

    const tiles = [];
    walkRange(card, (tile) => {
        if (board[tile]) return isHollow(card); // only Hollows pass through cards
        tiles.push(tile);
    });
    return tiles;
};

/** every tile with an enemy the card can attack */
export const getTargets = (card, board) => {
    if (!card.index || !card.stats.attack || isExhausted(card)) return [];

    const tiles = [];
    walkRange(card, (tile) => {
        const other = board[tile];
        if (!other) return;
        if (other.side !== card.side) tiles.push(tile);
        return isHollow(card);
    });
    return tiles;
};

// ---------- territory ----------

/** every tile straight behind the card, back to its own edge of the board */
export const getControl = (card) => {
    if (!card.index || isHollow(card)) return [];

    const tiles = [];
    const back = card.side === "blue" ? boardSize : -boardSize;
    for (let tile = card.index + back; tile >= 1 && tile <= tileCount; tile += back) {
        tiles.push(tile);
    }
    return tiles;
};

/** tiles: who controls each tile, blue and red: how many tiles each side controls */
export const getTerritory = (board) => {
    const claimed = { blue: new Set(), red: new Set() };
    for (const card of Object.values(board)) {
        for (const tile of getControl(card)) claimed[card.side].add(tile);
    }

    const territory = { tiles: {}, blue: 0, red: 0 };
    for (const side of ["blue", "red"]) {
        for (const tile of claimed[side]) {
            if (claimed[getOtherSide(side)].has(tile)) continue; // both claim it, nobody gets it
            territory.tiles[tile] = side;
            territory[side]++;
        }
    }
    return territory;
};

/** class name for every tinted tile, for example { 41: "control-blue", 50: "range-purple" } */
export const getTints = (board) => {
    let range = { blue: {}, red: {} };
    let control = { blue: {}, red: {} };
    for (let card of Object.values(board)) {
        walkRange(card, (tile) => {
            range[card.side][tile] = true;
            if (board[tile]) return isHollow(card); // only Hollows reach past the first card
        });
        for (let tile of getControl(card)) control[card.side][tile] = true;
    }

    let outp = {};
    for (let i = 1; i <= tileCount; i++) {
        const isControlled = control.blue[i] || control.red[i];
        const { blue, red } = isControlled ? control : range; // control wins over range
        if (!blue[i] && !red[i]) continue;
        const color = (blue[i] && red[i]) ? "purple" : (blue[i] ? "blue" : "red");
        outp[i] = `${isControlled ? "control" : "range"}-${color}`;
    }
    return outp;
};

// ---------- combat ----------

/** returns the new board, and the blood and soul left over for the attacker's player */
export const resolveAttack = (board, from, to) => {
    const attacker = board[from];
    const target = board[to];
    const next = { ...board, [from]: exhaust(attacker) };

    // defense takes the hit first, then blood, then soul
    const stats = { ...target.stats };
    const lost = {};
    let damage = attacker.stats.attack;
    for (const stat of DAMAGE_ORDER) {
        lost[stat] = Math.min(stats[stat], damage);
        stats[stat] -= lost[stat];
        damage -= lost[stat];
    }

    const hurt = { ...target, stats };
    if (getHealth(hurt) === 0 && hurt.traits.includes("preservation")) {
        stats.defense = 1; // survives once, then the blessing is gone
        hurt.traits = hurt.traits.filter((name) => name !== "preservation");
    }
    if (getHealth(hurt) === 0) {
        delete next[to];
    } else {
        next[to] = { ...hurt, afflictions: [...new Set([...hurt.afflictions, "wounded"])] };
    }

    // lost blood and soul heal the attacker's side, nearest card first, ties are random
    const allies = Object.values(next)
        .filter((card) => card.side === attacker.side)
        .map((card) => ({ index: card.index, order: getDistance(card.index, to) + Math.random() }))
        .sort((a, b) => a.order - b.order);

    const leftover = {};
    for (const [stat, max] of [["blood", "maxBlood"], ["soul", "maxSoul"]]) {
        let pool = lost[stat];
        for (const { index } of allies) {
            const ally = next[index];
            const healed = Math.min(ally.stats[max] - ally.stats[stat], pool);
            if (healed <= 0) continue;
            next[index] = { ...ally, stats: { ...ally.stats, [stat]: ally.stats[stat] + healed } };
            pool -= healed;
        }
        leftover[stat] = pool;
    }

    return { board: next, leftover };
};

/** how much shield and blood a card gets back every turn */
const getRegen = ({ traits }) => {
    if (traits.includes("recovery2")) return 3;
    if (traits.includes("recovery")) return 2;
    return 1;
};

/** runs when a side's turn starts: its cards recover, and the other side's wounds and exhaustion clear */
export const regenerate = (board, side) => {
    const next = { ...board };
    for (const card of Object.values(board)) {
        const { index, stats, afflictions } = card;

        if (card.side !== side) {
            next[index] = { ...card, afflictions: afflictions.filter((name) => !TURN_AFFLICTIONS.includes(name)) };
            continue;
        }

        const isWounded = afflictions.includes("wounded");
        const regen = getRegen(card);
        next[index] = {
            ...card,
            stats: {
                ...stats,
                defense: Math.min(stats.defense + regen, stats.maxDefense),
                blood: isWounded ? stats.blood : Math.min(stats.blood + regen, stats.maxBlood),
            },
        };
    }
    return next;
};

// ---------- summon, imbue and enchant ----------

/** 100-76 karma gives the best summon, 75-51 the second, 50-26 the third, 25-0 the last */
export const getSummonKey = (type, karma) => {
    const pool = SUMMONS[type];
    const step = KARMA_MAX / pool.length;
    return pool[Math.min(Math.floor((KARMA_MAX - karma) / step), pool.length - 1)];
};

/** how much of the spent blood or soul is put to use: 10-20% at 0 karma, 50-100% at 100 karma */
const getYield = (karma) => {
    const min = 0.1 + 0.4 * (karma / KARMA_MAX);
    const max = 0.2 + 0.8 * (karma / KARMA_MAX);
    return min + Math.random() * (max - min);
};

/** raises a stat for good, together with its max */
const raiseStat = (stats, stat, amount) => {
    let outp = { ...stats, [stat]: stats[stat] + amount };
    if (MAX_STATS[stat]) outp[MAX_STATS[stat]] += amount;
    return outp;
};

/** turns blood into permanent stats, always at least 1 */
export const imbueCard = (card, blood, karma) => {
    const points = Math.max(1, Math.round(blood * getYield(karma)));
    // Hollows can't hold blood
    const pool = isHollow(card) ? IMBUE_STATS.filter((stat) => stat !== "blood") : IMBUE_STATS;

    let stats = card.stats;
    for (let i = 0; i < points; i++) {
        stats = raiseStat(stats, pool[~~(Math.random() * pool.length)], 1);
    }
    return { ...card, stats };
};

/** gives the best blessing the card doesn't have yet, and refills lost soul or adds 1 defense */
export const enchantCard = (card, soul, karma) => {
    const power = (soul / RESOURCE_MAX) * getYield(karma);
    let traits = card.traits;
    const blessing = BLESSINGS.find(({ key, power: needed }) => {
        if (key === "recovery" && traits.includes("recovery2")) return false; // already has the better one
        return power >= needed && !traits.includes(key);
    });
    if (blessing?.key === "recovery2") traits = traits.filter((name) => name !== "recovery");
    if (blessing) traits = [...traits, blessing.key];

    const refill = Math.min(soul, card.stats.maxSoul - card.stats.soul);
    const stats = refill > 0
        ? { ...card.stats, soul: card.stats.soul + refill }
        : raiseStat(card.stats, "defense", 1);

    return { ...card, traits, stats };
};
