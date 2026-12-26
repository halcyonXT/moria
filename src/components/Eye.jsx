import React from 'react'
import { createTooltip, destroyTooltip } from '../tooltip'

/** a row for every effect: its icon, name and what it does */
const createEffectList = (names, effects) => {
    const list = document.createElement('div');
    list.className = 'effect-list';
    for (let name of names) {
        const { symbol, name: title, description, isRite } = effects[name];
        const row = document.createElement('div');
        row.className = `effect-row ${isRite ? 'rite' : ''}`;
        for (let [className, text] of [["effect-symbol", symbol], ["effect-name", title], ["effect-description", description]]) {
            const part = document.createElement('div');
            part.className = className;
            part.textContent = text;
            row.append(part);
        }
        list.append(row);
    }
    return list;
}

function EyeCount({ names, effects }) {
    const isHovered = React.useRef(false);

    // the card can die or lose its last effect while you're hovering, and then onMouseLeave never comes
    React.useEffect(() => () => {
        if (isHovered.current) destroyTooltip();
    }, []);

    return (
        <div className="eye-count"
            onMouseMove={(e) => {
                isHovered.current = true;
                createTooltip(e.clientX, e.clientY, createEffectList(names, effects));
            }}
            onMouseLeave={() => {
                isHovered.current = false;
                destroyTooltip();
            }}
        >{names.length}</div>
    )
}

/** one of the two eyes on a card, it turns into a number when there is something to see. type is "blessings" or "curses" */
function Eye({ type, names, effects }) {
    const hasAny = names.length > 0;

    return (
        <div className={`card-karma card-${type} ${hasAny ? 'has-any' : ''}`}>
            {hasAny && <EyeCount names={names} effects={effects} />}
        </div>
    )
}

export default Eye
