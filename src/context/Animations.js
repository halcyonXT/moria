
import SACRIFICE_GIF from "../assets/effects/sacrifice.gif"
import SUNDER_GIF from '../assets/effects/sunder.gif';

export default {

    sacrifice: {
        /**
         * Will return an onEnd function that should be called when the animation ends
         * @returns {Function}
         */
        begin(selected, ...args) {
            let subject = document.querySelector(`#tile-${selected.index}`);
            let doc = document.querySelector('.main');
            let wrapper = subject?.querySelector('.card-wrapper');
            if (!wrapper) return; // no card there anymore

            const img = document.createElement('img')
            img.src = `${SACRIFICE_GIF}?t=${Date.now()}`;
            img.className = 'sacrifice';
            subject.prepend(img);

            let anim2 = subject.animate([
                // it gets bigger than its tile, without pointerEvents it would block clicks on the cards around it
                { border: "var(--au) solid transparent", pointerEvents: "none" },
                { border: "var(--au) solid transparent", pointerEvents: "none" },
            ], {
                duration: 1,
                fill: 'forwards'
            })
            let anim1 = wrapper.animate([
                { opacity: 1 },
                { opacity: 0 }
            ], {
                duration: 500,
                easing: "ease-out",
                fill: 'forwards'
            });
            doc.animate([
                { transform: 'translate(0, 0)' },
                { transform: 'translate(-6px, 3px)' },
                { transform: 'translate(5px, -4px)' },
                { transform: 'translate(-4px, 4px)' },
                { transform: 'translate(3px, -3px)' },
                { transform: 'translate(-2px, 2px)' },
                { transform: 'translate(0, 0)' }
            ], {
                duration: 350,
                delay: 750,
                easing: 'ease-out'
            });
            return () => this.end(selected.index, [anim1, anim2])
        },

        end(index, anims = []) {
            let realElement = document.querySelector(`#tile-${index}`);
            realElement.querySelector('.sacrifice')?.remove();
            let a = realElement.animate([
                { filter: "grayscale(0) blur(40px) sepia(1) saturate(10) hue-rotate(180deg)", opacity: 0, transform: "scale(1.65) rotate(5deg)", pointerEvents: "none" },
                { filter: "grayscale(0) blur(0px) sepia(0) saturate(1) hue-rotate(0deg)", opacity: 1, transform: "scale(1) rotate(0deg)", pointerEvents: "none" }
            ], {
                duration: 500
            })

            a.finished.then(() => {
                a.cancel();
            });

            for (let anim of anims) {
                anim?.cancel();
            }
        }
    },

    sunder: {
        chargeMs: 750,

        shake: [
            { transform: 'translate(0, 0) scale(1)' },
            { transform: 'translate(-4px, 2px) scale(1.03)' },
            { transform: 'translate(3.5px, -3px) scale(1.06)' },
            { transform: 'translate(-4.5px, -2.5px) scale(1.09)' },
            { transform: 'translate(3px, 3.5px) scale(1.12)' },
            { transform: 'translate(-3.5px, -3px) scale(1.15)' },
            { transform: 'translate(4px, 2.5px) scale(1.17)' },
            { transform: 'translate(-3px, -4px) scale(1.19)' },
            { transform: 'translate(2.5px, 3px) scale(1.21)' },
            { transform: 'translate(-2px, -2.5px) scale(1.23)' },
            { transform: 'translate(2px, 2px) scale(1.25)' },
            { transform: 'translate(-1.5px, -1.5px) scale(1.27)' },
            { transform: 'translate(1px, 1px) scale(1.29)' },
            { transform: 'translate(0, 0) scale(1.3)' },
        ],

        fadeOut: [{ opacity: 1 }, { opacity: 0 }],

        // the burst makes the tile a lot bigger, without pointerEvents it would block clicks on the cards around it
        hideBorder: [
            { border: '0px solid transparent', pointerEvents: 'none' },
            { border: '0px solid transparent', pointerEvents: 'none' },
        ],

        colorShift: [
            { filter: 'grayscale(0) sepia(0) invert(0) contrast(1.5) saturate(1) hue-rotate(0deg)', position: 'relative', zIndex: '9' },
            { filter: 'grayscale(0) sepia(1) invert(1) contrast(2) saturate(1) hue-rotate(720deg)', position: 'relative', zIndex: '9' },
        ],

        burst: [
            { filter: 'grayscale(0) blur(0px) sepia(1) invert(1) contrast(2) saturate(5) hue-rotate(0deg)', position: 'relative', zIndex: '9', opacity: 1, transform: 'scale(1.3) rotate(0deg)' },
            { filter: 'grayscale(0) blur(40px) sepia(1) invert(1) contrast(2) saturate(5) hue-rotate(0deg)', position: 'relative', zIndex: '9', opacity: 0, transform: 'scale(2.65) rotate(5deg)' },
        ],

        screenShake: [
            { transform: 'translate(0, 0)' },
            { transform: 'translate(-6px, 3px)' },
            { transform: 'translate(5px, -4px)' },
            { transform: 'translate(-4px, 4px)' },
            { transform: 'translate(3px, -3px)' },
            { transform: 'translate(-2px, 2px)' },
            { transform: 'translate(0, 0)' },
        ],

        revealTile: [
            { filter: 'grayscale(0) blur(40px) sepia(1) saturate(10) hue-rotate(180deg)', opacity: 0, transform: 'scale(1.65) rotate(5deg)' },
            { filter: 'grayscale(0) blur(0px) sepia(0) saturate(1) hue-rotate(0deg)', opacity: 1, transform: 'scale(1) rotate(0deg)' },
        ],

        /** Returns a function that reveals the empty tile, or null if there is no tile. */
        begin({ index }) {
            const tile = document.querySelector(`#tile-${index}`);
            if (!tile) return null;

            const gif = document.createElement('img');
            gif.src = `${SUNDER_GIF}?t=${Date.now()}`; // forces the gif to restart
            gif.className = 'sunder';
            tile.prepend(gif);

            const wrapper = tile.querySelector('.card-wrapper');
            const duration = this.chargeMs;

            // order matters: later animations override earlier ones
            const shake = tile.animate(this.shake, { duration, easing: 'linear' });
            const fade = wrapper.animate(this.fadeOut, { duration: 500, easing: 'ease-out', fill: 'forwards' });
            const border = tile.animate(this.hideBorder, { duration: 1, fill: 'forwards' });
            const color = tile.animate(this.colorShift, { duration, easing: 'ease-out' });
            const burst = tile.animate(this.burst, { duration: 150, delay: duration, easing: 'ease-out', fill: 'forwards' });
            document.querySelector('.main')?.animate(this.screenShake, { duration: 350, delay: duration, easing: 'ease-out' });

            const removeGif = () => gif.remove();
            color.finished.then(removeGif, removeGif);

            return () => {
                const emptyTile = document.querySelector(`#tile-${index}`);
                const reveal = emptyTile?.animate(this.revealTile, { duration: 500 });
                reveal?.finished.then(() => {
                    [shake, fade, border, color, burst, reveal].forEach((animation) => animation.cancel());
                });
            };
        },
    },

    death: {
        fall: [
            { transform: 'scale(1)', filter: 'brightness(4)', opacity: 1 },
            { transform: 'scale(1.05) rotate(-2deg)', filter: 'brightness(1) grayscale(1)', opacity: 1, offset: 0.35 },
            { transform: 'translateY(12%) scale(0.85) rotate(5deg)', filter: 'brightness(0.3) grayscale(1) blur(3px)', opacity: 0 },
        ],

        /** the real card is gone right away, so this leaves a copy behind that falls apart */
        begin(index) {
            const tile = document.querySelector(`#tile-${index}`);
            if (!tile?.querySelector('.card-wrapper')) return;

            const copy = tile.cloneNode(true);
            copy.removeAttribute('id');
            copy.classList.remove('target', 'available', 'selected');
            Object.assign(copy.style, {
                position: 'absolute',
                left: `${tile.offsetLeft}px`,
                top: `${tile.offsetTop}px`,
                width: `${tile.offsetWidth}px`,
                height: `${tile.offsetHeight}px`,
                margin: 0,
                zIndex: 98,
                pointerEvents: 'none',
            });
            tile.parentElement.append(copy);

            const removeCopy = () => copy.remove();
            copy.animate(this.fall, { duration: 800, easing: 'ease-in', fill: 'forwards' }).finished.then(removeCopy, removeCopy);
        },
    },

    attack: {
        begin(from, to) {
            const attacker = document.querySelector(`#tile-${from}`);
            const target = document.querySelector(`#tile-${to}`);
            if (!attacker || !target) return;

            const a = attacker.getBoundingClientRect();
            const b = target.getBoundingClientRect();
            const distance = Math.hypot(b.left - a.left, b.top - a.top);
            const x = (b.left - a.left) / distance * a.width * 0.5;
            const y = (b.top - a.top) / distance * a.height * 0.5;

            // lunge half a tile towards the target and back
            attacker.animate([
                { transform: 'translate(0, 0)', zIndex: 99 },
                { transform: `translate(${x}px, ${y}px) scale(1.1)`, zIndex: 99, offset: 0.35 },
                { transform: 'translate(0, 0)', zIndex: 99 },
            ], { duration: 320, easing: 'ease-out' });

            target.animate([
                { transform: 'translate(0, 0)', filter: 'brightness(4)' },
                { transform: 'translate(-5px, 3px)', filter: 'brightness(3)' },
                { transform: 'translate(4px, -3px)', filter: 'brightness(2)' },
                { transform: 'translate(-2px, 2px)', filter: 'brightness(1.5)' },
                { transform: 'translate(0, 0)', filter: 'brightness(1)' },
            ], { duration: 300, delay: 100, easing: 'ease-out' });
        },
    },

}
