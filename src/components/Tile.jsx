import React from 'react'
import in1 from "../assets/newinner1.png"
import in2 from "../assets/newinner2.png"
import in3 from "../assets/newinner3.png"
import ov1 from "../assets/over1.png"
import ov2 from "../assets/over2.png"
import ov3 from "../assets/over3.png"
import ov4 from "../assets/over4.png"
import bactive from "../assets/tileborder-openbottom.png"
import binactive from "../assets/thinborder-in.png"
import { CARDS } from '../cards'
import { useGame } from '../context/GameContext'
import { AFFLICTIONS, TRAITS } from '../effects'

const inners = {
    0: in1,
    1: in2,
    2: in3,
}
const overs = {
    0: ov1,
    1: ov2,
    2: ov3,
    3: ov4
}

// gap change
// 20th OCT 2026 - was on 2.55%, ran perfectly fine, changed to X (next entry)
// 21th OCT 2026 - was on 2.15%, ran perfectly fine, changed to X (next entry) (because of board size 10 attempt)
const gap = "0.95%";
const size = "calc(2 * var(--au))";
let isInSpiel = false;

function Tile(props) {
    const ctx = useGame();
    const [hasAnimated, setHasAnimated] = React.useState(false);
    const [bg, setBg] = React.useState(inners[~~(Math.random() * (Object.keys(inners)).length)]);
    const [bg1, setBg1] = React.useState(overs[~~(Math.random() * 4)]);
    const body = props.card ?? ctx.board[props.index] ?? null;

    React.useEffect(() => {
        if (props.animate) {
            setTimeout(() => {
                setHasAnimated(true);
            }, 255)
        }
        if (props.isInSpiel) {
            isInSpiel = true;
        }
    }, [])

    const afflictionsElement = (() => {
        if (!body) return <></>;
        if (body.afflictions.length === 0) return <></>;
        return <div className="card-bot-left card-bot-bot">{body.afflictions.map(v => AFFLICTIONS[v].symbol + " ")}</div>
    })();

    const traitsElement = (() => {
        if (!body) return <></>;
        if (body.traits.length === 0) return <></>;
        return <div className="card-bot-right card-bot-bot">{body.traits.map(v => TRAITS[v].symbol + " ")}</div>
    })();

    // only on the board, shows if the other side can reach this card
    const markElement = (() => {
        const mark = ctx.marks[props.index];
        if (!body || !mark) return <></>;
        return <div className={`card-mark ${mark}`}>{mark === "deadly" ? "\u2620\uFE0E" : "\u2694\uFE0E"}</div>
    })();

    return (
        <>
            <div id={`tile-${props.index}`} className={`tile 
                ${ctx.selected?.id == body?.id ? 'selected' : ''} 
                ${(props.animate && !hasAnimated) ? 'animate' : ''}
                ${ctx.boardAvailable[props.index] ? 'available' : ''}
                ${ctx.boardTargets[props.index] ? 'target' : ''}
                ${body?.side === 'red' ? 'enemy' : ''}
                ${!body ? (ctx.tints[props.index] ?? '') : ''}
            `
            } 
            onClick={
                () => ctx.select(props.index, body)
            }
            style={{
                width: `calc(100% / ${props.size} - ${gap}`, 
                marginBottom: `${gap}`, 
                marginRight: `${gap}`, 
                height: `calc(100% / ${props.size} - ${gap}`, 
                borderImageSource: body ? ((ctx.turn.side === "blue") ? `url("${bactive}")` : `url("${binactive}")`) : `url("${binactive}")`, // is there a character on this field or not
                ...props.styleOverride
            }}>
                {
                    body
                    ?
                    <>
                        {
                            <img className='tile-inner' src={bg1} style={{position: 'absolute', pointerEvents: 'none', zIndex: '9', mixBlendMode: 'lighten', filter: 'brightness(2)'}}/>
                        }
                        <div className='card-wrapper'>
                            <div className="card-top">
                                <img src={CARDS[body.key].image} className="card-top-inner" />
                            </div>
                            <div className="card-mid" style={props.isInSpiel ? {fontSize: "calc(7.35 * var(--au))"} : {}}>
                                {CARDS[body.key].name}
                            </div>
                            <div className="card-karma-wrapper">
                                <div className="card-karma card-curses"></div>
                                <div className="card-karma card-blessings"></div>
                            </div>
                            <div className="card-bars">
                                {
                                    ["soul", "blood", "defense", "attack"].map((stat) => (
                                        <div key={stat} className={`bars ${stat}`}>
                                            {
                                                Array.from({ length: body.stats[stat] }, (_, i) => (
                                                    <div key={i} className="bar" style={{height: `calc(100% / ${Math.max(body.stats[stat], CARDS[body.key][stat])})`}}></div>
                                                ))
                                            }
                                        </div>
                                    ))
                                }
                            </div>
                            {/* <div className="card-essence">
                                
                            </div>
                            <div className="card-bot">
                                
                            </div> */}
                            <div className="card-stats" style={props.isInSpiel ? {fontSize: "calc(8 * var(--au))"} : {}}>
                                <div className='horizontal'></div>
                                <div className='stat blood'>
                                    <div className="icon"></div>{body.stats.blood}
                                </div>
                                <div className="stat soul">
                                    <div className="icon"></div>{body.stats.soul}
                                </div>
                                <div className="stat range">
                                    <div className="icon"></div>{body.stats.range}
                                </div>
                                <div className='stat attack'>
                                    <div className="icon"></div>{body.stats.attack}
                                </div>
                                <div className="stat defend">
                                    <div className="icon"></div>{body.stats.defense}
                                </div>
                            </div>
                            {
                                afflictionsElement
                            }
                            {
                                traitsElement
                            }
                            {
                                markElement
                            }
                        </div>
                    </>
                    :
                    <>
                        <img className='tile-inner' src={bg}/>
                    </>
                }
            </div>
        </>
    )
}

export default Tile
