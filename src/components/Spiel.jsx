import React from 'react'
import "./Spiel.css"
import Tile from './Tile.jsx';
import { useGame } from '../context/GameContext.jsx'
import { createTooltip, destroyTooltip } from '../tooltip'
import Points from './Points'
import { CARDS_SHOWN, CHOICES } from '../context/rules'
import Forecast from './Forecast'
import Offer from './Offer'
import bloodbar0 from "../assets/ui/bars/blood/0.png"
import bloodbar1 from "../assets/ui/bars/blood/1.png"
import bloodbar2 from "../assets/ui/bars/blood/2.png"
import bloodbar3 from "../assets/ui/bars/blood/3.png"
import bloodbar4 from "../assets/ui/bars/blood/4.png"
import bloodbar5 from "../assets/ui/bars/blood/5.png"
import bloodbar6 from "../assets/ui/bars/blood/6.png"
import bloodbar7 from "../assets/ui/bars/blood/7.png"
import bloodbar8 from "../assets/ui/bars/blood/8.png"
import bloodbar9 from "../assets/ui/bars/blood/9.png"
import bloodbar10 from "../assets/ui/bars/blood/10.png"
import soulbar0 from "../assets/ui/bars/soul/0.png"
import soulbar1 from "../assets/ui/bars/soul/1.png"
import soulbar2 from "../assets/ui/bars/soul/2.png"
import soulbar3 from "../assets/ui/bars/soul/3.png"
import soulbar4 from "../assets/ui/bars/soul/4.png"
import soulbar5 from "../assets/ui/bars/soul/5.png"
import soulbar6 from "../assets/ui/bars/soul/6.png"
import soulbar7 from "../assets/ui/bars/soul/7.png"
import soulbar8 from "../assets/ui/bars/soul/8.png"
import soulbar9 from "../assets/ui/bars/soul/9.png"
import soulbar10 from "../assets/ui/bars/soul/10.png"
import karmabar0 from "../assets/ui/bars/karma/0.png"
import karmabar1 from "../assets/ui/bars/karma/1.png"
import karmabar2 from "../assets/ui/bars/karma/2.png"
import karmabar3 from "../assets/ui/bars/karma/3.png"
import karmabar4 from "../assets/ui/bars/karma/4.png"
import karmabar5 from "../assets/ui/bars/karma/5.png"
import karmabar6 from "../assets/ui/bars/karma/6.png"
import karmabar7 from "../assets/ui/bars/karma/7.png"
import karmabar8 from "../assets/ui/bars/karma/8.png"
import karmabar9 from "../assets/ui/bars/karma/9.png"
import karmabar10 from "../assets/ui/bars/karma/10.png"
import tempkarma from "../assets/ui/bars/karma/border-full.png"
import tempkarmaoff from "../assets/ui/bars/karma/border.png"
import soultemp from "../assets/ui/bars/bar-border-filled.png"

let BLOOD_BARS = {
    0: bloodbar0,
    1: bloodbar1,
    2: bloodbar2,
    3: bloodbar3,
    4: bloodbar4,
    5: bloodbar5,
    6: bloodbar6,
    7: bloodbar7,
    8: bloodbar8,
    9: bloodbar9,
    10: bloodbar10,
}
let SOUL_BARS = {
    0: soulbar0,
    1: soulbar1,
    2: soulbar2,
    3: soulbar3,
    4: soulbar4,
    5: soulbar5,
    6: soulbar6,
    7: soulbar7,
    8: soulbar8,
    9: soulbar9,
    10: soulbar10,
}
let KARMA_BARS = {
    0: karmabar0,
    1: karmabar1,
    2: karmabar2,
    3: karmabar3,
    4: karmabar4,
    5: karmabar5,
    6: karmabar6,
    7: karmabar7,
    8: karmabar8,
    9: karmabar9,
    10: karmabar10,
}
let KARMA_NAMES = {
    10: "BLESSED",
    9: "BLESSED",
    8: "FAVORED",
    7: "LUCKY",
    6: "CHARMED",
    5: "STEADY",
    4: "WANING",
    3: "UNLUCKY",
    2: "FORSAKEN",
    1: "CURSED",
    0: "CURSED",
}

let animated_pool = {};

const percent = (chance) => `${(chance * 100).toFixed(chance < 0.1 ? 1 : 0)}%`;

/** what you can expect from a draw with the karma you have right now */
const getDrawTooltip = ({ common, uncommon, rare }) => (
    `Shows ${CARDS_SHOWN} cards. You keep one, fate keeps another.\n\n`
    + `Common ${percent(common)}\nUncommon ${percent(uncommon)}\nRare ${percent(rare)}\n\n`
    + `That's for each card. Better karma, better odds.`
);

/** [2, 5] becomes "2 to 5" */
const range = ([min, max]) => min === max ? `${min}` : `${min} to ${max}`;

const getImbueTooltip = ({ blood, imbueRange, selected }) => {
    if (!blood) return "Turns your blood into permanent stats. You don't have any blood right now.";
    return `Spends all your blood (${blood}). You pick one of ${CHOICES} ways to split the points.\n\n`
        + `Stat points ${range(imbueRange)}\n\n`
        + (selected.imbues ? "This card was already imbued, so it gets less." : "More blood and better karma, more points.");
};

const getEnchantTooltip = ({ soul, enchantOdds }) => {
    if (!soul) return "Turns your soul into a blessing. You don't have any soul right now.";
    const { nothing, minor, major, grand, rite, pact, soul: bonus } = enchantOdds;
    return `Spends all your soul (${soul}). You pick one of up to ${CHOICES}.\n\n`
        + `Permanent soul +${range(bonus)}\n`
        + (nothing > 0 ? `No blessing ${percent(nothing)}\n` : "")
        + `Minor ${percent(minor)}\nMajor ${percent(major)}\nGrand ${percent(grand)}\n\n`
        + (rite > 0 ? `Chance that a rite is offered ${percent(rite)}\n` : "")
        + `Chance that a pact is offered ${percent(pact)}\n\n`
        + "More soul and better karma, better blessings. The worse off you are, the more pacts.";
};

const getSummonTooltip = (type) => `Needs a full bar of ${type}. The better your karma, the stronger the one who answers.`;

/** shows a tooltip while the mouse is over it */
const withTooltip = (text) => ({
    onMouseMove: (e) => createTooltip(e.clientX, e.clientY, text),
    onMouseLeave: destroyTooltip,
});

function Spiel(props) {
    const game = useGame();

    const drawCardHandler = () => {
        game.draw();
    }

    return (
        <>
            <div className="spiel-under">
                <Forecast />
                <div className='rbar bar-soul'>
                    <div className='border-blood' style={{backgroundImage: `url(${game.karma == 100 ? tempkarma : tempkarmaoff})`}}></div>
                    <div className='border-blood-under karma-under'></div>
                    <div className="count-karma">{game.karma === 100 ? "" : game.karma}</div>
                    <div className='innerbar inner-karma' style={{width: `${(game.karma / 100) * 100}%`}}></div>
                    <div className="innertext innertext-karma">{KARMA_NAMES[Math.ceil(game.karma / 10)]}</div>
                </div>
                <div className='rbar bar-soul'>
                    <div className='border-blood-under soul-under'></div>
                    <div className='border-blood' style={{backgroundImage: `url(${SOUL_BARS[game.soul]})`}}></div>
                    <div className='innerbar inner-soul' style={{width: `${(game.soul / 10) * 100}%`}}></div>
                    <div className="innertext innertext-soul">{game.soul == 10 ? "CHARGED" : ""}</div>
                </div>
                <div className='rbar bar-blood'>
                    <div className='border-blood-under'></div>
                    <div className='border-blood' style={{backgroundImage: `url(${BLOOD_BARS[game.blood]})`}}></div>
                    <div className='innerbar inner-blood' style={{width: `${(game.blood / 10) * 100}%`}}></div>
                    <div className="innertext innertext-blood">{game.blood == 10 ? "ENGORGED" : ""}</div>
                </div>
                <button className="spiel-actions top-actions undo-action" style={{opacity: game.canUndo ? 1 : 0.5}} onClick={game.undo}>Undo</button>
                <button className="spiel-actions top-actions slim-actions" style={{opacity: game.canImbue ? 1 : 0.5}} onClick={game.imbue} {...withTooltip(getImbueTooltip(game))}>Imbue</button>
                <button className="spiel-actions top-actions slim-actions" style={{opacity: game.canEnchant ? 1 : 0.5}} onClick={game.enchant} {...withTooltip(getEnchantTooltip(game))}>Enchant</button>
                <button className={`spiel-actions top-actions slim-actions ${game.selected.summons === "blood" ? 'summoning' : ''}`} style={{opacity: game.canSummon("blood") ? 1 : 0.5}} onClick={() => game.summon("blood")} {...withTooltip(getSummonTooltip("blood"))}>Summon Blood</button>
                <button className={`spiel-actions top-actions slim-actions ${game.selected.summons === "soul" ? 'summoning' : ''}`} style={{opacity: game.canSummon("soul") ? 1 : 0.5}} onClick={() => game.summon("soul")} {...withTooltip(getSummonTooltip("soul"))}>Summon Soul</button>
                <button className="spiel-actions action-sunder" onClick={game.sunder}>Sunder</button>
                <button className="spiel-actions action-sacrifice" onClick={game.sacrifice}>Sacrifice</button>
                <button className="spiel-actions top-actions" style={{opacity: game.turn.points < 1 || game.offer ? 0.5 : 1}}
                    onClick={drawCardHandler}
                    {...withTooltip(getDrawTooltip(game.drawOdds))}
                >Draw</button>
                <button className={`spiel-actions top-actions ${game.turn.side === "blue" && game.turn.points === 0 ? 'out-of-points' : ''}`} onClick={game.endTurn}>End Turn</button>
            </div>
            <Points />
            <div className='spiel'>
                
                {
                    game.offer && <Offer />
                }
                {/* only hidden while you pick, otherwise the whole hand would pop up again after every draw */}
                <div style={{display: game.offer ? "none" : "contents"}}>
                {
                    game.hand.map(((v, i) => <Tile 
                            animate
                            popUpDelay={i === 0 ? 0 : 110}
                            key={v.id} 
                            size={8} 
                            card={v}
                            isInSpiel
                            styleOverride={{height: "calc(var(--au) * 63)", width: "calc(var(--au) * 63)", margin: "calc(var(--au) * 3)"}}
                    />))
                }
                </div>
            </div>
        </>
    )
}

export default Spiel
