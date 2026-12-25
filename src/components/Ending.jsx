import React from 'react'
import { useGame } from '../context/GameContext'

const PLAYER = "blue";

const REASONS = {
    dominion: { won: "Moria is yours", lost: "Moria is theirs" },
    slaughter: { won: "None of them are left", lost: "None of yours are left" },
}

/** covers everything when the match is over */
function Ending() {
    const { winner, restart } = useGame();
    if (!winner) return null;

    const hasWon = winner.side === PLAYER;
    return (
        <div className={`ending ${hasWon ? 'won' : 'lost'}`}>
            <div className="ending-title">{hasWon ? "Victory" : "Defeat"}</div>
            <div className="ending-reason">{REASONS[winner.reason][hasWon ? "won" : "lost"]}</div>
            <button className="ending-button" onClick={restart}>Again</button>
        </div>
    )
}

export default Ending
