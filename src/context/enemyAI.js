import {
    boardSize, CONTINGENCY_KARMA, clamp, HAND_MAX, KARMA_COST, KARMA_MAX, LEFTOVER_KARMA, POINT_COST, RESOURCE_MAX, TROOPS_MAX,
    canFitSummon, canHoldPower, exhaust, getAttackKarma, getDistance, getEnchantOptions, getGoal, getHealth, getImbueOptions, getLuck, getMoveCost, getMovement, getOtherSide, getRound, getRow, getTargets, getTerritory,
    getThreats, getTints, getTurnDamage, getYield, isDominating, isHollow, resolveAttack, rest, tireFromMoving,
} from './rules';

// how the enemy thinks, change these to change its personality
const CAUTION = 0.8; // how much it hates leaving cards where you can hit them
const AGGRESSION = 0.7; // how much it likes having your cards in range
const ADVANCE = 0.12; // how much it likes getting closer to you, for every point of attack the card has
const TERRITORY = 0.05; // how much one territory point is worth
const PEACE = 1.5; // how much it likes ending a turn without violence
const DOMINION = 5; // how much it cares about holding the board, more with every turn it was held
const KARMA_PRICE = 0.25; // how much one point of karma is worth
const SUMMON = 36; // how much it wants a summon
const SACRIFICE = 0.6; // how much of that it feels when the blood and soul come from its own cards
const KARMA_RESERVE = 35; // never sunders or sacrifices below this
const MIN_GAIN = 0.75; // anything that helps less than this isn't worth doing
const MIN_FREE_GAIN = 0.2; // same, for moves that cost nothing

const PATIENCE = 2; // calm turns before it starts getting bold
const FULL_BOLDNESS = 7; // calm turns until it stops caring and just comes for you

const BLESSING_VALUE = {
    recovery: 3, recovery2: 6, preservation: 9, ward: 4, retribution: 5, zeal: 5, devotion: 3, veil: 4, judgement: 5, clarity: 5, communion: 4,
    innocence: 2, harvest: 5, haste: 4, authority: 5, rapture: 9, hive: 10, absolution: 9, restoration: 11, hollow: 0, sanctity: 5,
};
const PACT_VALUE = { guilt: 0, ego: -0.5, fear: 0, excess: -2.5, insomnia: 4, murder: 4, ruin: 2 }; // on top of the stats they give

// it doesn't know who will answer, so it plans the landing with something average
const SUMMON_GUESS = { attack: 6, defense: 6, soul: 4, blood: 4, range: 2 };

const sum = (list) => list.reduce((total, n) => total + n, 0);

const getCards = (board, side) => Object.values(board).filter((card) => card.side === side);

/** how much a card is worth, attack counts for more the further it reaches */
const getValue = (card) => {
    const { attack, range } = card.stats;
    return 2 + getHealth(card) + attack * (0.9 + 0.3 * range) + sum(card.traits.map((name) => BLESSING_VALUE[name]))
        + sum(card.afflictions.map((name) => PACT_VALUE[name] ?? 0));
};

/** picks the best card out of a few, for draws, imbues and enchants */
export const chooseCard = (cards) => cards.reduce((best, card) => getValue(card) > getValue(best) ? card : best);

/** what a card stands to lose from the hits it could take */
const getDanger = (card, hits = []) => {
    const damage = getTurnDamage(hits);
    const health = getHealth(card);
    const value = getValue(card);
    if (damage < health) return value * 0.4 * (damage / health);
    return card.traits.includes("preservation") ? value * 0.5 : value;
};

/** 0 is its normal careful self, 1 is after nobody attacked for a long time */
const getBoldness = (calmTurns) => clamp((calmTurns - PATIENCE) / (FULL_BOLDNESS - PATIENCE), 0, 1);

/** steps to the closest enemy, or to the other side's edge if there are none */
const getStepsToGo = (card, theirs) => {
    if (theirs.length) return Math.min(...theirs.map((other) => getDistance(card.index, other.index)));
    return card.side === "red" ? boardSize - 1 - getRow(card.index) : getRow(card.index);
};

/** how good the board looks for a side, higher is better */
const scoreBoard = (board, side, { boldness, streaks, goal }) => {
    const caution = CAUTION * (1 - 0.85 * boldness);
    const mine = getCards(board, side);
    const theirs = getCards(board, getOtherSide(side));
    const threatsToMe = getThreats(theirs.map(rest), board);
    const threatsToThem = getThreats(mine.map(rest), board);
    const territory = getTerritory(getTints(board));
    const enemy = getOtherSide(side);

    let score = (territory[side] - territory[enemy]) * TERRITORY;
    if (isDominating(territory, side, goal)) score += DOMINION * (1 + streaks[side]);
    if (isDominating(territory, enemy, goal)) score -= DOMINION * (1 + 2 * streaks[enemy]);
    for (let card of mine) {
        score += getValue(card) - getDanger(card, threatsToMe[card.index]) * caution;
    }
    for (let card of theirs) {
        score -= getValue(card) - getDanger(card, threatsToThem[card.index]) * AGGRESSION;
    }
    return score;
};

/** what blood or soul is worth unspent, it climbs because a full bar is a summon, and karma makes that summon better */
const getSavedValue = (amount, karma) => SUMMON * (amount / RESOURCE_MAX) ** 1.5 * (0.6 + 0.4 * karma / KARMA_MAX);

const withCard = (board, card) => ({ ...board, [card.index]: card });

const withoutCard = (board, card) => {
    let outp = { ...board };
    delete outp[card.index];
    return outp;
};

/** every action the side can take right now, with how much better it makes things */
const getOptions = ({ board, hand, turn, resources, calmTurns = 0, streaks = { blue: 0, red: 0 } }) => {
    const { side, points, peace } = turn;
    const mine = getCards(board, side);
    const theirs = getCards(board, getOtherSide(side));
    // no point in running after Hollows, unless they're all that's left
    const troops = theirs.filter((card) => !isHollow(card));
    const prey = troops.length ? troops : theirs;
    const boldness = getBoldness(calmTurns);
    const mood = { boldness, streaks, goal: getGoal(getRound(turn.number)) };
    const now = scoreBoard(board, side, mood);
    const canAfford = (action) => points >= POINT_COST[action];
    const getGain = (next) => scoreBoard(next, side, mood) - now;
    const isFull = mine.length >= TROOPS_MAX;
    const { karma } = resources;
    const luck = getLuck(board, side, karma);
    const elder = mine.find((card) => card.afflictions.includes("contingency"));
    /** how much it hurts to lose that much karma, a lot more if it kills the Elder */
    const getKarmaPrice = (lost) => {
        const killsElder = elder && karma > CONTINGENCY_KARMA && karma - lost <= CONTINGENCY_KARMA;
        return lost * KARMA_PRICE + (killsElder ? getValue(elder) : 0);
    };
    const violence = peace ? PEACE * (1 - boldness) : 0; // only the first violent action of a turn costs peace

    let options = [];

    if (canAfford("attack")) {
        for (let card of mine) {
            for (let to of getTargets(card, board)) {
                const { board: next, isKill } = resolveAttack(board, card.index, to);
                const lost = getAttackKarma(card, isKill);
                options.push({ type: "attack", card, to, gain: getGain(next) - violence - getKarmaPrice(lost) });
            }
        }
    }

    for (let card of mine.filter((card) => points >= getMoveCost(card))) {
        const advance = ADVANCE * card.stats.attack * (1 + 2 * boldness); // strong cards shouldn't sit in a corner
        for (let to of getMovement(card, board)) {
            const next = withCard(withoutCard(board, card), tireFromMoving({ ...card, index: to }));
            // getting closer only counts for moves, otherwise killing the closest enemy would look bad
            const closer = getStepsToGo(card, prey) - getStepsToGo({ ...card, index: to }, prey);
            options.push({ type: "move", card, to, gain: getGain(next) + closer * advance });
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

        if (canAfford("summon") && amount >= RESOURCE_MAX && canFitSummon(board, side)) {
            const guess = { side, index: null, traits: [], afflictions: [], stats: { ...SUMMON_GUESS, range: 1 } };
            for (let to of getMovement(guess, board)) {
                const landed = exhaust({ ...guess, index: to, stats: SUMMON_GUESS });
                options.push({ type: "summon", resource, to, gain: 20 + getGain(withCard(board, landed)) });
            }
        }

        if (canAfford(upgradeAction) && amount > 0) {
            const getUpgrades = resource === "blood" ? getImbueOptions : getEnchantOptions;
            const averageRate = getYield(luck, 0.5);
            for (let card of mine.filter(canHoldPower)) {
                const upgrades = getUpgrades(card, amount, luck, averageRate).map((option) => option.card);
                const next = withCard(board, chooseCard(upgrades));
                options.push({ type: upgradeAction, card, gain: getGain(next) - getSavedValue(amount, resources.karma) });
            }
        }

        // only its own cards: to save what a dying one has, to finish a summon, or to make room for a better card
        if (canAfford("consume") && resources.karma - KARMA_COST[resource] >= KARMA_RESERVE) {
            const replacement = isFull ? Math.max(0, ...hand.map(getValue)) * 0.8 : 0;
            for (let card of mine) {
                if (!card.stats[resource]) continue; // nothing to get out of it
                const total = Math.min(amount + card.stats[resource], RESOURCE_MAX);
                const gain = getGain(withoutCard(board, card)) + replacement
                    + (getSavedValue(total, resources.karma) - getSavedValue(amount, resources.karma)) * SACRIFICE
                    - getKarmaPrice(KARMA_COST[resource]) - violence;
                options.push({ type: consumeAction, card, gain });
            }
        }
    }

    return options;
};

/** the enemy's next action, or null when it's done with its turn */
export const getEnemyAction = (state) => {
    // points it doesn't spend turn into karma, that matters less the more karma it has. A good fight is always worth it
    const pointValue = LEFTOVER_KARMA * KARMA_PRICE * (1 - state.resources.karma / KARMA_MAX);

    let best = null;
    for (let option of getOptions(state)) {
        // half point actions only need half the gain
        const cost = option.type === "move" ? getMoveCost(option.card) : 1;
        const needed = Math.max((MIN_GAIN + (option.type === "attack" ? 0 : pointValue)) * cost, MIN_FREE_GAIN);
        if (option.gain < needed) continue;
        if (!best || option.gain > best.gain) best = option;
    }
    return best;
};
