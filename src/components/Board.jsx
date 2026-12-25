import React from 'react'
import './Board.css'
import Tile from './Tile'
import Troops from './Troops'
import Dominion from './Dominion'
import { Log, Trail } from './Recap'
import { useGame } from '../context/GameContext';


function Board() {
    const ctx = useGame();

    return (
        <>
            <Troops side="red" />
            <Troops side="blue" />
            <Dominion />
            <Log />
            <div className='board'>
                {
                    Array.from({ length: ctx.boardSize * ctx.boardSize }, (_, i) => {
                        return <Tile 
                            key={i} 
                            size={ctx.boardSize} 
                            index={i+1} 
                        />
                    })
                }
                <Trail />
            </div>
        </>
    )
}

export default Board
