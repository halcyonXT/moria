import React from 'react'
import { useGame } from '../context/GameContext';

/** how many troops a side has on the board, out of the most it can have */
function Troops({ side }) {
    const ctx = useGame();
    const count = ctx.troops[side];

    return (
        <div className={`troops troops-${side} ${count >= ctx.troopsMax ? 'full' : ''}`}>
            <div className="troops-count">{count}/{ctx.troopsMax}</div>
            {
                Array.from({ length: ctx.troopsMax }, (_, i) => (
                    <div key={i} className={`troop ${i < count ? 'filled' : ''}`}></div>
                ))
            }
        </div>
    )
}

export default Troops
