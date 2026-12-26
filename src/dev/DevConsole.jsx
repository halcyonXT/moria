// Only for testing, players never get it (App.jsx only shows it while you run the dev server).
// To remove it: delete this folder, the two DevConsole lines in App.jsx and the "dev" line in GameContext.jsx
import React from 'react'
import './DevConsole.css'
import { useGame } from '../context/GameContext'
import { CARDS } from '../cards'
import { AFFLICTIONS, TRAITS } from '../effects'
import { createCard, getTier, HAND_MAX, KARMA_MAX, POINTS_PER_TURN, RESOURCE_MAX, clamp, getRound } from '../context/rules'

const TIERS = ["common", "uncommon", "rare", "summon", "hollow"];
// the ones with a max get two fields
const STATS = [
    { stat: "attack" }, { stat: "range" },
    { stat: "defense", max: "maxDefense" }, { stat: "blood", max: "maxBlood" }, { stat: "soul", max: "maxSoul" },
];

function NumberField({ name, value, min = 0, max = 99, onChange }) {
    return (
        <label className="dev-field">
            {name}
            <input type="number" min={min} max={max} value={value} onChange={(e) => onChange(clamp(Number(e.target.value), min, max))} />
        </label>
    )
}

/** a button that stays lit while it's on */
function Toggle({ name, isOn, title, onClick }) {
    return <button className={isOn ? 'on' : ''} title={title} onClick={onClick}>{name}</button>
}

function CardEditor({ card, onChange, onRemove }) {
    const setStat = (stat) => (value) => onChange({ stats: { ...card.stats, [stat]: value } });
    const toggle = (type, name) => onChange({
        [type]: card[type].includes(name) ? card[type].filter((other) => other !== name) : [...card[type], name],
    });

    return (
        <>
            <div className="dev-row">
                <b>{CARDS[card.key].name}</b> ({card.side === "blue" ? "yours" : "enemy"}, tile {card.index})
                <button onClick={onRemove}>Remove</button>
            </div>
            <div className="dev-row">
                {
                    STATS.map(({ stat, max }) => (
                        <React.Fragment key={stat}>
                            <NumberField name={stat} value={card.stats[stat]} min={stat === "range" ? 1 : 0} onChange={setStat(stat)} />
                            {max && <NumberField name="max" value={card.stats[max]} onChange={setStat(max)} />}
                        </React.Fragment>
                    ))
                }
            </div>
            {
                [["traits", TRAITS], ["afflictions", AFFLICTIONS]].map(([type, effects]) => (
                    <div key={type} className="dev-row">
                        {
                            Object.keys(effects).map((name) => (
                                <Toggle key={name} name={effects[name].name} title={effects[name].description}
                                    isOn={card[type].includes(name)} onClick={() => toggle(type, name)} />
                            ))
                        }
                    </div>
                ))
            }
        </>
    )
}

function DevConsole() {
    const { dev, board, turn, hand, enemyHand, selected, soul, blood, karma, enemyResources, troops } = useGame();
    const [isOpen, setIsOpen] = React.useState(false);
    const [position, setPosition] = React.useState({ x: window.innerWidth - 420, y: 40 }); // you can drag it by the title
    const [side, setSide] = React.useState("blue");
    const [cardKey, setCardKey] = React.useState("guard");
    const [clickMode, setClickMode] = React.useState(null); // what the next click on the board does: "place" or "edit"
    const [editedId, setEditedId] = React.useState(null);
    const [isEndless, setIsEndless] = React.useState(false); // your points never run out

    const resources = side === "blue" ? { soul, blood, karma } : enemyResources;
    const cards = Object.values(board);
    const edited = cards.find(({ id }) => id === editedId) ?? cards.find(({ id }) => id === selected.id);

    /** every change goes through here, otherwise undo would bring the old state back */
    const change = (action) => {
        dev.forgetPast();
        dev.allowVanishing();
        action();
    };

    const setResource = (key) => (value) => change(() => {
        dev.setResources(prev => ({ ...prev, [side]: { ...prev[side], [key]: value } }));
    });

    const setCard = ({ index }, changes) => change(() => {
        dev.setBoard(prev => ({ ...prev, [index]: { ...prev[index], ...changes } }));
    });

    const removeCards = (shouldRemove) => change(() => {
        dev.setBoard(prev => Object.fromEntries(Object.entries(prev).filter(([, card]) => !shouldRemove(card))));
    });

    const giveCard = () => change(() => {
        dev.setHands(prev => ({ ...prev, [side]: [createCard(side, cardKey), ...prev[side]].slice(0, HAND_MAX) }));
    });

    React.useEffect(() => {
        const onKey = (e) => {
            if (e.code === "Backquote" && e.target.tagName !== "INPUT") setIsOpen(prev => !prev); // the key under Escape
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    React.useEffect(() => {
        if (isEndless && turn.side === "blue" && turn.points < POINTS_PER_TURN) {
            dev.setTurn(prev => ({ ...prev, points: POINTS_PER_TURN }));
        }
    }, [isEndless, turn]);

    // catches the click before the game does
    React.useEffect(() => {
        if (!clickMode) return;
        const onClick = (e) => {
            const tile = e.target.closest?.('.board > .tile');
            if (!tile) return;
            e.stopPropagation();
            const index = Number(tile.id.replace('tile-', ''));
            if (clickMode === "edit") {
                setEditedId(board[index]?.id ?? null);
                setClickMode(null);
            } else if (!board[index]) {
                change(() => dev.setBoard(prev => ({ ...prev, [index]: { ...createCard(side, cardKey), index } })));
            }
        }
        document.addEventListener('click', onClick, true);
        return () => document.removeEventListener('click', onClick, true);
    }, [clickMode, board, side, cardKey]);

    const drag = (e) => {
        if (e.target.tagName === "BUTTON") return;
        const start = { x: e.clientX - position.x, y: e.clientY - position.y };
        const onMove = (e) => setPosition({ x: e.clientX - start.x, y: Math.max(e.clientY - start.y, 0) });
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', () => window.removeEventListener('pointermove', onMove), { once: true });
    }

    if (!isOpen) return <button className="dev dev-open" onClick={() => setIsOpen(true)}>dev</button>

    return (
        <div className="dev dev-console" style={{left: position.x, top: position.y}}>
            <div className="dev-row dev-title" onPointerDown={drag}>
                <b>Dev console</b>
                <button onClick={() => { setIsOpen(false); setClickMode(null); }}>Close</button>
            </div>

            <div className="dev-row">
                <Toggle name="You" isOn={side === "blue"} onClick={() => setSide("blue")} />
                <Toggle name="Enemy" isOn={side === "red"} onClick={() => setSide("red")} />
                <NumberField name="karma" value={resources.karma} max={KARMA_MAX} onChange={setResource("karma")} />
                <NumberField name="soul" value={resources.soul} max={RESOURCE_MAX} onChange={setResource("soul")} />
                <NumberField name="blood" value={resources.blood} max={RESOURCE_MAX} onChange={setResource("blood")} />
            </div>

            <div className="dev-row">
                <select value={cardKey} onChange={(e) => setCardKey(e.target.value)}>
                    {
                        TIERS.map((tier) => (
                            <optgroup key={tier} label={tier}>
                                {
                                    Object.keys(CARDS).filter((key) => getTier(key) === tier).map((key) => (
                                        <option key={key} value={key}>{CARDS[key].name}</option>
                                    ))
                                }
                            </optgroup>
                        ))
                    }
                </select>
                <button disabled={(side === "blue" ? hand : enemyHand).length >= HAND_MAX} onClick={giveCard}>To hand</button>
                <Toggle name="Click to place" title="Every click on an empty tile places one, until you turn it off"
                    isOn={clickMode === "place"} onClick={() => setClickMode(clickMode === "place" ? null : "place")} />
            </div>

            <div className="dev-row">
                <NumberField name="points" value={turn.points} onChange={(points) => change(() => dev.setTurn(prev => ({ ...prev, points })))} />
                <Toggle name="Endless points" isOn={isEndless} onClick={() => setIsEndless(!isEndless)} />
                <NumberField name="round" min={1} value={getRound(turn.number)}
                    onChange={(round) => change(() => dev.setTurn(prev => ({ ...prev, number: round * 2 - (prev.number % 2) })))} />
            </div>

            <div className="dev-row">
                <button onClick={() => removeCards((card) => card.side === "blue")}>Clear yours ({troops.blue})</button>
                <button onClick={() => removeCards((card) => card.side === "red")}>Clear enemy ({troops.red})</button>
            </div>

            <div className="dev-row">
                <Toggle name="Click to edit" title="Click any card on the board, enemies too"
                    isOn={clickMode === "edit"} onClick={() => setClickMode(clickMode === "edit" ? null : "edit")} />
                {!edited && "or select one of your cards"}
            </div>
            {
                edited && <CardEditor card={edited}
                    onChange={(changes) => setCard(edited, changes)}
                    onRemove={() => removeCards(({ id }) => id === edited.id)} />
            }
        </div>
    )
}

export default DevConsole
