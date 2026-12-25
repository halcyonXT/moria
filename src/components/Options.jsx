import React from 'react'
import './Options.css'
import { changeSetting, useSettings } from '../settings'

function Slider({ name, value, onChange }) {
    return (
        <label className="option">
            <span className="option-name">{name}</span>
            <input type="range" min="0" max="100" step="5" value={value} style={{"--fill": `${value}%`}} onChange={(e) => onChange(Number(e.target.value))} />
            <span className="option-value">{value}</span>
        </label>
    )
}

function SoundPanel() {
    const { sound } = useSettings();
    const change = (key) => (value) => changeSetting("sound", key, value);

    return (
        <>
            <Slider name="Master" value={sound.master} onChange={change("master")} />
            <Slider name="Music" value={sound.music} onChange={change("music")} />
            <Slider name="Effects" value={sound.effects} onChange={change("effects")} />
        </>
    )
}

// to add a panel: write its component, add it here, and add its defaults in settings.js
const PANELS = [
    { key: "sound", name: "Sound", Panel: SoundPanel },
];

function Options() {
    const [isOpen, setIsOpen] = React.useState(false);
    const [current, setCurrent] = React.useState(PANELS[0].key);
    const { Panel } = PANELS.find(({ key }) => key === current);

    React.useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") setIsOpen(prev => !prev);
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <>
            <button className="options-open" onClick={() => setIsOpen(true)}>Options</button>
            {
                isOpen
                &&
                <div className="options-overlay" onClick={() => setIsOpen(false)}>
                    <div className="options" onClick={(e) => e.stopPropagation()}>
                        <div className="options-title">Options</div>
                        <div className="options-body">
                            <div className="options-tabs">
                                {
                                    PANELS.map(({ key, name }) => (
                                        <button key={key} className={`options-tab ${key === current ? 'active' : ''}`} onClick={() => setCurrent(key)}>{name}</button>
                                    ))
                                }
                            </div>
                            <div className="options-panel">
                                <Panel />
                            </div>
                        </div>
                        <button className="options-close" onClick={() => setIsOpen(false)}>Close</button>
                    </div>
                </div>
            }
        </>
    )
}

export default Options
