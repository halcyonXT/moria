import { getVolume, onSettingsChange } from './settings'

// the background music, made entirely in code: a drowned church with an organ, a distant choir and a heartbeat

const VOLUME = 0.6; // the loudest it gets, the options menu goes from 0 to this
const BPM = 70;
const BEAT = 60 / BPM;
const STEP = BEAT / 2;
const STEPS_PER_CHORD = 16; // 2 bars

// midi notes, one round is 8 chords and takes about 55 seconds
const CHORDS = [
    { bass: 38, organ: [57, 62, 65], choir: [62, 65, 69] }, // D minor
    { bass: 34, organ: [58, 62, 65], choir: [62, 65, 70] }, // B flat
    { bass: 31, organ: [58, 62, 67], choir: [62, 67, 70] }, // G minor
    { bass: 33, organ: [57, 61, 64], choir: [61, 64, 69] }, // A, the one that wants to go home
    { bass: 38, organ: [57, 62, 65], choir: [62, 65, 69] }, // D minor
    { bass: 29, organ: [57, 60, 65], choir: [60, 65, 69] }, // F
    { bass: 31, organ: [55, 58, 62], choir: [62, 67, 70] }, // G minor
    { bass: 33, organ: [57, 61, 64], choir: [61, 64, 67] }, // A7
];
const SECTION = STEPS_PER_CHORD * 4;

// what plays every 4 chords, so it breathes instead of looping the same thing
const SECTIONS = [
    { heart: true, choir: false, walk: false },
    { heart: true, choir: true, walk: false },
    { heart: true, choir: true, walk: true },
    { heart: true, choir: false, walk: true },
    { heart: true, choir: true, walk: true },
    { heart: false, choir: true, walk: false }, // only the church
];

// the slow organ line, which note of the chord plays on every step, - is silence
const WALK_LINE = "0-1-2-1-0-1-2-1-";

// how loud every pipe is, from the lowest one up. Mostly octaves, the rest clash with the chords and wobble
const ORGAN_PIPES = [0, 1, 0.5, 0.06, 0.24, 0, 0, 0, 0.08];
const SINGERS = [
    { detune: 0, volume: 1.4 },
    { detune: -7, volume: 0.25 },
    { detune: 9, volume: 0.25 },
];
// the parts of a voice that make it sound like "oh"
const CHOIR_VOWEL = [
    { frequency: 420, gain: 1 },
    { frequency: 820, gain: 0.5 },
    { frequency: 2400, gain: 0.06 },
];

// from calm to the worst, every level drops the whole song by this many semitones
const LEVELS = [0, -3, -5, -8];

let drone = null;

const toHz = (note) => 440 * 2 ** ((note - 69) / 12);

/** goes from one number to another, sounds more even than a straight line */
const blend = (from, to, amount) => from * (to / from) ** amount;

const createGain = (ctx, value) => {
    const gain = ctx.createGain();
    gain.gain.value = value;
    return gain;
};

const createFilter = (ctx, type, frequency) => {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.7; // no whistling
    return filter;
};

/** a few seconds of fading noise, this is the big stone room */
const createEcho = (ctx, seconds) => {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
        const data = buffer.getChannelData(c);
        let last = 0;
        for (let i = 0; i < length; i++) {
            const age = i / length;
            // stone eats the highs first, so the noise gets smoother with age
            last += (Math.random() * 2 - 1 - last) * (0.5 - 0.42 * age);
            data[i] = last * (1 - age) ** 2.5;
        }
    }
    const echo = ctx.createConvolver();
    echo.buffer = buffer;
    return echo;
};

const createOrganWave = (ctx) => (
    ctx.createPeriodicWave(new Float32Array(ORGAN_PIPES.length), Float32Array.from(ORGAN_PIPES))
);

/** fades a gain in, holds it and fades it out, returns when it's over */
const shape = (gain, { start, attack, length, release, volume }) => {
    const end = start + attack + length + release;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.setValueAtTime(volume, start + attack + length);
    gain.gain.linearRampToValueAtTime(0, end);
    return end;
};

const playOrgan = ({ ctx, organ, organWave }, { note, ...timing }) => {
    const osc = ctx.createOscillator();
    const gain = createGain(ctx, 0);
    const end = shape(gain, timing);
    osc.setPeriodicWave(organWave);
    osc.frequency.value = toHz(note);
    osc.connect(gain).connect(organ);
    osc.start(timing.start);
    osc.stop(end + 0.05);
};

/** one lead singer per note and two quieter ones behind it, equal voices would clash and wobble */
const playChoir = ({ ctx, choir }, { note, ...timing }) => {
    const gain = createGain(ctx, 0);
    const end = shape(gain, timing);
    gain.connect(choir);
    for (let { detune, volume } of SINGERS) {
        const osc = ctx.createOscillator();
        const vibrato = ctx.createOscillator();
        const singer = createGain(ctx, volume);
        osc.type = "sawtooth";
        osc.frequency.value = toHz(note);
        osc.detune.value = detune;
        vibrato.frequency.value = 4.6 + Math.random() * 0.8;
        vibrato.connect(createGain(ctx, 3)).connect(osc.detune);
        osc.connect(singer).connect(gain);
        for (let node of [osc, vibrato]) {
            node.start(timing.start);
            node.stop(end + 0.05);
        }
    }
};

/** one half of a heartbeat */
const playThump = ({ ctx, heart }, start, volume) => {
    const osc = ctx.createOscillator();
    const gain = createGain(ctx, 0);
    osc.frequency.setValueAtTime(85, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.12);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
    osc.connect(gain).connect(heart);
    osc.start(start);
    osc.stop(start + 0.35);
};

const playStep = (current, step, start) => {
    const { ctx, duck, darkness } = current;
    const inChord = step % STEPS_PER_CHORD;
    // drops only happen when the chord changes, so it always stays in tune
    if (inChord === 0) current.level = current.nextLevel;

    const drop = LEVELS[current.level];
    const chord = CHORDS[Math.floor(step / STEPS_PER_CHORD) % CHORDS.length];
    const section = SECTIONS[Math.floor(step / SECTION) % SECTIONS.length];
    const chordLength = STEP * STEPS_PER_CHORD;

    // lub-dub on every other beat, it gets heavier as things get worse
    if (section.heart && step % 4 === 0) {
        const volume = 0.3 + 0.45 * darkness;
        playThump(current, start, volume);
        playThump(current, start + 0.27, volume * 0.6);
        duck.gain.setValueAtTime(1, start);
        duck.gain.linearRampToValueAtTime(0.8, start + 0.04);
        duck.gain.linearRampToValueAtTime(1, start + BEAT);
    }

    if (inChord === 0) {
        const timing = { start, attack: 0.25, length: chordLength - 0.3, release: 0.9 };
        for (let note of chord.organ) playOrgan(current, { ...timing, note: note + drop, volume: 0.06 });
        playOrgan(current, { ...timing, note: chord.bass + drop, volume: 0.12 });
        playOrgan(current, { ...timing, note: chord.bass + 12 + drop, volume: 0.07 });

        if (section.choir) {
            const swell = { start, attack: chordLength * 0.4, length: chordLength * 0.25, release: chordLength * 0.55 };
            for (let note of chord.choir) playChoir(current, { ...swell, note: note + drop, volume: 0.09 });
        }
    }

    const walkStep = WALK_LINE[inChord];
    if (section.walk && walkStep !== "-") {
        const note = chord.organ[Number(walkStep)] + drop;
        playOrgan(current, { note, start, attack: 0.02, length: STEP * 1.3, release: 0.5, volume: 0.07 });
    }

    // the whole organ opens up at the start of every section
    if (step % SECTION === 0) {
        const hit = { start, attack: 0.05, length: 1.2, release: 4 };
        for (let note of [chord.bass, chord.bass + 7, chord.bass + 12, ...chord.organ]) {
            playOrgan(current, { ...hit, note: note + drop, volume: 0.05 + 0.05 * darkness });
        }
    }
};

/** queues every note up to a point in time, a bit ahead so it never stutters */
const queueNotes = (current, until) => {
    while (current.nextTime < until) {
        playStep(current, current.step, current.nextTime);
        current.step++;
        current.nextTime += STEP;
    }
};

const updateVolume = () => {
    drone?.master.gain.setTargetAtTime(VOLUME * getVolume("music"), drone.ctx.currentTime, 0.1);
};

/** browsers only allow sound after a click, so call this from one */
export const startDrone = (ctx = new AudioContext()) => {
    if (drone) return;

    const master = createGain(ctx, 0);
    const duck = createGain(ctx, 1);
    const organ = createFilter(ctx, "lowpass", 1500);
    const heart = createGain(ctx, 1);
    const choir = createGain(ctx, 1);
    const choirVolume = createGain(ctx, 1);
    const rumble = createFilter(ctx, "highpass", 38); // cuts what you can't hear but gets tiring
    const echo = createEcho(ctx, 5);
    const echoVolume = createGain(ctx, 0.9);

    for (let { frequency, gain } of CHOIR_VOWEL) {
        const part = createFilter(ctx, "bandpass", frequency);
        part.Q.value = 4;
        choir.connect(part).connect(createGain(ctx, gain)).connect(choirVolume);
    }

    // the organ is in the room with you, the choir is mostly echo so it sounds far away
    organ.connect(duck);
    organ.connect(createGain(ctx, 0.5)).connect(echo);
    choirVolume.connect(createGain(ctx, 0.35)).connect(duck);
    choirVolume.connect(createGain(ctx, 1.6)).connect(echo);
    heart.connect(createGain(ctx, 0.15)).connect(echo);
    echo.connect(echoVolume).connect(duck);
    duck.connect(rumble).connect(master);
    heart.connect(master);

    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);

    drone = {
        ctx, master, duck, organ, heart, choir, choirVolume,
        organWave: createOrganWave(ctx),
        step: 0,
        nextTime: ctx.currentTime + 0.1,
        level: 0,
        nextLevel: 0,
        darkness: 0,
        stopListening: onSettingsChange(updateVolume),
    };
    updateVolume();
    queueNotes(drone, ctx.currentTime + 1.5);
    drone.timer = setInterval(() => queueNotes(drone, ctx.currentTime + 1.5), 200);
};

export const stopDrone = () => {
    if (!drone) return;
    clearInterval(drone.timer);
    drone.stopListening();
    drone.ctx.close?.();
    drone = null;
};

/** 0 is calm, 1 is as dark as it gets: the choir leaves, the organ sinks and the heart gets heavier */
export const setDroneDarkness = (darkness) => {
    if (!drone) return;
    const { ctx, organ, choirVolume } = drone;
    const now = ctx.currentTime;
    organ.frequency.setTargetAtTime(blend(1500, 350, darkness), now, 2);
    choirVolume.gain.setTargetAtTime(Math.max(0, 1 - darkness * 1.6), now, 3);
    drone.darkness = darkness;

    // needs a clear change to switch level, so it doesn't jump back and forth
    const exact = darkness * (LEVELS.length - 1);
    if (Math.abs(exact - drone.nextLevel) > 0.65) drone.nextLevel = Math.round(exact);
};
