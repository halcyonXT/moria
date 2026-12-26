import React from 'react'
import { useGame } from '../context/GameContext'
import { POINTS_PER_TURN } from '../context/rules'

/** a block for every turn point, moving costs half of one so they can be half full */
function Points() {
    const { turn } = useGame();

    return (
        <div className={`points points-${turn.side}`}>
            {
                Array.from({ length: POINTS_PER_TURN }, (_, i) => {
                    const amount = Math.min(Math.max(turn.points - i, 0), 1); // 0, 0.5 or 1
                    return (
                        <div key={i} className={`point ${amount > 0 ? 'filled' : ''}`}>
                            <div className="point-fill" style={{width: `${amount * 100}%`}}></div>
                        </div>
                    )
                })
            }
        </div>
    )
}

export default Points
