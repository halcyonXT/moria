import React from 'react'
import { CARDS } from '../cards'
import { getAttackBonus } from '../context/rules'
import { createTooltip, destroyTooltip } from '../tooltip'

// in the order they are on the card
const STATS = [
    { stat: "blood", name: "Blood", max: "maxBlood" },
    { stat: "soul", name: "Soul", max: "maxSoul" },
    { stat: "range", name: "Range" },
    { stat: "attack", name: "Attack" },
    { stat: "defense", name: "Shield", max: "maxDefense" },
];

/** one number, green when it's more than the card normally has and red when it's less. It pops when it changes */
function Stat({ stat, name, value, base, max, bonus }) {
    const last = React.useRef(value);
    const isHovered = React.useRef(false);
    const [change, setChange] = React.useState(null); // { id, isUp }, a new id restarts the animation

    React.useEffect(() => {
        if (value === last.current) return;
        setChange({ id: Math.random(), isUp: value > last.current });
        last.current = value;
    }, [value]);

    // the card can die while you're hovering, and then onMouseLeave never comes
    React.useEffect(() => () => {
        if (isHovered.current) destroyTooltip();
    }, []);

    const text = `${name} ${value}${max !== undefined ? ` of ${max}` : ""}`
        + (bonus ? `\n+${bonus} from a card next to it` : "")
        + ((max ?? value) !== base ? `\nNormally ${base}` : "");

    return (
        <div className={`stat ${stat === "defense" ? 'defend' : stat} ${value > base ? 'raised' : ''} ${value < base ? 'lowered' : ''}`}
            onMouseMove={(e) => {
                isHovered.current = true;
                createTooltip(e.clientX, e.clientY, text);
            }}
            onMouseLeave={() => {
                isHovered.current = false;
                destroyTooltip();
            }}
        >
            <div className="icon"></div>
            <span key={change?.id} className={change ? (change.isUp ? 'stat-up' : 'stat-down') : ''}>{value}</span>
        </div>
    )
}

/** the numbers at the bottom of a card, board is only for the ones that are on it */
function Stats({ card, board, style }) {
    const bonus = card.index ? getAttackBonus(card, board) : 0;

    return (
        <div className="card-stats" style={style}>
            <div className='horizontal'></div>
            {
                STATS.map(({ stat, name, max }) => {
                    const extra = stat === "attack" ? bonus : 0;
                    return (
                        <Stat key={`${card.id}-${stat}`} stat={stat} name={name} bonus={extra}
                            value={card.stats[stat] + extra}
                            base={CARDS[card.key][stat]}
                            max={card.stats[max]}
                        />
                    )
                })
            }
        </div>
    )
}

export default Stats
