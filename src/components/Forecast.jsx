import React from 'react'
import { useGame } from '../context/GameContext'
import { createTooltip, destroyTooltip } from '../tooltip'

const PARTS = [
    { key: "peace", name: "Peace", description: "You get this if you don't attack, sunder or sacrifice this turn." },
    { key: "roll", name: "Fate", description: "Luck, rolled every turn. Helps you at low karma and drags you down at high karma." },
    { key: "territory", name: "Territory", description: "The more territory you hold compared to the other side, the better." },
    { key: "leftover", name: "Unspent", description: "2 for every turn point you don't use." },
    { key: "pacts", name: "Pacts", description: "What your Pacts of Ego cost you every turn.", isOptional: true },
    { key: "total", name: "Karma", description: "All of it together, you get it when the turn ends." },
];

const withSign = (n) => n > 0 ? `+${n}` : `${n}`;

const getMood = (n) => {
    if (n === 0) return "neutral";
    return n > 0 ? "good" : "bad";
}

/** what karma changes by when the turn ends, for whoever's turn it is */
function Forecast() {
    const { forecast } = useGame();

    return (
        <div className={`forecast forecast-${forecast.side}`}>
            {
                PARTS.filter(({ key, isOptional }) => !isOptional || forecast[key]).map(({ key, name, description }) => (
                    <div key={key}
                        className={`forecast-part ${key === "total" ? 'total' : ''} ${getMood(forecast[key])}`}
                        onMouseMove={(e) => createTooltip(e.clientX, e.clientY, description)}
                        onMouseLeave={destroyTooltip}
                    >
                        <div className="forecast-name">{name}</div>
                        <div className="forecast-value">{withSign(forecast[key])}</div>
                    </div>
                ))
            }
        </div>
    )
}

export default Forecast
