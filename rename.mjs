// Renames the files in src/assets to what they really are, and updates every import and url() that uses them.
// The image variables in cards.js get the same names too.
//
//   node rename.mjs          does it
//   node rename.mjs undo     puts everything back
//
// No file gets deleted. Put this file next to package.json and stop the dev server first.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const ASSETS = path.join(SRC, 'assets');
const LOG = path.join(ROOT, 'rename-log.json');

// ---------- new names ----------

// whole folders or single files, the most specific ones have to be first
const NAMES = [
    // cards, named like in the game
    ["cards/knight.gif", "cards/paladin.gif"],
    ["cards/visionary.gif", "cards/seer.gif"],
    ["cards/bbiron.gif", "cards/brother-iron.gif"],
    ["cards/absolon.gif", "cards/absolon-vane.gif"],
    ["cards/sherrif.gif", "cards/sheriff.gif"],
    ["cards/lostsoul.gif", "cards/lost-soul.gif"],
    ["cards/raziel.gif", "cards/father-raziel.gif"],
    ["cards/eidolon.gif", "cards/primarch-pike.gif"],
    ["cards/rend.gif", "cards/brother-sever.gif"],
    ["cards/xix.gif", "cards/xix-reborn.gif"],
    ["cards/wraith.gif", "cards/ashkarai-neo.gif"],
    ["cards/impaler.gif", "cards/wretched-azar.gif"],
    ["cards/blaspheme.gif", "cards/wretched-azar-old.gif"], // before the rework
    ["cards/apparittion.gif", "cards/apparition.gif"],
    ["cards/rattle.gif", "cards/nine-life-bishop.gif"],
    ["cards/deadweightt.gif", "cards/deadweight.gif"],
    ["cards/soullegendary.gif", "cards/halloway-second.gif"],
    ["cards/prophet.gif", "cards/first-prophet.gif"],
    ["cards/jenstrinity.gif", "cards/jens-trinity.gif"],
    ["cards/overascended.gif", "cards/maw-burgeon.gif"],
    ["cards/hallowaythird.gif", "cards/rasp-ozel.gif"],
    ["cards/scarecrow.gif", "cards/old-scarecrow.gif"],
    ["cards/kingsman.gif", "cards/archwarden.gif"],
    ["cards/striker.gif", "cards/striker-mage.gif"],
    ["cards/mother.gif", "cards/mother-theodora.gif"],

    // their frames, same names as the cards
    ["_source/cards/visionary/eidolon.gif", "_source/cards/primarch-pike/primarch-pike.gif"],
    ["_source/cards/visionary/ezgif-57cba3b87993000a.gif", "_source/cards/seer/seer.gif"],
    ["_source/cards/forgemaster/rattle.gif", "_source/cards/nine-life-bishop/nine-life-bishop.gif"],
    ["_source/cards/impaler/impaler.png", "_source/cards/wretched-azar/final.png"],
    ["_source/cards/impaler/impaler PDN.pdn", "_source/cards/wretched-azar/final.pdn"],
    ["_source/cards/azarrework", "_source/cards/wretched-azar"],
    ["_source/cards/blaspheme", "_source/cards/wretched-azar-old"],
    ["_source/cards/knightt", "_source/cards/paladin"],
    ["_source/cards/knight", "_source/cards/sentry"],
    ["_source/cards/bbiron", "_source/cards/brother-iron"],
    ["_source/cards/blegy", "_source/cards/maw-burgeon"],
    ["_source/cards/eidolon", "_source/cards/primarch-pike"],
    ["_source/cards/visionary", "_source/cards/seer"],
    ["_source/cards/fkeeper", "_source/cards/absolon-vane"],
    ["_source/cards/hallow", "_source/cards/father-raziel"],
    ["_source/cards/jenstrinity", "_source/cards/jens-trinity"],
    ["_source/cards/kingsman", "_source/cards/archwarden"],
    ["_source/cards/lostsoul", "_source/cards/lost-soul"],
    ["_source/cards/marshal", "_source/cards/ozon"],
    ["_source/cards/minarch", "_source/cards/xix-reborn"],
    ["_source/cards/mother", "_source/cards/mother-theodora"],
    ["_source/cards/otherbrother", "_source/cards/brother-sever"],
    ["_source/cards/overseer", "_source/cards/despot"],
    ["_source/cards/prophet", "_source/cards/first-prophet"],
    ["_source/cards/roguewraith", "_source/cards/ashkarai-neo"],
    ["_source/cards/scarecrow", "_source/cards/old-scarecrow"],
    ["_source/cards/sherrif", "_source/cards/sheriff"],
    ["_source/cards/soullegy", "_source/cards/halloway-second"],
    ["_source/cards/striker", "_source/cards/striker-mage"],
    ["_source/cards/third", "_source/cards/rasp-ozel"],

    // bars
    ["ui/bars/tempblood1.gif", "ui/bars/blood-fluid.gif"],
    ["ui/bars/soulfluid.gif", "ui/bars/soul-fluid.gif"],
    ["ui/bars/tempbord1.png", "ui/bars/bar-border.png"],
    ["ui/bars/tempsoul1.png", "ui/bars/bar-border-filled.png"],
    ["ui/bars/underbar.gif", "ui/bars/blood-under.gif"],
    ["ui/bars/underkarma.gif", "ui/bars/soul-under.gif"], // the soul bar uses this one
    ["ui/bars/underkarma2.gif", "ui/bars/karma-under.gif"],
    ["ui/bars/karma/new/0.png", "ui/bars/karma/border.png"],
    ["ui/bars/karma/new/1.png", "ui/bars/karma/border-full.png"],

    // the hand
    ["ui/tile/cardpart.png", "ui/hand/background.png"],
    ["ui/borders/active-border.png", "ui/hand/border.png"],
    ["ui/borders/inactive-border.png", "ui/hand/border-inactive.png"],

    // tiles
    ["ui/borders/tileborder-openbottom.png", "ui/tile/border.png"],
    ["ui/borders/tileborder-triple.png", "ui/tile/border-selected.png"],
    ["ui/borders/thinborder-in.png", "ui/tile/border-empty.png"],
    ["ui/tile/newinner1.png", "ui/tile/pattern-1.png"],
    ["ui/tile/newinner2.png", "ui/tile/pattern-2.png"],
    ["ui/tile/newinner3.png", "ui/tile/pattern-3.png"],
    ["ui/tile/over1.png", "ui/tile/shade-1.png"],
    ["ui/tile/over2.png", "ui/tile/shade-2.png"],
    ["ui/tile/over3.png", "ui/tile/shade-3.png"],
    ["ui/tile/over4.png", "ui/tile/shade-4.png"],
    ["ui/tile/tile-slotblessing.png", "ui/tile/eye-blessings.png"],
    ["ui/tile/tile-slotcurse.png", "ui/tile/eye-curses.png"],
    ["ui/tile/tile-statattack.png", "ui/tile/stat-attack.png"],
    ["ui/tile/tile-statblood.png", "ui/tile/stat-blood.png"],
    ["ui/tile/tile-statdefense.png", "ui/tile/stat-defense.png"],
    ["ui/tile/tile-statrange.png", "ui/tile/stat-range.png"],
    ["ui/tile/tile-statsoul.png", "ui/tile/stat-soul.png"],
    ["ui/tile/tile-statsslot.png", "ui/tile/stat-slot.png"],

    // buttons and effects
    ["ui/borders/button-border.png", "ui/buttons/border.png"],
    ["ui/borders/divider.png", "ui/divider.png"],
    ["ui/buttons/sunder-active.gif", "ui/buttons/sunder-hover.gif"],
    ["effects/sundernew.gif", "effects/sunder.gif"],

    // drawings of the ui
    ["_source/ui/inactive-border PDN.pdn", "_source/ui/hand-border.pdn"],
    ["_source/ui/over1 PDN.pdn", "_source/ui/tile-shade.pdn"],
    ["_source/ui/karma-under/new/new/new", "_source/ui/karma-under/v4"],
    ["_source/ui/karma-under/new/new", "_source/ui/karma-under/v3"],
    ["_source/ui/karma-under/new", "_source/ui/karma-under/v2"],
    ["_source/ui/soul-fluid/New folder", "_source/ui/soul-fluid/v2"],

    // leftovers
    ["_unused/13bb027e-1d75-40fb-bba1-8c85e62f1dea.png", "_unused/cracked-background.png"],
    ["_unused/ezgif-3e1f34948fe45fab.gif", "_unused/sacrifice-old.gif"],
    ["_unused/ezgif-51428d5e72c182d1.gif", "_unused/absolon-vane-old.gif"],
    ["_unused/button-border - Copy.png", "_unused/button-border-copy.png"],
    ["_unused/spiel-border8923748790432869043.png", "_unused/spiel-border-8.png"],
];

// ---------- reading ----------

/** every file under a folder, as paths relative to it, always with / */
const listFiles = (folder, prefix = "") => {
    let outp = [];
    for (let entry of fs.readdirSync(path.join(folder, prefix), { withFileTypes: true })) {
        const name = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) outp.push(...listFiles(folder, name));
        else outp.push(name);
    }
    return outp;
};

/** every folder inside a folder */
const listFolders = (folder) => {
    let outp = [];
    for (let entry of fs.readdirSync(folder, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const inner = path.join(folder, entry.name);
        outp.push(inner, ...listFolders(inner));
    }
    return outp;
};

// anything that looks like a path to a file, inside quotes or url()
const REFERENCE = /(["'(])((?:\.\.?\/|\/src\/)[^"'()\n]*?\.(?:png|jpe?g|gif|webp|svg|ttf|otf|woff2?|mp3|wav|ogg|mp4|webm))(?=["')?])/g;

/** what a path in the code points at, relative to src */
const resolveReference = (file, reference) => (
    reference.startsWith("/src/") ? reference.slice(5) : path.posix.join(path.posix.dirname(file), reference)
);

/** the opposite, keeps absolute paths absolute */
const createReference = (file, target, old) => {
    if (old.startsWith("/src/")) return `/src/${target}`;
    const relative = path.posix.relative(path.posix.dirname(file), target);
    return relative.startsWith(".") ? relative : `./${relative}`;
};

// ---------- planning ----------

const getNewName = (asset) => {
    const match = NAMES.find(([from]) => asset === from || asset.startsWith(`${from}/`));
    return match ? match[1] + asset.slice(match[0].length) : asset;
};

/** brother-iron becomes brotherIron */
const toVariable = (name) => name.replace(/-(\w)/g, (all, letter) => letter.toUpperCase());

/** names the images in cards.js after their files, the keys of the cards stay because the rules use them */
const renameVariables = (code) => {
    let names = {};
    code = code.replace(/import (\w+)( from ["']\.\/assets\/cards\/([\w-]+)\.\w+["'])/g, (all, old, rest, file) => {
        names[old] = toVariable(file);
        return `import ${names[old]}${rest}`;
    });
    return code.replace(/(\bimage: )(\w+)/g, (all, start, old) => start + (names[old] ?? old));
};

// ---------- doing ----------

const moveFile = (from, to) => {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(from, to);
};

/** removes the folders that ended up empty */
const removeEmptyFolders = (folders) => {
    const deepestFirst = [...new Set(folders)].sort((a, b) => b.length - a.length);
    for (let folder of deepestFirst) {
        while (folder !== ASSETS && folder.startsWith(ASSETS) && fs.existsSync(folder) && fs.readdirSync(folder).length === 0) {
            fs.rmdirSync(folder);
            folder = path.dirname(folder);
        }
    }
};

const undoMoves = (moves) => {
    for (let [from, to] of [...moves].reverse()) moveFile(path.join(ASSETS, to), path.join(ASSETS, from));
    removeEmptyFolders(moves.map(([, to]) => path.dirname(path.join(ASSETS, to))));
};

const rename = () => {
    if (fs.existsSync(LOG)) throw new Error("It already ran. Use \"node rename.mjs undo\" first if you want to run it again.");

    const assets = listFiles(ASSETS);
    const moves = assets.map((asset) => [asset, getNewName(asset)]).filter(([from, to]) => from !== to);
    const moved = new Set(moves.map(([from]) => from));
    if (moves.length === 0) throw new Error("There's nothing to rename. Did you run organize.mjs first?");

    // check everything before touching anything, windows doesn't care about capital letters so neither does this
    const taken = new Set(assets.filter((asset) => !moved.has(asset)).map((asset) => asset.toLowerCase()));
    for (let [from, to] of moves) {
        if (taken.has(to.toLowerCase())) throw new Error(`Two files want to be ${to}, one of them is ${from}`);
        taken.add(to.toLowerCase());
    }

    // work out the new code
    const newPlace = new Map(moves.map(([from, to]) => [`assets/${from}`, `assets/${to}`]));
    let edits = [];
    let count = 0;
    const code = listFiles(SRC).filter((name) => /\.(jsx?|tsx?|css)$/.test(name));
    if (fs.existsSync(path.join(ROOT, "index.html"))) code.push("../index.html"); // the tab icon could be in assets
    for (let file of code) {
        const before = fs.readFileSync(path.join(SRC, file), "utf8");
        let after = before.replace(REFERENCE, (all, open, reference) => {
            const target = newPlace.get(resolveReference(file, reference));
            if (!target) return all;
            count++;
            return open + createReference(file, target, reference);
        });
        if (file === "cards.js") after = renameVariables(after);
        if (after !== before) edits.push({ file, before, after });
    }

    fs.writeFileSync(LOG, JSON.stringify({ moves, edits }));

    let done = [];
    try {
        for (let [from, to] of moves) {
            moveFile(path.join(ASSETS, from), path.join(ASSETS, to));
            done.push([from, to]);
        }
        for (let { file, after } of edits) fs.writeFileSync(path.join(SRC, file), after);
    } catch (error) {
        for (let { file, before } of edits) fs.writeFileSync(path.join(SRC, file), before);
        undoMoves(done);
        fs.rmSync(LOG);
        throw new Error(`${error.message}\nEverything is back how it was. Something is probably using that file: stop the dev server, close paint.net and try again.`);
    }
    removeEmptyFolders(listFolders(ASSETS));

    console.log(`Renamed ${moves.length} files and updated ${count} paths in ${edits.length} code files.`);
    console.log("To put it all back: node rename.mjs undo");
};

const undo = () => {
    if (!fs.existsSync(LOG)) throw new Error("There's nothing to undo.");
    const { moves, edits } = JSON.parse(fs.readFileSync(LOG, "utf8"));

    const changed = edits.filter(({ file, after }) => fs.readFileSync(path.join(SRC, file), "utf8") !== after);
    if (changed.length) throw new Error(`You changed these since, undo would erase that:\n  ${changed.map(({ file }) => file).join("\n  ")}`);
    const gone = moves.filter(([, to]) => !fs.existsSync(path.join(ASSETS, to)));
    if (gone.length) throw new Error(`These aren't where I put them:\n  ${gone.map(([, to]) => to).join("\n  ")}`);

    undoMoves(moves);
    for (let { file, before } of edits) fs.writeFileSync(path.join(SRC, file), before);
    fs.rmSync(LOG);
    console.log("Everything is back how it was.");
};

try {
    if (process.argv[2] === "undo") undo();
    else rename();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
