import React from 'react'
import in1 from "../assets/ui/tile/pattern-1.png"
import in2 from "../assets/ui/tile/pattern-2.png"
import in3 from "../assets/ui/tile/pattern-3.png"
import ov1 from "../assets/ui/tile/shade-1.png"
import ov2 from "../assets/ui/tile/shade-2.png"
import ov3 from "../assets/ui/tile/shade-3.png"
import ov4 from "../assets/ui/tile/shade-4.png"
import empty from "../assets/ui/tile/border-empty.png"
import common from "../assets/ui/tile/border.png"
import commonInactive from "../assets/ui/tile/border-inactive.png"
import commonEnemy from "../assets/ui/tile/enemy-border.png"
import uncommon from "../assets/ui/tile/border-uncommon.png"
import uncommonInactive from "../assets/ui/tile/border-uncommon-inactive.png"
import uncommonEnemy from "../assets/ui/tile/enemy-border-uncommon.png"
import rare from "../assets/ui/tile/border-rare.png"
import rareInactive from "../assets/ui/tile/border-rare-inactive.png"
import rareEnemy from "../assets/ui/tile/enemy-border-rare.png"
import { CARDS } from '../cards'
import { useGame } from '../context/GameContext'
import { getEnchants, getTier } from '../context/rules'
import { AFFLICTIONS, TRAITS } from '../effects'
import Eye from './Eye'
import Bars from './Bars'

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

// inactive is for your cards on the enemy's turn
const COMMON_BORDERS = { active: common, inactive: commonInactive, enemy: commonEnemy };
const RARE_BORDERS = { active: rare, inactive: rareInactive, enemy: rareEnemy };
const BORDERS = {
    common: COMMON_BORDERS,
    uncommon: { active: uncommon, inactive: uncommonInactive, enemy: uncommonEnemy },
    rare: RARE_BORDERS,
    summon: RARE_BORDERS, // until summons get their own
    hollow: COMMON_BORDERS,
}

const getBorder = (card, turnSide) => {
    if (!card) return empty;
    const borders = BORDERS[getTier(card.key)];
    if (card.side === "red") return borders.enemy;
    return turnSide === "blue" ? borders.active : borders.inactive;
}

// gap change -
// 20th OCT 2026 - was on 2.55%, ran perfectly fine, changed to X (next entry)
// 21th OCT 2026 - was on 2.15%, ran perfectly fine, changed to X (next entry) (because of board size 10 attempt)
const gap = "0.95%";
const size = "calc(2 * var(--au))";
let isInSpiel = false;

function Tile(props) {
    const ctx = useGame();
    const [isPoppingUp, setIsPoppingUp] = React.useState(!!props.animate);
    const [bg, setBg] = React.useState(inners[~~(Math.random() * (Object.keys(inners)).length)]);
    const [bg1, setBg1] = React.useState(overs[~~(Math.random() * 4)]);
    const body = props.card ?? ctx.board[props.index] ?? null;
    const enchants = body ? getEnchants(body).length : 0; // the ones it was born with don't count
    const hasRite = body?.traits.some((name) => TRAITS[name].isRite) || body?.afflictions.some((name) => AFFLICTIONS[name].isRite);
    const pacts = body?.afflictions.filter((name) => AFFLICTIONS[name].isPact) ?? [];

    React.useEffect(() => {
        if (props.isInSpiel) {
            isInSpiel = true;
        }
    }, [])

    // only on the board, shows if the other side can reach this card, or how hard you'd hit it if you're about to attack
    const markElement = (() => {
        const preview = ctx.previews[props.index];
        if (preview) return <div className={`card-mark preview ${preview.isKill ? 'kill' : ''}`}>{preview.isKill && "\u2620\uFE0E"}{preview.damage}</div>
        const mark = ctx.marks[props.index];
        if (!body || !mark) return <></>;
        return <div className={`card-mark ${mark}`}>{mark === "deadly" ? "\u2620\uFE0E" : "\u2694\uFE0E"}</div>
    })();

    return (
        <>
            <div id={`tile-${props.index}`} className={`tile 
                ${ctx.selected?.id == body?.id ? 'selected' : ''} 
                ${isPoppingUp ? 'animate' : ''}
                ${ctx.boardAvailable[props.index] ? 'available' : ''}
                ${ctx.boardTargets[props.index] ? 'target' : ''}
                ${body?.side === 'red' ? 'enemy' : ''}
                ${hasRite ? 'prismatic' : ''}
                ${!hasRite && enchants === 1 ? 'holographic' : ''}
                ${!hasRite && enchants > 1 ? 'polychrome' : ''}
                ${pacts.length > 0 ? 'pact' : ''}
                ${pacts.length > 1 ? 'pact-deep' : ''}
                ${!body ? (ctx.tints[props.index] ?? '') : ''}
            `
            } 
            onClick={
                () => ctx.select(props.index, body)
            }
            onAnimationEnd={
                (e) => { if (e.target === e.currentTarget) setIsPoppingUp(false); }
            }
            style={{
                width: `calc(100% / ${props.size} - ${gap}`, 
                marginBottom: `${gap}`, 
                marginRight: `${gap}`, 
                height: `calc(100% / ${props.size} - ${gap}`, 
                borderImageSource: `url("${getBorder(body, ctx.turn.side)}")`,
                ...(isPoppingUp ? { animationDelay: `${props.popUpDelay ?? 0}ms` } : {}),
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
                            {body.side === "red" && (hasRite || enchants > 0 || pacts.length > 0) && <div className="border-bleach"></div>}
                            {
                                pacts.map((name) => ( // everyone it made a deal with
                                    <div key={name} className="card-top card-ghost"><img src={CARDS[body.key].image} className="card-top-inner" /></div>
                                ))
                            }
                            <div className="card-top">
                                <img src={CARDS[body.key].image} className="card-top-inner" />
                            </div>
                            <div className={`card-mid ${CARDS[body.key].name.length > 14 ? 'long-name' : ''}`} style={props.isInSpiel ? {fontSize: "calc(7.35 * var(--au))"} : {}}>
                                {CARDS[body.key].name}
                            </div>
                            <div className="card-karma-wrapper">
                                <Eye type="blessings" names={body.traits} effects={TRAITS} />
                                <Eye type="curses" names={body.afflictions} effects={AFFLICTIONS} />
                            </div>
                            <Bars card={body} />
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
