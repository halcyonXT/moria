import React from 'react'
import './Loading.css'

const MIN_TIME = 700; // ms, otherwise it's only a flash when everything is already cached
const WIDTH = 121;
const HEIGHT = 61;
const LID = { width: 52, height: 24 };
const IRIS = 20;
const PUPIL = { width: 4, height: 15 };

/** the eye of Om on a tiny canvas, open goes from 0 to 1 */
const drawEye = (ctx, open) => {
    const [cx, cy] = [~~(WIDTH / 2), ~~(HEIGHT / 2)];
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const dot = (x, y, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    };
    /** how far the lids are from the middle at that x */
    const getLid = (x) => LID.height * open * (1 - (x / LID.width) ** 2);

    for (let x = -LID.width; x <= LID.width; x++) {
        const lid = getLid(x);
        const next = getLid(Math.min(Math.abs(x) + 1, LID.width)); // fills the gaps where the lid is steep
        for (let y = next; y <= lid; y++) {
            dot(cx + x, cy - y, "white");
            dot(cx + x, cy + y, "white");
        }
        dot(cx + x, cy - lid, "white");
        dot(cx + x, cy + lid, "white");
    }

    // only the part between the lids
    for (let x = -IRIS; x <= IRIS; x++) {
        const lid = getLid(x);
        for (let y = -IRIS; y <= IRIS; y++) {
            if (Math.abs(y) >= lid - 1) continue;
            const distance = Math.hypot(x, y);
            const isSlit = Math.abs(x) <= PUPIL.width * (1 - Math.abs(y) / PUPIL.height);
            const isRay = distance > 11 && distance < IRIS - 3 && Math.round(Math.atan2(y, x) * 20 / Math.PI) % 4 === 0;
            if (isSlit) dot(cx + x, cy + y, "white");
            else if (Math.abs(distance - IRIS + 0.5) < 0.6) dot(cx + x, cy + y, "white");
            else if (isRay) dot(cx + x, cy + y, "#777");
        }
    }

    // lashes, longer in the middle
    for (let i = -4; i <= 4; i++) {
        const x = i * 11;
        const from = getLid(x) + 3;
        for (let j = 0; j < 4 - Math.abs(i) * 0.5; j++) {
            dot(cx + x + Math.sign(i) * j * 0.5, cy - from - j, "#777");
            dot(cx + x + Math.sign(i) * j * 0.5, cy + from + j, "#777");
        }
    }
};

/** covers the game until everything is loaded, progress goes from 0 to 1. The eye opens with it */
function Loading({ progress, onEnd }) {
    const canvas = React.useRef(null);
    const target = React.useRef(0);
    const [shown, setShown] = React.useState(0);
    target.current = progress;

    // follows the real progress, just never faster than MIN_TIME
    React.useEffect(() => {
        let last = performance.now();
        let current = 0;
        let frame = null;

        const step = (now) => {
            current = Math.min(current + (now - last) / MIN_TIME, target.current);
            last = now;
            drawEye(canvas.current.getContext("2d"), current ** 2 * (3 - 2 * current)); // slow at both ends
            setShown(current);
            if (current < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <div className={`loading ${shown >= 1 ? 'done' : ''}`} onAnimationEnd={onEnd}>
            <canvas ref={canvas} width={WIDTH} height={HEIGHT}></canvas>
            <div className="loading-title">Moria</div>
            <div className="loading-progress">{Math.round(shown * 100)}%</div>
        </div>
    )
}

export default Loading
