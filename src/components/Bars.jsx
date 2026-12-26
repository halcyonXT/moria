import React from 'react'
import { CARDS } from '../cards'

// attack can't be lost, so it has no max
const MAX_STATS = { soul: "maxSoul", blood: "maxBlood", defense: "maxDefense" };

/** the little bars on the left of a card. Lost ones stay but fade out, the ones from imbues and enchants are brighter */
function Bars({ card }) {
    return (
        <div className="card-bars">
            {
                ["soul", "blood", "defense", "attack"].map((stat) => {
                    const current = card.stats[stat];
                    const base = CARDS[card.key][stat]; // what it had before any imbues or enchants
                    const total = Math.max(current, card.stats[MAX_STATS[stat]] ?? 0);

                    return (
                        <div key={stat} className={`bars ${stat}`}>
                            {
                                Array.from({ length: total }, (_, i) => (
                                    <div key={i}
                                        className={`bar ${i >= current ? 'lost' : ''} ${i >= base ? 'gained' : ''}`}
                                        style={{height: `calc(100% / ${total})`}}
                                    ></div>
                                ))
                            }
                        </div>
                    )
                })
            }
        </div>
    )
}

export default Bars
