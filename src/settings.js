import { useSyncExternalStore } from 'react'

// one object per options panel, volumes go from 0 to 100, enemyDelay is ms between its actions
const DEFAULTS = {
    sound: { master: 100, music: 80, effects: 100 },
    game: { enemyDelay: 1000 },
};
const SAVE_KEY = "moria-settings";

const load = () => {
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {};
    } catch {
        // broken or blocked storage, the defaults are fine
    }
    let outp = {};
    for (let panel of Object.keys(DEFAULTS)) outp[panel] = { ...DEFAULTS[panel], ...saved[panel] };
    return outp;
};

let settings = load();
const listeners = new Set();

export const getSettings = () => settings;

/** calls the listener on every change, returns a function that stops it */
export const onSettingsChange = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** for example changeSetting("sound", "music", 50) */
export const changeSetting = (panel, key, value) => {
    settings = { ...settings, [panel]: { ...settings[panel], [key]: value } };
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(settings));
    } catch {
        // can't save, but it still works until you close the game
    }
    for (let listener of listeners) listener();
};

/** the settings inside a component, it updates by itself */
export const useSettings = () => useSyncExternalStore(onSettingsChange, getSettings);

/** type is "music" or "effects", gives 0 to 1. Squared because that's closer to how ears work */
export const getVolume = (type) => {
    const { master } = settings.sound;
    return ((master / 100) * (settings.sound[type] / 100)) ** 2;
};
