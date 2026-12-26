import React from 'react'
import Tile from './Tile'
import { useGame } from '../context/GameContext'
import { AFFLICTIONS, TRAITS } from '../effects'
import { CARDS } from '../cards'

const STAT_NAMES = { blood: "Blood", defense: "Defense", attack: "Attack" };

/** says what fate kept, it's nothing if your hand only had room for one */
const getFateText = (cards) => cards.length ? `Fate keeps ${cards.map(({ key }) => CARDS[key].name).join(", ")}` : "No room for more";

/** 4 cards, you keep one and fate keeps another. The rest are destroyed */
function DrawOffer({ offer, pick }) {
    const { cards, count, kept } = offer;

    const getClass = (card) => {
        if (!kept) return "";
        if (card === kept[0]) return "picked";
        return kept.includes(card) ? "fated" : "destroyed";
    }

    return (
        <div className="offer offer-draw">
            <div className="offer-title">
                {kept ? getFateText(kept.slice(1)) : (count > 1 ? "Keep one. Fate keeps another." : "Keep one.")}
            </div>
            <div className="offer-cards">
                {
                    cards.map((card, i) => (
                        <div key={card.id} className={`offer-card ${getClass(card)}`} onClick={() => pick(card)}>
                            <Tile
                                animate
                                popUpDelay={i * 90}
                                size={8}
                                card={card}
                                isInSpiel
                                styleOverride={{height: "calc(var(--au) * 63)", width: "calc(var(--au) * 63)", margin: 0}}
                            />
                        </div>
                    ))
                }
            </div>
        </div>
    )
}

const isRite = ({ blessing, pact }) => !!(TRAITS[blessing] ?? AFFLICTIONS[pact])?.isRite;

/** 3 ways an imbue or enchant can go */
function UpgradeOffer({ offer, pick }) {
    const { type, card, options, kept } = offer;

    return (
        <div className="offer offer-upgrade">
            <div className="offer-title">{type === "imbue" ? "Imbue" : "Enchant"} {CARDS[card.key].name}</div>
            {
                options.map((option, i) => (
                    <div key={i} className={`offer-option ${isRite(option) ? 'rite' : ''} ${kept ? (kept.includes(option) ? 'picked' : 'destroyed') : ''}`} onClick={() => pick(option)}>
                        {type === "imbue" ? <Gains gains={option.gains} /> : <Effect option={option} />}
                    </div>
                ))
            }
        </div>
    )
}

function Gains({ gains }) {
    return (
        <div className="offer-gains">
            {
                Object.keys(gains).filter((stat) => gains[stat] > 0).map((stat) => (
                    <div key={stat} className={`offer-gain ${stat}`}>+{gains[stat]} {STAT_NAMES[stat]}</div>
                ))
            }
        </div>
    )
}

// for when the enchant is too weak and there's only a pact to pick
const NO_EFFECT = { symbol: "–", name: "No blessing", description: "Only the soul" };

/** a blessing or a pact, and the soul that comes with it */
function Effect({ option: { blessing, pact, soulGain } }) {
    const { symbol, name: title, description } = TRAITS[blessing] ?? AFFLICTIONS[pact] ?? NO_EFFECT;
    return (
        <>
            <div className={`offer-symbol ${pact ? 'pact' : ''}`}>{symbol}</div>
            <div className="offer-effect">
                <div className="offer-name">
                    {title}
                    <span className="offer-soul">+{soulGain.bonus} Soul{soulGain.restored > 0 && `, ${soulGain.restored} restored`}</span>
                </div>
                <div className="offer-description">{description}</div>
            </div>
        </>
    )
}

/** takes the place of the hand while you're picking something */
function Offer() {
    const { offer, pick } = useGame();
    return offer.type === "draw" ? <DrawOffer offer={offer} pick={pick} /> : <UpgradeOffer offer={offer} pick={pick} />;
}

export default Offer
