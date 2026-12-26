import React from 'react'
import { useGame } from '../context/GameContext'
import { CARDS } from '../cards'
import { AFFLICTIONS, TRAITS } from '../effects'

const ENEMY = "red";

// the gap after every tile as a part of the board, same as in Tile.jsx
const GAP = 0.0095;
const MARK = 0.485; // from the middle of a tile to the edge of its mark, this puts it in the gap between tiles

const getName = (key) => CARDS[key]?.name ?? "";

// what the log says for every type of action
const DESCRIPTIONS = {
    draw: ({ count }) => `Drew ${count}`,
    place: ({ key }) => `Placed ${getName(key)}`,
    move: ({ key }) => `${getName(key)} moved`,
    attack: ({ key, targetKey, damage, isKill }) => `${getName(key)} ${isKill ? "killed" : "hit"} ${getName(targetKey)} (${damage})`,
    retribution: ({ key, targetKey }) => `${getName(key)} died to ${getName(targetKey)}'s Retribution`,
    summon: ({ key }) => `${getName(key)} was summoned`,
    hollow: ({ key }) => `${getName(key)} appeared`,
    sacrifice: ({ key }) => `Sacrificed ${getName(key)}`,
    sunder: ({ key }) => `Sundered ${getName(key)}`,
    imbue: ({ key }) => `Imbued ${getName(key)}`,
    enchant: ({ key, blessing, pact }) => {
        const effect = TRAITS[blessing] ?? AFFLICTIONS[pact];
        return `Enchanted ${getName(key)}${effect ? ` with ${effect.name}` : ""}`;
    },
    blast: ({ key }) => `${getName(key)} died in the blast`,
    contingency: ({ key }) => `${getName(key)} died, karma too low`,
}

/** what happened in this turn and the one before it, the numbers match the ones on the board */
export function Log() {
    const { recent } = useGame();

    return (
        <div className="log">
            {
                numberEvents(recent).map((event) => (
                    <div key={event.id} className={`log-row log-${event.side} log-${event.type}`}>
                        <span className="log-number">{event.number}</span>
                        {DESCRIPTIONS[event.type](event)}
                    </div>
                ))
            }
        </div>
    )
}

/** every side counts its own actions, starting from 1 each turn */
const numberEvents = (events) => {
    let counts = {};
    return events.map((event) => {
        const turn = `${event.side}-${event.turn}`;
        counts[turn] = (counts[turn] ?? 0) + 1;
        return { ...event, number: counts[turn] };
    });
}

/** draws the enemy's last turn on top of the board */
export function Trail() {
    const { recent, boardSize, turn } = useGame();
    const isFaded = turn.side !== ENEMY && recent.some((event) => event.turn === turn.number && event.type !== "hollow");

    // one tile with its gap is 1 unit wide. The gap is only on the right and the bottom, so the middle is a bit before the half
    const middle = (1 - GAP * boardSize) / 2;
    const getCenter = (tile) => ({
        x: (tile - 1) % boardSize + middle,
        y: Math.floor((tile - 1) / boardSize) + middle,
    });

    // Hollows show for both sides, nobody chose those
    const events = numberEvents(recent).filter(({ side, type, to }) => to && (side === ENEMY || type === "hollow"));

    return (
        <svg className={`trail ${isFaded ? 'faded' : ''}`} viewBox={`0 0 ${boardSize} ${boardSize}`}>
            {
                events.map(({ id, type, from, to, damage, isKill, number }) => {
                    const end = getCenter(to);
                    const start = from ? getCenter(from) : null;
                    // one step towards the target, so the arrow can stop at the edge of the card instead of covering it
                    const length = start ? Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y)) : 1;
                    const step = start ? { x: (end.x - start.x) / length, y: (end.y - start.y) / length } : null;
                    const label = start ? { x: start.x + step.x * 0.3, y: start.y + step.y * 0.3 } : { x: end.x - MARK, y: Math.max(end.y - MARK, 0.13) };
                    const tip = start ? { x: end.x - step.x * MARK, y: end.y - step.y * MARK } : null;

                    return (
                        <g key={id} className={`trail-${type}`}>
                            <rect className="trail-tile" x={end.x - MARK} y={end.y - MARK} width={MARK * 2} height={MARK * 2} />
                            {
                                start && <>
                                    <line x1={label.x} y1={label.y} x2={tip.x} y2={tip.y} />
                                    <path className="trail-tip" d="M 0 0 L -0.2 -0.1 L -0.2 0.1 Z"
                                        transform={`translate(${tip.x} ${tip.y}) rotate(${Math.atan2(step.y, step.x) * 180 / Math.PI})`}
                                    />
                                </>
                            }
                            <circle cx={label.x} cy={label.y} r={0.11} />
                            <text className="trail-number" x={label.x} y={label.y}>{number}</text>
                            {
                                damage && <text className="trail-damage" x={end.x} y={end.y}>{isKill ? "\u2620\uFE0E" : ""}-{damage}</text>
                            }
                        </g>
                    )
                })
            }
        </svg>
    )
}
