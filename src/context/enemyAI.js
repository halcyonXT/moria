import { CARDS_PER_DRAW, HAND_MAX, POINT_COST, getDistance, getHealth, getMovement, getTargets } from './rules';

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

const byLowest = (getScore) => (a, b) => getScore(a) - getScore(b);

/** hits the enemy that will have the least health left, so it always takes a kill */
const findAttack = (cards, board) => (
    cards
        .flatMap((card) => getTargets(card, board).map((to) => ({
            type: "attack",
            from: card.index,
            to,
            healthLeft: Math.max(0, getHealth(board[to]) - card.stats.attack),
        })))
        .sort(byLowest((option) => option.healthLeft))[0]
);

const findPlacement = (hand, board) => {
    const card = pickRandom(hand);
    const tiles = card ? getMovement(card, board) : [];
    return tiles.length ? { type: "place", card, to: pickRandom(tiles) } : null;
};

/** moves the card that can get closest to one of your cards, but only if that's closer than it is now */
const findMove = (cards, enemies, board) => {
    const getDistanceToEnemy = (tile) => Math.min(...enemies.map((enemy) => getDistance(tile, enemy.index)));

    return cards
        .filter((card) => card.stats.attack > 0)
        .flatMap((card) => getMovement(card, board).map((to) => ({
            type: "move",
            card,
            to,
            distance: getDistanceToEnemy(to),
        })))
        .filter((option) => option.distance < getDistanceToEnemy(option.card.index))
        .sort(byLowest((option) => option.distance))[0];
};

/** the enemy's next action, or null when it's done with its turn */
export const getEnemyAction = ({ board, hand, points }) => {
    const cards = Object.values(board).filter((card) => card.side === "red");
    const enemies = Object.values(board).filter((card) => card.side === "blue");
    const canAfford = (action) => points >= POINT_COST[action];

    if (canAfford("attack")) {
        const attack = findAttack(cards, board);
        if (attack) return attack;
    }

    // wants at least 3 cards out, and one more than you have
    if (cards.length < Math.max(3, enemies.length + 1)) {
        const placement = canAfford("place") && findPlacement(hand, board);
        if (placement) return placement;
        if (canAfford("draw") && hand.length + CARDS_PER_DRAW <= HAND_MAX) return { type: "draw" };
    }

    if (canAfford("move") && enemies.length) return findMove(cards, enemies, board) ?? null;
    return null;
};
