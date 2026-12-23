
import SACRIFICE_GIF from "../assets/sacrifice.gif"

export default {

    sacrifice: {
        /**
         * Will return an onEnd function that should be called when the animation ends
         * @returns {Function}
         */
        begin(selected, ...args) {
            let subject = document.querySelector(`#tile-${selected.index}`);
            let doc = document.querySelector('.main');
            if (!subject) return;

            const img = document.createElement('img')
            img.src = `${SACRIFICE_GIF}?t=${Date.now()}`;
            img.className = 'sacrifice';
            subject.prepend(img);

            let wrapper = subject.querySelector('.card-wrapper');
            let anim2 = subject.animate([
                {border: "var(--au) solid transparent"},
                {border: "var(--au) solid transparent"},
            ], {
                duration: 1,
                fill: 'forwards'
            })
            let anim1 = wrapper.animate([
                {opacity: 1},
                {opacity: 0}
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
            realElement.children[0].remove();
            let a = realElement.animate([
                {filter: "grayscale(0) blur(40px) sepia(1) saturate(10) hue-rotate(180deg)", opacity: 0, transform: "scale(1.65) rotate(5deg)"},
                {filter: "grayscale(0) blur(0px) sepia(0) saturate(1) hue-rotate(0deg)", opacity: 1, transform: "scale(1) rotate(0deg)"}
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
    }
}