import React from 'react'
import './App.css'
import Board from './components/Board.jsx'
import Spiel from './components/Spiel.jsx'
import Options from './components/Options.jsx'
import Ending from './components/Ending.jsx'
import Loading from './components/Loading.jsx'
import { useGame } from './context/GameContext.jsx'
import DevConsole from './dev/DevConsole.jsx'
import { startDrone, stopDrone, setDroneDarkness } from './drone'
import { preloadAssets } from "./preloadAssets";



const Filter = (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="chromatic" x="-10%" y="-10%" width="120%" height="120%">
        <feColorMatrix in="SourceGraphic" type="matrix"
          values="1 0 0 0 0
                  0 0 0 0 0
                  0 0 0 0 0
                  0 0 0 1 0"
          result="red" />
        <feOffset in="red" dx="-1" dy="0" result="redOffset" />

        <feColorMatrix in="SourceGraphic" type="matrix"
          values="0 0 0 0 0
                  0 0 0 0 0
                  0 0 1 0 0
                  0 0 0 1 0"
          result="blue" />
        <feOffset in="blue" dx="1" dy="0" result="blueOffset" />

        <feColorMatrix in="SourceGraphic" type="matrix"
          values="0 0 0 0 0
                  0 1 0 0 0
                  0 0 0 0 0
                  0 0 0 1 0"
          result="green" />

        <feBlend in="redOffset" in2="green" mode="screen" result="rg" />
        <feBlend in="rg" in2="blueOffset" mode="screen" result="split" />

        <feComponentTransfer in="split" result="bright">
          <feFuncR type="linear" slope="3" intercept="-0.4" />
          <feFuncG type="linear" slope="3" intercept="-0.4" />
          <feFuncB type="linear" slope="3" intercept="-0.4" />
        </feComponentTransfer>

        {/* bigger blur */}
        <feGaussianBlur in="bright" stdDeviation="4" result="glowRaw" />

        {/* weaker glow: scale the alpha down */}
        <feComponentTransfer in="glowRaw" result="glow">
          <feFuncA type="linear" slope="0.4" />
        </feComponentTransfer>

        <feBlend in="split" in2="glow" mode="screen" />
      </filter>
    </defs>
  </svg>
);
/**
 * OLD FILTER
const Filter = <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
        <filter id="chromatic" x="-10%" y="-10%" width="120%" height="120%">
            <feColorMatrix in="SourceGraphic" type="matrix"
                values="1 0 0 0 0
                        0 0 0 0 0
                        0 0 0 0 0
                        0 0 0 1 0"
                result="red" />
            <feOffset in="red" dx="-1" dy="0" result="redOffset" />

            <feColorMatrix in="SourceGraphic" type="matrix"
                values="0 0 0 0 0
                        0 0 0 0 0
                        0 0 1 0 0
                        0 0 0 1 0"
                result="blue" />
            <feOffset in="blue" dx="1" dy="0" result="blueOffset" />

            <feColorMatrix in="SourceGraphic" type="matrix"
                values="0 0 0 0 0
                        0 1 0 0 0
                        0 0 0 0 0
                        0 0 0 1 0"
                result="green" />

            <feBlend in="redOffset" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blueOffset" mode="screen" result="split" />

            <feComponentTransfer in="split" result="bright">
                <feFuncR type="linear" slope="3" intercept="-0.4" />
                <feFuncG type="linear" slope="3" intercept="-0.4" />
                <feFuncB type="linear" slope="3" intercept="-0.4" />
            </feComponentTransfer>
            <feGaussianBlur in="bright" stdDeviation="2" result="glow" />
            <feBlend in="split" in2="glow" mode="screen" />
        </filter>
    </defs>
</svg>
 */



const ENEMY_TERRITORY_MAX = 80; // the drone treats this many enemy territory points as the worst case

function App(props) {
    const game = useGame();
    const [ready, setReady] = React.useState(false)
    const [progress, setProgress] = React.useState(0)
    const [isLoading, setIsLoading] = React.useState(true) // stays a bit longer than ready, to fade out over the game
    const [hasSound, setHasSound] = React.useState(false)


    React.useEffect(() => {
        preloadAssets((loaded, total, percentage) => {
            setProgress(percentage);
        }).then(() => {
            setReady(true);
        });

        const playOnInteract = () => {
            startDrone();
            setHasSound(true);
        }
        window.addEventListener('click', playOnInteract, { once: true })

        return () => {
            window.removeEventListener('click', playOnInteract);
            stopDrone();
        }
    }, []);

    // low karma and enemy territory both drag the drone down
    React.useEffect(() => {
        const karmaLost = 1 - game.karma / 100;
        const enemyControl = Math.min(game.territory.red / ENEMY_TERRITORY_MAX, 1);
        setDroneDarkness(Math.min(karmaLost + enemyControl * 0.4, 1)); // low karma alone is enough to go all the way down
    }, [game.karma, game.territory, hasSound]);

    const loading = isLoading && <Loading key="loading" progress={ready ? 1 : progress} onEnd={() => setIsLoading(false)} />;

    if (!ready) return <>{loading}</>


    return (
        <>
            {loading}
            {import.meta.env.DEV && <DevConsole />}
            {/* PARENT  DIV IS CALLED .main */}
            {Filter}
            {
                !props.pseudo
                &&
                <div className='scanlines'></div>
            }
            <div class="noise-overlay"></div>
            <div className={`
                main
                ${props.pseudo ? "pseudo" : ""}
                ${props.pseudo ? props.pseudo : ""}
            `}>
                <div className='sidebar'>
                    <Spiel />
                </div>
                <div className="center">
                    <Board />
                </div>
                <Ending />
                <Options />
            </div>
        </>
    )
}

export default App
