import {
    HAND_MAX, KARMA_COST, KARMA_MAX, POINT_COST, RESOURCE_MAX, TROOPS_MAX,
    enchantCard, exhaust, getDistance, getHealth, getMovement, getOtherSide, getTargets, getTerritory, getThreats,
    getTints, getTurnDamage, getYield, imbueCard, resolveAttack, rest,
} from './rules';

// how the enemy thinks, change these to change its personality
const CAUTION = 1.3; // how much it hates leaving cards where you can hit them
const AGGRESSION = 0.35; // how much it likes having your cards in range
const ADVANCE = 0.25; // how much it likes getting closer to you
const TERRITORY = 0.05; // how much one territory point is worth
const PEACE = 1.5; // how much it likes ending a turn without violence
const KARMA_PRICE = 0.2; // how much one point of karma is worth
const SUMMON = 36; // how much it wants a summon
const KARMA_RESERVE = 30; // never sunders or sacrifices below this
const MIN_GAIN = 0.75; // anything that helps less than this isn't worth doing

const BLESSING_VALUE = { recovery: 3, recovery2: 6, preservation: 9 };

const sum = (list) => list.reduce((total, n) => total + n, 0);

const getCards = (board, side) => Object.values(board).filter((card) => card.side === side);

/** how much a card is worth, attack counts for more the further it reaches */
const getValue = (card) => {
    const { attack, range } = card.stats;
    return 2 + getHealth(card) + attack * (0.8 + 0.4 * range) + sum(card.traits.map((name) => BLESSING_VALUE[name]));
};

/** what a card stands to lose from the hits it could take */
const getDanger = (card, hits = []) => {
    const damage = getTurnDamage(hits);
    const health = getHealth(card);
    const value = getValue(card);
    if (damage < health) return value * 0.4 * (damage / health);
    return card.traits.includes("preservation") ? value * 0.5 : value;
};

/** how good the board looks for a side, higher is better */
const scoreBoard = (board, side) => {
    const mine = getCards(board, side);
    const theirs = getCards(board, getOtherSide(side));
    const threatsToMe = getThreats(theirs.map(rest), board);
    const threatsToThem = getThreats(mine.map(rest), board);
    const territory = getTerritory(getTints(board));

    let score = (territory[side] - territory[getOtherSide(side)]) * TERRITORY;
    for (let card of mine) {
        score += getValue(card) - getDanger(card, threatsToMe[card.index]) * CAUTION;
        if (theirs.length && card.stats.attack) {
            score -= Math.min(...theirs.map((other) => getDistance(card.index, other.index))) * ADVANCE;
        }
    }
    for (let card of theirs) {
        score -= getValue(card) - getDanger(card, threatsToThem[card.index]) * AGGRESSION;
    }
    return score;
};

/** what blood or soul is worth unspent, it climbs fast because a full bar is a summon, and karma makes that summon better */
const getSavedValue = (amount, karma) => SUMMON * (amount / RESOURCE_MAX) ** 2 * (0.6 + 0.4 * karma / KARMA_MAX);

const withCard = (board, card) => ({ ...board, [card.index]: card });

const withoutCard = (board, card) => {
    let outp = { ...board };
    delete outp[card.index];
    return outp;
};

/** every action the side can take right now, with how much better it makes things */
const getOptions = ({ board, hand, turn, resources }) => {
    const { side, points, peace } = turn;
    const mine = getCards(board, side);
    const theirs = getCards(board, getOtherSide(side));
    const now = scoreBoard(board, side);
    const canAfford = (action) => points >= POINT_COST[action];
    const getGain = (next) => scoreBoard(next, side) - now;
    const isFull = mine.length >= TROOPS_MAX;
    const violence = peace ? PEACE : 0; // only the first violent action of a turn costs peace

    let options = [];

    if (canAfford("attack")) {
        for (let card of mine) {
            for (let to of getTargets(card, board)) {
                const next = resolveAttack(board, card.index, to).board;
                options.push({ type: "attack", card, to, gain: getGain(next) - violence });
            }
        }
    }

    if (canAfford("move")) {
        for (let card of mine) {
            for (let to of getMovement(card, board)) {
                const next = withCard(withoutCard(board, card), exhaust({ ...card, index: to }));
                options.push({ type: "move", card, to, gain: getGain(next) });
            }
        }
    }

    if (canAfford("place")) {
        // once it clearly has more cards than you, it stops flooding the board
        const eagerness = mine.length < Math.max(4, theirs.length + 2) ? 1 : 0.25;
        for (let card of hand) {
            for (let to of getMovement(card, board)) {
                const next = withCard(board, exhaust({ ...card, index: to }));
                options.push({ type: "place", card, to, gain: getGain(next) * eagerness });
            }
        }
    }

    if (canAfford("draw") && hand.length < HAND_MAX - 1) {
        let gain = hand.length === 0 ? 8 : 2 - hand.length * 0.5;
        if (isFull) gain = hand.length === 0 ? 1 : 0; // nowhere to put them, only look for something better
        options.push({ type: "draw", gain });
    }

    for (let resource of ["blood", "soul"]) {
        const amount = resources[resource];
        const upgradeAction = resource === "blood" ? "imbue" : "enchant";
        const consumeAction = resource === "blood" ? "sacrifice" : "sunder";

        if (canAfford("summon") && amount >= RESOURCE_MAX && hand.length < HAND_MAX) {
            options.push({ type: "summon", resource, gain: 30 });
        }

        if (canAfford(upgradeAction) && amount > 0) {
            const upgrade = resource === "blood" ? imbueCard : enchantCard;
            const averageRate = getYield(resources.karma, 0.5);
            for (let card of mine) {
                const next = withCard(board, upgrade(card, amount, resources.karma, averageRate));
                options.push({ type: upgradeAction, card, gain: getGain(next) - getSavedValue(amount, resources.karma) });
            }
        }

        // only its own cards: to save what a dying one has, to finish a summon, or to make room for a better card
        if (canAfford("consume") && resources.karma - KARMA_COST[resource] >= KARMA_RESERVE) {
            const replacement = isFull ? Math.max(0, ...hand.map(getValue)) * 0.8 : 0;
            for (let card of mine) {
                if (!card.stats[resource] && !replacement) continue;
                const total = Math.min(amount + card.stats[resource], RESOURCE_MAX);
                const gain = getGain(withoutCard(board, card)) + replacement
                    + getSavedValue(total, resources.karma - KARMA_COST[resource]) - getSavedValue(amount, resources.karma)
                    - KARMA_COST[resource] * KARMA_PRICE - violence;
                options.push({ type: consumeAction, card, gain });
            }
        }
    }

    return options;
};

/** the enemy's next action, or null when it's done with its turn */
export const getEnemyAction = (state) => {
    let best = null;
    for (let option of getOptions(state)) {
        // half point actions only need half the gain
        const needed = option.type === "move" ? MIN_GAIN / 2 : MIN_GAIN;
        if (option.gain < needed) continue;
        if (!best || option.gain > best.gain) best = option;
    }
    return best;
};
