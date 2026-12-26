import React from 'react'
import { useGame } from '../context/GameContext'
import { createTooltip, destroyTooltip } from '../tooltip'
import { DOMINION_SHARE, DOMINION_TURNS } from '../context/rules'

const percent = (share) => `${Math.round(share * 100)}%`;

const getTooltip = (goal) => `Hold ${percent(goal)} of the territory at the end of ${DOMINION_TURNS} of your turns in a row and you win.\n`
    + `It gets easier every round, down to ${percent(DOMINION_SHARE.end)} in round ${DOMINION_SHARE.rounds}.\n`
    + `A side with no troops left at the end of its turn loses, Hollows don't count.`;

/** tug of war over the territory: the lines are how far a side has to push, the pips are the turns it held */
function Dominion() {
    const { dominion } = useGame();

    const renderPips = (side) => (
        <div className={`dominion-pips dominion-${side}`}>
            {
                Array.from({ length: dominion.turns }, (_, i) => (
                    <div key={i} className={`dominion-pip ${i < dominion[side].streak ? 'filled' : ''}`}></div>
                ))
            }
        </div>
    );

    return (
        <div className="dominion" onMouseMove={(e) => createTooltip(e.clientX, e.clientY, getTooltip(dominion.goal))} onMouseLeave={destroyTooltip}>
            {renderPips("red")}
            <div className="dominion-bar">
                <div className={`dominion-fill dominion-red ${dominion.red.isHolding ? 'holding' : ''}`} style={{height: percent(dominion.red.share)}}></div>
                <div className={`dominion-fill dominion-blue ${dominion.blue.isHolding ? 'holding' : ''}`} style={{height: percent(dominion.blue.share)}}></div>
                <div className="dominion-line dominion-red" style={{top: percent(dominion.goal)}}></div>
                <div className="dominion-line dominion-blue" style={{bottom: percent(dominion.goal)}}></div>
            </div>
            {renderPips("blue")}
        </div>
    )
}

export default Dominion
