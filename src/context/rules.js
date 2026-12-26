import { CARDS } from '../cards';

// ---------- constants ----------

export const boardSize = 9;
export const tileCount = boardSize * boardSize; // tiles are indexed 1 to 81

export const HAND_MAX = 6;
export const TROOPS_MAX = 8; // per side, on the board
export const CARDS_SHOWN = 4; // a draw shows this many, you keep one, fate keeps another and the rest are destroyed
export const CARDS_PER_DRAW = 2;
export const CHOICES = 3; // how many versions of an imbue or enchant you pick from
export const POINTS_PER_TURN = 4;
export const POINT_COST = { draw: 1, place: 1, move: 0.5, attack: 1, consume: 1, summon: 1, imbue: 1, enchant: 1 };

export const RESOURCE_MAX = 10;
export const KARMA_MAX = 100;
export const KARMA_START = 70;
export const KARMA_COST = { blood: 10, soul: 15 }; // blood is sacrifice, soul is sunder
export const ATTACK_KARMA = 1; // every attack
export const KILL_KARMA = 2; // on top of that, if it kills
const PEACE_KARMA = 3;
export const LEFTOVER_KARMA = 2; // for every point you didn't spend
const TERRITORY_KARMA = 3; // the most you can gain or lose from territory
const TERRITORY_LEAD = 100; // how many points ahead you need to be to get all of it

// hold this much of all the territory points for this many of your turns in a row and you win
export const DOMINION_SHARE = { start: 0.9, end: 0.6, rounds: 20 }; // easier every round, so a rush doesn't win but a long match still ends
export const DOMINION_TURNS = 4;
const DOMINION_POINTS = 60; // so one card on an empty board doesn't count
const GRACE_TURNS = 4; // each side gets this many turns to set up before anyone can win

export const RANGE_FALLOFF = 0.2; // damage lost for every tile after the first

// chance for every card in a draw at no karma and at full karma, whatever is left is common
const DRAW_ODDS = {
    uncommon: { cursed: 0.08, calm: 0.28 },
    rare: { cursed: 0, calm: 0.02 },
};
const SANCTITY_LUCK = 15; // rolls act like you have this much more karma
export const CONTINGENCY_KARMA = 50; // at this much or less it dies

// strongest first, high karma leans towards the start of the list
const SUMMONS = {
    soul: ["magistrate", "jenstrinity", "soulaegis", "soulexecutioner", "wraith", "souloracle", "xix"],
    blood: ["raziel", "bloodcolossus", "bbiron", "bloodreaper", "sever", "bloodsiege", "blaspheme"],
};
const SUMMON_SPREAD = 0.38; // higher is more random, close to 0 always gives what your karma deserves

// they show up on their own, the lower your karma the more often. "karma" is the most you can have for it to come
const HOLLOW_VISITS = [
    { karma: 20, keys: ["despot"] },
    { karma: 40, keys: ["penance"] },
    { karma: 60, keys: ["apparition", "skeleton"] },
    { karma: 80, keys: ["owl", "excess"] },
    { karma: 100, keys: ["peace"] },
];
const HOLLOW_CHANCE = { calm: 0.03, cursed: 0.14 }; // at full karma and at none

// what an enchant can offer, power is how good it has to be for the group
const BLESSINGS = [
    { power: 0.5, keys: ["preservation", "zeal"] },
    { power: 0.25, keys: ["recovery2", "retribution"] },
    { power: 0.08, keys: ["recovery", "ward"] },
];
const RETRIBUTION_DAMAGE = 2;

// every imbue point goes to a random one of these, so attack is the rarest
const IMBUE_STATS = ["blood", "blood", "defense", "defense", "attack"];
const MAX_STATS = { blood: "maxBlood", soul: "maxSoul", defense: "maxDefense" };

// what a card is born with
const INNATE_TRAITS = { peace: ["sanctity"] };
const INNATE_AFFLICTIONS = { peace: ["contingency"] };

const HOLLOWS = ["owl", "skeleton", "penance", "excess", "despot", "apparition", "peace"];
const DAMAGE_ORDER = ["defense", "blood", "soul"];
const TURN_AFFLICTIONS = ["wounded", "exhausted", "winded"]; // these clear when the card's side ends its turn

// purple tiles give both sides the same, so they cancel out
const TERRITORY_POINTS = { control: 3, range: 1, contested: 0.5 };

const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [ 0, -1],          [ 0, 1],
    [ 1, -1], [ 1, 0], [ 1, 1],
];

// ---------- helpers ----------

export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

export const getOtherSide = (side) => side === "blue" ? "red" : "blue";

export const isHollow = (card) => HOLLOWS.includes(card.key);

/** the Hollow blessing, goes through other cards as if they weren't there */
const ignoresCollision = (card) => card.traits.includes("hollow");

/** the Hollow curse, can't be imbued or enchanted */
export const canHoldPower = (card) => !card.afflictions.includes("hollow");

export const isExhausted = (card) => card.afflictions.includes("exhausted");

const afflict = (card, name) => ({ ...card, afflictions: [...new Set([...card.afflictions, name])] });

export const exhaust = (card) => afflict(card, "exhausted");

/** moving exhausts a card, but with zeal it can still attack */
export const tireFromMoving = (card) => card.traits.includes("zeal") ? afflict(card, "winded") : exhaust(card);

const pickRandom = (list) => list[~~(Math.random() * list.length)];

export const getHealth = ({ stats }) => stats.defense + stats.blood + stats.soul;

export const getRow = (tile) => Math.floor((tile - 1) / boardSize);
const getCol = (tile) => (tile - 1) % boardSize;

/** distance in steps, where a diagonal step counts as one */
export const getDistance = (a, b) => (
    Math.max(Math.abs(getRow(a) - getRow(b)), Math.abs(getCol(a) - getCol(b)))
);

export const createCard = (side, key) => {
    const base = CARDS[key];
    return {
        id: Math.random().toString(36).slice(2),
        key,
        side,
        index: null, // null while in hand
        traits: [...(isHollow({ key }) ? ["hollow"] : []), ...(INNATE_TRAITS[key] ?? [])], // blessings
        afflictions: [...(isHollow({ key }) ? ["hollow"] : []), ...(INNATE_AFFLICTIONS[key] ?? [])], // curses
        stats: {
            ...base,
            maxBlood: base.blood,
            maxSoul: base.soul,
            maxDefense: base.defense,
        },
    };
};

// ---------- luck and draws ----------

/** what every roll uses instead of plain karma, it can go over 100 */
export const getLuck = (board, side, karma) => {
    const isSanctified = Object.values(board).some((card) => card.side === side && card.traits.includes("sanctity"));
    return karma + (isSanctified ? SANCTITY_LUCK : 0);
};

const getTier = ({ rarity }) => {
    if (rarity <= 10) return "rare";
    return rarity <= 50 ? "uncommon" : "common";
};

/** the chance of every tier for one card, they add up to 1 */
export const getDrawOdds = (luck) => {
    const getChance = ({ cursed, calm }) => cursed + (calm - cursed) * (luck / KARMA_MAX);
    const uncommon = getChance(DRAW_ODDS.uncommon);
    const rare = getChance(DRAW_ODDS.rare);
    return { common: 1 - uncommon - rare, uncommon, rare };
};

const rollTier = (luck) => {
    const odds = getDrawOdds(luck);
    let roll = Math.random();
    return Object.keys(odds).find((tier) => (roll -= odds[tier]) <= 0) ?? "common";
};

/** the cards a draw shows, never the same one twice */
export const rollCards = (side, luck) => {
    let keys = [];
    while (keys.length < CARDS_SHOWN) {
        const tier = rollTier(luck);
        // rarity 0 can't be drawn
        const key = pickRandom(Object.keys(CARDS).filter((name) => CARDS[name].rarity > 0 && getTier(CARDS[name]) === tier));
        if (key && !keys.includes(key)) keys.push(key);
    }
    return keys.map((key) => createCard(side, key));
};

/** the one that was picked, and fate picks the rest */
export const keepCards = (cards, picked, count) => {
    const others = cards.filter((card) => card !== picked).sort(() => Math.random() - 0.5);
    return [picked, ...others.slice(0, count - 1)];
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

export const getTroopCount = (board, side) => Object.values(board).filter((card) => card.side === side).length;

// each side places cards on its own edge, as many rows deep as the card's range, but never on enemy territory
const getPlacementTiles = (card, board) => {
    if (getTroopCount(board, card.side) >= TROOPS_MAX) return [];

    const tints = getTints(board);
    const enemy = getOtherSide(card.side);
    const tiles = [];
    for (let tile = 1; tile <= tileCount; tile++) {
        const rowsFromEdge = card.side === "blue" ? boardSize - 1 - getRow(tile) : getRow(tile);
        if (rowsFromEdge >= card.stats.range || board[tile]) continue;
        if (!tints[tile]?.endsWith(enemy)) tiles.push(tile); // purple is fine
    }
    return tiles;
};

/** every tile the card can go to: its moves if it's on the board, its placements if it's in hand */
export const getMovement = (card, board) => {
    if (isExhausted(card) || card.afflictions.includes("winded")) return [];
    if (!card.index) return getPlacementTiles(card, board);

    const tiles = [];
    walkRange(card, (tile) => {
        if (board[tile]) return ignoresCollision(card);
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
        return ignoresCollision(card);
    });
    return tiles;
};

// ---------- territory ----------

/** every tile straight behind the card, back to its own edge or to the first card in the way */
export const getControl = (card, board) => {
    if (!card.index || isHollow(card)) return [];

    const tiles = [];
    const back = card.side === "blue" ? boardSize : -boardSize;
    for (let tile = card.index + back; tile >= 1 && tile <= tileCount; tile += back) {
        if (board[tile]) break;
        tiles.push(tile);
    }
    return tiles;
};

/** class name for every tinted tile, for example { 41: "control-blue", 50: "range-purple" } */
export const getTints = (board) => {
    let range = { blue: {}, red: {} };
    let control = { blue: {}, red: {} };
    for (let card of Object.values(board)) {
        walkRange(card, (tile) => {
            range[card.side][tile] = true;
            if (board[tile]) return ignoresCollision(card);
        });
        for (let tile of getControl(card, board)) control[card.side][tile] = true;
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

/** how many territory points each side has, it uses the tints so what you see is what you get */
export const getTerritory = (tints) => {
    let outp = { blue: 0, red: 0 };
    for (let tint of Object.values(tints)) {
        const [type, color] = tint.split("-");
        if (color === "purple") {
            outp.blue += TERRITORY_POINTS.contested;
            outp.red += TERRITORY_POINTS.contested;
        } else {
            outp[color] += TERRITORY_POINTS[type];
        }
    }
    return outp;
};

// ---------- karma ----------

/** luck is 0 to 1. Fate pulls everyone to the middle: rolls 4 to 6 at no karma, 1 to 3 at 50, -2 to 0 at 100 */
const getKarmaRoll = (karma, luck) => {
    const middle = Math.round(5 - karma * 0.06);
    return middle - 1 + Math.floor(luck * 3);
};

/** what a side's karma changes by when its turn ends, and where it comes from */
export const getForecast = ({ side, territory, karma, luck, isPeaceful, points }) => {
    const lead = clamp((territory[side] - territory[getOtherSide(side)]) / TERRITORY_LEAD, -1, 1);
    const fromTerritory = Math.round(lead * TERRITORY_KARMA);
    const fromRoll = getKarmaRoll(karma, luck);
    const fromPeace = isPeaceful ? PEACE_KARMA : 0;
    const fromLeftover = points * LEFTOVER_KARMA;
    return {
        side,
        territory: fromTerritory,
        roll: fromRoll,
        peace: fromPeace,
        leftover: fromLeftover,
        total: fromTerritory + fromRoll + fromPeace + fromLeftover,
    };
};

// ---------- winning ----------

/** how much of all the territory points a side has, from 0 to 1 */
export const getShare = (territory, side) => {
    const total = territory.blue + territory.red;
    return total ? territory[side] / total : 0.5;
};

export const isDominating = (territory, side, goal) => (
    getShare(territory, side) >= goal && territory[side] >= DOMINION_POINTS
);

/** a round is one turn for each side */
export const getRound = (turnNumber) => Math.ceil(turnNumber / 2);

/** how much of the territory you need this round, from 0 to 1 */
export const getGoal = (round) => {
    const { start, end, rounds } = DOMINION_SHARE;
    return start + (end - start) * clamp((round - 1) / (rounds - 1), 0, 1);
};

/** how many turns in a row a side has held the board, counting the one it's ending now */
export const getStreak = ({ territory, side, streak, turnsPlayed }) => (
    turnsPlayed > GRACE_TURNS && isDominating(territory, side, getGoal(turnsPlayed)) ? streak + 1 : 0
);

/** checked when a side ends its turn, returns { side, reason } or null */
export const getWinner = ({ board, side, streak, turnsPlayed }) => {
    if (streak >= DOMINION_TURNS) return { side, reason: "dominion" };
    // Hollows don't count, otherwise you'd have to chase them around forever
    const hasTroops = Object.values(board).some((card) => card.side === side && !isHollow(card));
    if (turnsPlayed > GRACE_TURNS && !hasTroops) return { side: getOtherSide(side), reason: "slaughter" };
    return null;
};

// ---------- threats ----------

/** attacks get weaker the further they go */
export const getDamage = (attacker, target) => {
    const tilesAfterFirst = getDistance(attacker.index, target.index) - 1;
    let damage = attacker.stats.attack * (1 - RANGE_FALLOFF * tilesAfterFirst);
    if (target.traits.includes("ward")) damage -= 1;
    return Math.max(1, Math.round(damage));
};

/** every card that could get hit, as { tile: [damage, damage] } */
export const getThreats = (attackers, board) => {
    let outp = {};
    for (let card of attackers) {
        for (let tile of getTargets(card, board)) outp[tile] = [...(outp[tile] ?? []), getDamage(card, board[tile])];
    }
    return outp;
};

/** the most damage one turn can do, every attack costs a point so only the strongest few count */
export const getTurnDamage = (hits = []) => (
    [...hits].sort((a, b) => b - a).slice(0, POINTS_PER_TURN / POINT_COST.attack).reduce((total, n) => total + n, 0)
);

export const rest = (card) => ({ ...card, afflictions: card.afflictions.filter((name) => name !== "exhausted" && name !== "winded") });

/** every card in range of an attack, as { tile: "hit" } or { tile: "deadly" } if it could die in one turn */
export const getMarks = (board, turnSide) => {
    // whoever is waiting for their turn will be rested by then, whoever is playing only has what's left
    const attackers = Object.values(board).map((card) => card.side === turnSide ? card : rest(card));
    let outp = {};
    for (let [tile, hits] of Object.entries(getThreats(attackers, board))) {
        outp[tile] = getTurnDamage(hits) >= getHealth(board[tile]) ? "deadly" : "hit";
    }
    return outp;
};

// ---------- combat ----------

/** defense takes the hit first, then blood, then soul. The card is null if it died */
const takeDamage = (card, damage) => {
    const stats = { ...card.stats };
    let lost = {};
    for (const stat of DAMAGE_ORDER) {
        lost[stat] = Math.min(stats[stat], damage);
        stats[stat] -= lost[stat];
        damage -= lost[stat];
    }

    const hurt = afflict({ ...card, stats }, "wounded");
    if (getHealth(hurt) > 0) return { card: hurt, lost };
    if (!hurt.traits.includes("preservation")) return { card: null, lost };

    stats.defense = 1; // survives once, then the blessing is gone
    return { card: { ...hurt, traits: hurt.traits.filter((name) => name !== "preservation") }, lost };
};

/** returns the new board, the blood and soul left over for the attacker's player, and what happened */
export const resolveAttack = (board, from, to) => {
    const attacker = board[from];
    const target = board[to];
    const next = { ...board, [from]: exhaust(attacker) };

    const damage = getDamage(attacker, target);
    const { card: hurt, lost } = takeDamage(target, damage);
    let isPunished = false; // the attacker died to retribution
    if (hurt) next[to] = hurt;
    else delete next[to];

    if (target.traits.includes("retribution")) {
        const { card: punished } = takeDamage(next[from], RETRIBUTION_DAMAGE);
        if (punished) next[from] = punished;
        else delete next[from];
        isPunished = !punished;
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

    return { board: next, leftover, damage, isKill: !hurt, isPunished };
};

/** how much shield and blood a card gets back every turn */
const getRegen = ({ traits }) => {
    if (traits.includes("recovery2")) return 3;
    if (traits.includes("recovery")) return 2;
    return 1;
};

/** runs when a side's turn starts: its cards recover, and whatever only lasts a turn clears for the other side */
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

// ---------- summons and hollows ----------

/** high karma leans towards the strongest, but anything can answer */
export const rollSummon = (type, karma) => {
    const pool = SUMMONS[type];
    const deserved = 1 - karma / KARMA_MAX; // 0 is the start of the list, 1 is the end
    const weights = pool.map((_, i) => Math.exp(-(((i / (pool.length - 1) - deserved) / SUMMON_SPREAD) ** 2)));

    let roll = Math.random() * weights.reduce((total, n) => total + n, 0);
    return pool.find((_, i) => (roll -= weights[i]) <= 0) ?? pool[0];
};

/** a summon needs room on your first row, that way any of them fits */
export const canFitSummon = (board, side) => {
    const smallest = { side, stats: { range: 1 }, afflictions: [], traits: [] };
    return getMovement(smallest, board).length > 0;
};

/** maybe a Hollow visits at the start of a turn, returns it with the tile it picked, or null */
export const rollHollow = (board, side, karma) => {
    const chance = HOLLOW_CHANCE.cursed + (HOLLOW_CHANCE.calm - HOLLOW_CHANCE.cursed) * (karma / KARMA_MAX);
    if (Math.random() >= chance || getTroopCount(board, side) >= TROOPS_MAX) return null;

    // only one of each per side
    const mine = Object.values(board).filter((card) => card.side === side).map((card) => card.key);
    const { keys } = HOLLOW_VISITS.find((visit) => karma <= visit.karma);
    const key = pickRandom(keys.filter((name) => !mine.includes(name)));

    // they can appear anywhere that isn't enemy territory
    const tints = getTints(board);
    const tiles = [];
    for (let tile = 1; tile <= tileCount; tile++) {
        if (!board[tile] && !tints[tile]?.endsWith(getOtherSide(side))) tiles.push(tile);
    }
    const to = pickRandom(tiles);
    if (!key || !to) return null;
    return exhaust({ ...createCard(side, key), index: to });
};

/** cards whose contingency came true, karmas is { blue, red } */
export const getBrokenPacts = (board, karmas) => Object.values(board).filter((card) => (
    card.afflictions.includes("contingency") && karmas[card.side] <= CONTINGENCY_KARMA
));

// ---------- imbue and enchant ----------

/** how much of the spent blood or soul is put to use: 10-20% at 0 karma, 50-100% at 100 karma */
export const getYield = (karma, luck = Math.random()) => {
    const min = 0.1 + 0.4 * (karma / KARMA_MAX);
    const max = 0.2 + 0.8 * (karma / KARMA_MAX);
    return min + luck * (max - min);
};

/** raises a stat for good, together with its max */
const raiseStat = (stats, stat, amount) => {
    let outp = { ...stats, [stat]: stats[stat] + amount };
    if (MAX_STATS[stat]) outp[MAX_STATS[stat]] += amount;
    return outp;
};

/** different ways to turn blood into permanent stats, always at least 1. Every imbue on the same card gives half of the last one */
export const getImbueOptions = (card, blood, luck, rate = getYield(luck)) => {
    const imbues = card.imbues ?? 0;
    const points = Math.max(1, Math.round((blood * rate) / 2 ** imbues));

    let options = [];
    // the extra tries are because two of them can come out the same
    for (let i = 0; i < 20 && options.length < CHOICES; i++) {
        let gains = { blood: 0, defense: 0, attack: 0 };
        for (let j = 0; j < points; j++) gains[pickRandom(IMBUE_STATS)]++;
        if (options.some((option) => Object.keys(gains).every((stat) => option.gains[stat] === gains[stat]))) continue;

        let stats = card.stats;
        for (let stat in gains) stats = raiseStat(stats, stat, gains[stat]);
        options.push({ gains, card: { ...afflict(card, "overblooded"), stats, imbues: imbues + 1 } });
    }
    return options;
};

/** different blessings the card doesn't have yet. All of them refill lost soul and add a bit of permanent soul */
export const getEnchantOptions = (card, soul, luck, rate = getYield(luck)) => {
    const power = (soul / RESOURCE_MAX) * rate;
    const bonus = Math.max(1, Math.round((soul * rate) / 2));
    let stats = raiseStat(card.stats, "soul", bonus);
    stats = { ...stats, soul: Math.min(stats.soul + soul, stats.maxSoul) };

    const { traits } = card;
    const blessings = BLESSINGS
        .filter((group) => power >= group.power)
        .flatMap((group) => group.keys)
        .filter((key) => !traits.includes(key) && !(key === "recovery" && traits.includes("recovery2")))
        .sort(() => Math.random() - 0.5)
        .slice(0, CHOICES);

    // too weak for a blessing, it still gets the soul
    if (blessings.length === 0) return [{ blessing: null, card: { ...card, stats } }];

    return blessings.map((blessing) => {
        const kept = blessing === "recovery2" ? traits.filter((name) => name !== "recovery") : traits;
        return { blessing, card: { ...card, traits: [...kept, blessing], stats } };
    });
};
