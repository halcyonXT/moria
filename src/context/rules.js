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

// what an enchant can offer, from weak to strong
const BLESSINGS = {
    minor: ["recovery", "ward", "devotion", "veil", "innocence"],
    major: ["retribution", "judgement", "clarity", "communion", "harvest", "haste"],
    grand: ["recovery2", "preservation", "zeal", "authority"],
};
// power is how good an enchant is, from 0 to 1. A tier starts showing up above "from" and never gets likelier than "max"
const BLESSING_ODDS = {
    grand: { from: 0.25, growth: 0.5, max: 0.35 },
    major: { from: 0.1, growth: 1.2, max: 0.5 },
};
const BLESSING_POWER = 0.08; // anything weaker only gives soul

// the best there is. At most one of the choices is a rite, it takes a lot of soul and good karma. Ruin is also a pact
const RITES = ["rapture", "hive", "absolution", "restoration", "ruin"];
const RITE_ODDS = { from: 0.45, growth: 0.65, max: 0.35 }; // works like the tiers above, it's about 20% with full soul and full karma

// deals with the Hollows: they count as curses. gains are permanent, the price is in the rules
const PACTS = {
    guilt: { attack: 2 },
    ego: { attack: 1, defense: 2 },
    fear: { range: 1, attack: 1 },
    excess: { defense: 8 },
    insomnia: {},
    murder: {},
    ruin: { attack: 2 },
};
// how likely it is that one of the choices is a pact. They bail you out: at full karma it's always "calm", at no karma it's "cursed",
// and up to "desperate" if you don't have much soul either
const PACT_CHANCE = { calm: 0.15, cursed: 0.6, desperate: 0.9 };
const PACTS_MAX = 2; // per card
const EGO_KARMA = 3; // what it costs its side every turn
const FEAR_DAMAGE = 2;
const MURDER_KARMA = 5; // for every kill
const RUIN_DAMAGE = 6;

// these don't make sense on the same card, it works in both directions
const CONFLICTS = {
    guilt: ["recovery", "recovery2"],
    insomnia: ["recovery", "recovery2", "zeal", "haste", "guilt"],
    excess: ["zeal"],
    murder: ["innocence"],
};
// useless for a card that can't attack
const ATTACK_ONLY = ["innocence", "judgement", "clarity", "harvest", "zeal", "rapture", "absolution", "murder"];

// the first one is just a better version of the second one
const UPGRADES = { recovery2: "recovery", restoration: "preservation" };

const VEIL_BLOCK = 2;
const JUDGEMENT_DAMAGE = 2;
const HIVE_DAMAGE = 2;
const RAPTURE_DAMAGE = 4;
const RAPTURE_REACH = 2;
const RESTORATION_ATTACK = 2;
const RETRIBUTION_DAMAGE = 2;

// every imbue point goes to a random one of these, so attack is the rarest
const IMBUE_STATS = ["blood", "blood", "defense", "defense", "attack"];
const MAX_STATS = { blood: "maxBlood", soul: "maxSoul", defense: "maxDefense" };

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

const isSleepless = (card) => card.afflictions.includes("insomnia");

/** moving exhausts a card, but with zeal or insomnia it can still attack */
export const tireFromMoving = (card) => card.traits.includes("zeal") || isSleepless(card) ? afflict(card, "winded") : exhaust(card);

/** how many points it takes to move this card */
export const getMoveCost = (card) => card.traits.includes("haste") || isSleepless(card) ? 0 : POINT_COST.move;

/** how much karma an attack costs, kills is how many it killed */
export const getAttackKarma = (card, kills) => {
    if (card.traits.includes("innocence")) return 0;
    return ATTACK_KARMA + kills * (KILL_KARMA + (card.afflictions.includes("murder") ? MURDER_KARMA : 0));
};

const pickRandom = (list) => list[~~(Math.random() * list.length)];

export const getHealth = ({ stats }) => stats.defense + stats.blood + stats.soul;

export const getRow = (tile) => Math.floor((tile - 1) / boardSize);
const getCol = (tile) => (tile - 1) % boardSize;

/** distance in steps, where a diagonal step counts as one */
export const getDistance = (a, b) => (
    Math.max(Math.abs(getRow(a) - getRow(b)), Math.abs(getCol(a) - getCol(b)))
);

/** blessings and curses a card is born with, Hollows get theirs on top of what cards.js says */
const getBirthEffects = (type, key) => [...(isHollow({ key }) ? ["hollow"] : []), ...(CARDS[key][type] ?? [])];

/** the blessings it got from enchanting */
export const getEnchants = ({ key, traits }) => traits.filter((name) => !getBirthEffects("traits", key).includes(name));

export const createCard = (side, key) => {
    const base = CARDS[key];
    return {
        id: Math.random().toString(36).slice(2),
        key,
        side,
        index: null, // null while in hand
        traits: getBirthEffects("traits", key), // blessings
        afflictions: getBirthEffects("afflictions", key), // curses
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

/** hollow, summon, rare, uncommon or common */
export const getTier = (key) => {
    if (isHollow({ key })) return "hollow";
    if (SUMMONS.soul.includes(key) || SUMMONS.blood.includes(key)) return "summon";
    const { rarity } = CARDS[key];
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
        const key = pickRandom(Object.keys(CARDS).filter((name) => CARDS[name].rarity > 0 && getTier(name) === tier));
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

    const isSlow = card.afflictions.includes("excess");
    const tiles = [];
    walkRange(isSlow ? { ...card, stats: { ...card.stats, range: 1 } } : card, (tile) => {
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

/** every tile straight behind the card, back to its own edge or to the first card in the way. With authority also the ones on its sides */
export const getControl = (card, board) => {
    if (!card.index || isHollow(card)) return [];

    const tiles = [];
    const back = card.side === "blue" ? boardSize : -boardSize;
    for (let tile = card.index + back; tile >= 1 && tile <= tileCount; tile += back) {
        if (board[tile]) break;
        tiles.push(tile);
    }
    if (card.traits.includes("authority")) {
        for (let tile of [card.index - 1, card.index + 1]) {
            const isSameRow = tile >= 1 && getRow(tile) === getRow(card.index);
            if (isSameRow && !board[tile]) tiles.push(tile);
        }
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

/** how much karma a side pays every turn for its pacts of Ego */
export const getTithe = (board, side) => (
    Object.values(board).filter((card) => card.side === side && card.afflictions.includes("ego")).length * EGO_KARMA
);

/** what a side's karma changes by when its turn ends, and where it comes from */
export const getForecast = ({ side, territory, karma, luck, isPeaceful, points, tithe }) => {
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
        pacts: -tithe,
        total: fromTerritory + fromRoll + fromPeace + fromLeftover - tithe,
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

/** how many of its own side's cards right next to it have a blessing */
const countNeighbours = (card, board, trait) => (
    Object.values(board).filter(({ side, index, traits }) => (
        side === card.side && index !== card.index && traits.includes(trait) && getDistance(index, card.index) === 1
    )).length
);

/** extra attack from the cards next to it, distance doesn't make it weaker */
export const getAttackBonus = (card, board) => card.stats.attack ? countNeighbours(card, board, "hive") * HIVE_DAMAGE : 0;

/** attacks get weaker the further they go */
export const getDamage = (attacker, target, board) => {
    const tilesAfterFirst = getDistance(attacker.index, target.index) - 1;
    const falloff = attacker.traits.includes("clarity") ? 0 : RANGE_FALLOFF;
    let damage = attacker.stats.attack * (1 - falloff * tilesAfterFirst);
    damage += getAttackBonus(attacker, board);
    if (attacker.traits.includes("judgement") && target.afflictions.includes("wounded")) damage += JUDGEMENT_DAMAGE;
    if (target.traits.includes("ward")) damage -= 1;
    if (target.traits.includes("veil") && tilesAfterFirst > 0) damage -= VEIL_BLOCK;
    if (target.afflictions.includes("fear")) damage += FEAR_DAMAGE;
    return Math.max(1, Math.round(damage));
};

/** every card that could get hit, as { tile: [damage, damage] } */
export const getThreats = (attackers, board) => {
    let outp = {};
    for (let card of attackers) {
        for (let tile of getTargets(card, board)) outp[tile] = [...(outp[tile] ?? []), getDamage(card, board[tile], board)];
    }
    return outp;
};

/** the most damage one turn can do, every attack costs a point so only the strongest few count */
export const getTurnDamage = (hits = [], attacks = POINTS_PER_TURN / POINT_COST.attack) => (
    [...hits].sort((a, b) => b - a).slice(0, attacks).reduce((total, n) => total + n, 0)
);

/** same for every tile, but it knows that the first hit wounds the card, and judgement makes the ones after it stronger */
const getWorstTurns = (attackers, board, openers = {}) => {
    const wounded = Object.fromEntries(Object.entries(board).map(([tile, card]) => [tile, afflict(card, "wounded")]));
    const later = getThreats(attackers, wounded);
    let outp = {};
    for (let [tile, hits] of Object.entries(getThreats(attackers, board))) {
        const attacksLeft = POINTS_PER_TURN / POINT_COST.attack - 1;
        outp[tile] = Math.max(...hits.map((first, i) => first + getTurnDamage(later[tile].filter((_, j) => j !== i), attacksLeft)));
        // someone else can open the wound, without counting for damage
        if (openers[tile]) outp[tile] = Math.max(outp[tile], getTurnDamage(later[tile], attacksLeft));
    }
    return outp;
};

export const rest = (card) => ({ ...card, afflictions: card.afflictions.filter((name) => name !== "exhausted" && name !== "winded") });

/** every card in range of an attack, as { tile: "hit" } or { tile: "deadly" } if it could die in one turn */
export const getMarks = (board, turnSide) => {
    // whoever is waiting for their turn will be rested by then, whoever is playing only has what's left
    const attackers = Object.values(board).map((card) => card.side === turnSide ? card : rest(card));
    // absolution only has to get through the blood and soul
    const isPiercing = (card) => card.traits.includes("absolution");
    const openers = getThreats(attackers.filter((card) => !isPiercing(card)), board);
    const piercing = getWorstTurns(attackers.filter(isPiercing), board, openers);
    let outp = {};
    for (let [tile, damage] of Object.entries(getWorstTurns(attackers, board))) {
        const { blood, soul } = board[tile].stats;
        const isPierced = blood + soul > 0 && piercing[tile] >= blood + soul;
        outp[tile] = isPierced || damage >= getHealth(board[tile]) ? "deadly" : "hit";
    }
    return outp;
};

// ---------- combat ----------

/** full shield, blood and soul */
const restore = (stats) => ({ ...stats, defense: stats.maxDefense, blood: stats.maxBlood, soul: stats.maxSoul });

/** defense takes the hit first, then blood, then soul. The card is null if it died */
const takeDamage = (card, damage, { ignoresShield = false } = {}) => {
    const stats = { ...card.stats };
    // a card with only a shield has nothing behind it to hit
    const isPierced = ignoresShield && stats.blood + stats.soul > 0;
    let lost = {};
    for (const stat of DAMAGE_ORDER) {
        lost[stat] = isPierced && stat === "defense" ? 0 : Math.min(stats[stat], damage);
        stats[stat] -= lost[stat];
        damage -= lost[stat];
    }

    const hurt = afflict({ ...card, stats }, "wounded");
    const isDead = isPierced ? stats.blood + stats.soul <= 0 : getHealth(hurt) <= 0;
    if (!isDead) return { card: hurt, lost };

    // these save it once, then the blessing is gone
    const saviour = ["restoration", "preservation"].find((name) => hurt.traits.includes(name));
    if (!saviour) return { card: null, lost };
    hurt.stats = saviour === "restoration" ? { ...restore(stats), attack: stats.attack + RESTORATION_ATTACK } : { ...stats, defense: Math.max(stats.defense, 1) };
    return { card: { ...hurt, traits: hurt.traits.filter((name) => name !== saviour) }, lost };
};

/** returns the new board, the blood and soul left over for the attacker's player, and what happened. fallen is every card that died */
export const resolveAttack = (board, from, to) => {
    const attacker = board[from];
    const target = board[to];
    const next = { ...board, [from]: exhaust(attacker) };
    const lost = { blood: 0, soul: 0 }; // by the attacker's enemies
    const fallen = [];

    /** returns if it died */
    const hit = (tile, damage, options) => {
        const card = next[tile];
        const { card: hurt, lost: lostNow } = takeDamage(card, damage, options);
        if (card.side !== attacker.side) {
            lost.blood += lostNow.blood;
            lost.soul += lostNow.soul;
        }
        if (hurt) {
            next[tile] = hurt;
            return false;
        }
        delete next[tile];
        fallen.push(card);
        return true;
    };
    /** hits everything around a tile that isn't filtered out */
    const blast = (tile, damage, reach, shouldHit = () => true) => {
        const caught = Object.values(next).filter((card) => getDistance(card.index, tile) <= reach && shouldHit(card));
        for (const { index } of caught) hit(index, damage);
    };

    const damage = getDamage(attacker, target, board);
    const isKill = hit(to, damage, { ignoresShield: attacker.traits.includes("absolution") });
    if (isKill && attacker.traits.includes("rapture")) blast(to, RAPTURE_DAMAGE, RAPTURE_REACH, (card) => card.side !== attacker.side);
    const kills = fallen.length; // only what the attack itself killed
    const isPunished = target.traits.includes("retribution") && hit(from, RETRIBUTION_DAMAGE); // the attacker died to it

    // fallen can grow while this runs, one ruin can set off another
    for (const card of fallen) {
        if (card.afflictions.includes("ruin")) blast(card.index, RUIN_DAMAGE, 1);
    }

    if (isKill && next[from]) {
        const card = next[from];
        const stats = card.traits.includes("harvest") ? restore(card.stats) : card.stats;
        const growth = card.afflictions.includes("murder") ? kills : 0;
        next[from] = { ...card, stats: { ...stats, attack: stats.attack + growth } };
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

    return { board: next, leftover, damage, isKill, kills, isPunished, fallen };
};

/** how much shield and blood a card gets back by itself every turn */
const getRegen = ({ traits, afflictions }) => {
    if (afflictions.includes("guilt") || afflictions.includes("insomnia")) return 0;
    if (traits.includes("recovery2")) return 3;
    if (traits.includes("recovery")) return 2;
    return 1;
};

/** what insomnia takes every turn, it never kills */
const loseSleep = (card) => {
    const stat = DAMAGE_ORDER.find((name) => card.stats[name] > 0);
    if (!isSleepless(card) || getHealth(card) <= 1) return card;
    return { ...card, stats: { ...card.stats, [stat]: card.stats[stat] - 1 } };
};

/** runs when a side's turn starts: its cards recover, and whatever only lasts a turn clears for the other side */
export const regenerate = (board, side) => {
    const next = { ...board };
    for (const card of Object.values(board)) {
        const { index, stats, traits, afflictions } = card;

        if (card.side !== side) {
            next[index] = { ...card, afflictions: afflictions.filter((name) => !TURN_AFFLICTIONS.includes(name)) };
            continue;
        }

        const isWounded = afflictions.includes("wounded");
        const regen = getRegen(card);
        next[index] = loseSleep({
            ...card,
            stats: {
                ...stats,
                defense: Math.min(stats.defense + regen + countNeighbours(card, board, "communion"), stats.maxDefense),
                blood: isWounded ? stats.blood : Math.min(stats.blood + regen, stats.maxBlood),
                soul: traits.includes("devotion") ? Math.min(stats.soul + 1, stats.maxSoul) : stats.soul,
            },
        });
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
export const getDoomed = (board, karmas) => Object.values(board).filter((card) => (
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

/** how many stat points an imbue gives, every imbue on the same card gives half of the last one */
const getImbuePoints = (blood, rate, imbues) => Math.max(1, Math.round((blood * rate) / 2 ** imbues));

/** the least and the most points an imbue could give */
export const getImbueRange = (blood, luck, imbues = 0) => [0, 1].map((roll) => getImbuePoints(blood, getYield(luck, roll), imbues));

/** different ways to turn blood into permanent stats, always at least 1. */
export const getImbueOptions = (card, blood, luck, rate = getYield(luck)) => {
    const imbues = card.imbues ?? 0;
    const points = getImbuePoints(blood, rate, imbues);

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

/** does this blessing or pact do anything for the card */
const canReceive = (card, name) => {
    const names = [...card.traits, ...card.afflictions];
    const isUseless = (other) => (
        other === name || UPGRADES[other] === name || CONFLICTS[name]?.includes(other) || CONFLICTS[other]?.includes(name)
    );
    if (names.some(isUseless)) return false;
    if (name in PACTS && names.filter((other) => other in PACTS).length >= PACTS_MAX) return false;
    if (ATTACK_ONLY.includes(name) && !card.stats.attack) return false;
    // with 1 range there's no damage to lose with distance, and no movement to give up
    return !["clarity", "excess"].includes(name) || card.stats.range > 1;
};

const getEnchantPower = (soul, rate) => (soul / RESOURCE_MAX) * rate;

/** the permanent soul every enchant gives */
const getSoulBonus = (soul, rate) => Math.max(1, Math.round((soul * rate) / 2));

const getChance = ({ from, growth, max }, power) => clamp((power - from) * growth, 0, max);
const getTierChance = (tier, power) => getChance(BLESSING_ODDS[tier], power);

const rollBlessingTier = (power) => {
    let roll = Math.random();
    for (let tier in BLESSING_ODDS) {
        roll -= getTierChance(tier, power);
        if (roll < 0) return tier;
    }
    return "minor";
};

/** the lower your karma and soul, the more often a Hollow offers a deal. Soul only matters when karma is low, so tiny enchants aren't a cheap way to farm pacts */
const getPactChance = (soul, luck) => {
    const { calm, cursed, desperate } = PACT_CHANCE;
    const worst = desperate + (cursed - desperate) * (soul / RESOURCE_MAX);
    return calm + (worst - calm) * clamp(1 - luck / KARMA_MAX, 0, 1);
};

/** what to expect from an enchant. The tiers are for every choice and add up to 1 with nothing, rite and pact are for one of the choices */
export const getEnchantOdds = (soul, luck) => {
    const SAMPLES = 50; // the yield is random, so this is the average over all of them
    let outp = { nothing: 0, minor: 0, major: 0, grand: 0, rite: 0 };
    for (let i = 0; i < SAMPLES; i++) {
        const power = getEnchantPower(soul, getYield(luck, (i + 0.5) / SAMPLES));
        const isWeak = power < BLESSING_POWER;
        const grand = isWeak ? 0 : getTierChance("grand", power);
        const major = isWeak ? 0 : getTierChance("major", power);
        outp.nothing += (isWeak ? 1 : 0) / SAMPLES;
        outp.grand += grand / SAMPLES;
        outp.rite += getChance(RITE_ODDS, power) / SAMPLES;
        outp.major += major / SAMPLES;
        outp.minor += (isWeak ? 0 : 1 - grand - major) / SAMPLES;
    }
    return { ...outp, pact: getPactChance(soul, luck), soul: [0, 1].map((roll) => getSoulBonus(soul, getYield(luck, roll))) };
};

const rollBlessings = (card, power) => {
    let outp = [];
    if (power < BLESSING_POWER) return outp;
    // the extra tries are because it can roll the same one twice, or a tier the card has all of
    for (let i = 0; i < 30 && outp.length < CHOICES; i++) {
        const key = pickRandom(BLESSINGS[rollBlessingTier(power)].filter((name) => canReceive(card, name)));
        if (!key || outp.includes(key)) continue;
        // never both versions of the same blessing, nobody would pick the worse one
        if (outp.some((other) => UPGRADES[other] === key)) continue;
        outp = [...outp.filter((other) => other !== UPGRADES[key]), key];
    }
    return outp;
};

const rollPact = (card, soul, luck) => {
    if (Math.random() >= getPactChance(soul, luck)) return null;
    return pickRandom(Object.keys(PACTS).filter((name) => !RITES.includes(name) && canReceive(card, name)));
};

const rollRite = (card, power) => {
    if (Math.random() >= getChance(RITE_ODDS, power)) return null;
    return pickRandom(RITES.filter((name) => canReceive(card, name)));
};

const bless = (card, blessing) => {
    const kept = card.traits.filter((name) => name !== UPGRADES[blessing]);
    return { ...card, traits: [...kept, blessing] };
};

const signPact = (card, pact) => {
    let { stats } = card;
    for (let stat in PACTS[pact]) stats = raiseStat(stats, stat, PACTS[pact][stat]);
    return { ...afflict(card, pact), stats };
};

/** blessings the card doesn't have yet, and sometimes a rite or a pact. All of them refill lost soul and add a bit of permanent soul */
export const getEnchantOptions = (card, soul, luck, rate = getYield(luck)) => {
    const power = getEnchantPower(soul, rate);
    const bonus = getSoulBonus(soul, rate);
    let stats = raiseStat(card.stats, "soul", bonus);
    stats = { ...stats, soul: Math.min(stats.soul + soul, stats.maxSoul) };
    const filled = { ...card, stats };
    const soulGain = { bonus, restored: stats.soul - card.stats.soul - bonus };

    const options = rollBlessings(card, power).map((blessing) => ({ blessing, soulGain, card: bless(filled, blessing) }));
    if (options.length === 0) options.push({ soulGain, card: filled }); // too weak for a blessing, it still gets the soul

    const pact = rollPact(card, soul, luck);
    const rite = rollRite(card, power);
    const special = [rite, pact].filter(Boolean).map((name) => (
        name in PACTS ? { pact: name, soulGain, card: signPact(filled, name) } : { blessing: name, soulGain, card: bless(filled, name) }
    ));
    return [...options.slice(0, CHOICES - special.length), ...special];
};
