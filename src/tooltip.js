const OFFSET = 14; // gap between the cursor and the tooltip

let tooltip = null;

export const destroyTooltip = () => {
    tooltip?.remove();
    tooltip = null;
}

/** renders a tooltip next to the mouse, on the side that has more room */
export const createTooltip = (x, y, content) => {
    destroyTooltip(); // only one at a time

    const w = document.documentElement.clientWidth;
    const h = document.documentElement.clientHeight;
    const isLeft = x < w / 2;
    const isTop = y < h / 2;

    tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.append(content); // text or an element
    tooltip.style[isLeft ? "left" : "right"] = `${(isLeft ? x : w - x) + OFFSET}px`;
    tooltip.style[isTop ? "top" : "bottom"] = `${(isTop ? y : h - y) + OFFSET}px`;
    document.body.append(tooltip);
}
