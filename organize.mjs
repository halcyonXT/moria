// Sorts src/assets into folders and updates every import and url() that points at a moved file.
//
//   node organize.mjs          does it
//   node organize.mjs undo     puts everything back
//
// No file gets deleted, only empty folders. Put this file next to package.json and stop the dev server first.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const ASSETS = path.join(SRC, 'assets');
const LOG = path.join(ROOT, 'organize-log.json');

// ---------- where things go ----------

// whole folders, the most specific ones have to be first. What's inside keeps its name
const FOLDERS = [
    ["FRAME FRAME KARMA/new", "ui/bars/karma/new"],
    ["FRAME FRAME KARMA", "ui/bars/karma"],
    ["FRAME FRAME SOUL", "ui/bars/soul"],
    ["FRAME FRAME", "ui/bars/blood"],

    ["BLOOD BAR FRAMES", "_source/ui/blood-bar"],
    ["BLOOD BAR UNDER FRAMES", "_source/ui/blood-bar-under"],
    ["BLOOD FLUID FRAMES", "_source/ui/blood-fluid"],
    ["SOUL FLUID FRAMES", "_source/ui/soul-fluid"],
    ["SOULBORDERFRAME", "_source/ui/soul-border"],
    ["KARMA UNDER", "_source/ui/karma-under"],
    ["NEW INNERS", "_source/ui/new-inners"],
    ["OLD STAT ICONS, HIGH RES STAT ICONS", "_source/ui/old-stat-icons"],
    ["sacrificebtn", "_source/ui/sacrifice-button"],
    ["sunderbtn", "_source/ui/sunder-button"],

    ["sacrifice", "_source/effects/sacrifice"],
    ["sundergif", "_source/effects/sunder"],
    ["cracks", "_source/effects/cracks"],
    ["summon", "_source/effects/summon"],
    ["soul summon", "_source/effects/soul-summon"],

    ["_characters/striker mage", "_source/cards/striker"],
    ["Lost Soul", "_source/cards/lostsoul"],
    ["elkk", "_source/cards/elk"],
    ["owll", "_source/cards/owl"],
    ["skeletonn", "_source/cards/skeleton"],
    ["jenstrinityy", "_source/cards/jenstrinity"],
    ["prophety", "_source/cards/prophet"],
    ...[
        "apparition", "azarrework", "bbiron", "blaspheme", "blegy", "deadweight", "eidolon", "fateseeker", "fkeeper",
        "forgemaster", "gombrumm", "guard", "hallow", "knight", "knightt", "magistrate", "marshal", "minarch",
        "otherbrother", "overseer", "penance", "roguewraith", "sherrif", "soullegy", "spearshot", "third", "visionary",
    ].map((name) => [name, `_source/cards/${name}`]),
];

// single files that sit directly in assets
const FILES = {
    "fonts": ["alagard.ttf"],
    "audio": ["sacrifice.mp3", "sunder.mp3"],
    "effects": ["sacrifice.gif", "sundernew.gif"],
    "ui/borders": [
        "active-border.png", "inactive-border.png", "button-border.png", "thinborder-in.png",
        "tileborder-openbottom.png", "tileborder-triple.png", "divider.png",
    ],
    "ui/tile": [
        "cardpart.png", "newinner1.png", "newinner2.png", "newinner3.png", "over1.png", "over2.png", "over3.png", "over4.png",
        "tile-slotblessing.png", "tile-slotcurse.png", "tile-statattack.png", "tile-statblood.png", "tile-statdefense.png",
        "tile-statrange.png", "tile-statsoul.png", "tile-statsslot.png",
    ],
    "ui/bars": ["tempblood1.gif", "tempbord1.png", "tempsoul1.png", "soulfluid.gif", "underbar.gif", "underkarma.gif", "underkarma2.gif"],
    "ui/buttons": ["sacrifice-hover.gif", "sacrifice-idle.gif", "sunder-active.gif", "sunder-idle.gif"],

    "_source/cards/impaler": ["impaler PDN.pdn", "impaler.png"],
    "_source/cards/glutton": ["glutton.png"],
    "_source/ui": ["divider.pdn", "inactive-border PDN.pdn", "over1 PDN.pdn"],
    "_source/ui/inners": ["inner1 PDN.pdn", "pdninner.pdn", "inner1.png", "inner2.png", "inner3.png", "inner4.png"],

    // no code uses these
    "_unused": [
        "13bb027e-1d75-40fb-bba1-8c85e62f1dea.png", "blood-border.gif", "bloodbar.gif", "bloodbar.png", "bloodbar2.gif",
        "button-border - Copy.png", "cracks.gif", "ezgif-3e1f34948fe45fab.gif", "ezgif-51428d5e72c182d1.gif",
        "inactive-border2.png", "inactive-spiel.png", "magistrate.gif", "maintrack.mp3", "repeat-border.png",
        "spiel-border-new.png", "spiel-border-thick.png", "spiel-border.png", "spiel-border8923748790432869043.png",
        "sunder.gif", "thick-border.png", "thinborder.png", "tileborder-colors.png", "tileborder-onlysides.png",
        "tileborder-openbottomglowing.png", "tileborder-openbottomoutline.png",
    ],
};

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

/** where one asset should be, or null if it should stay */
const getDestination = (asset, cardArt) => {
    const slash = asset.lastIndexOf("/");
    const name = asset.slice(slash + 1);

    // finished card art, that includes gifs you added since this was written
    if (cardArt.has(asset) || /^_characters\/[^/]+\.(gif|png)$/.test(asset)) return `cards/${name}`;
    if (slash === -1) {
        const folder = Object.keys(FILES).find((key) => FILES[key].includes(name));
        return folder ? `${folder}/${name}` : null;
    }

    const match = FOLDERS.find(([from]) => asset.startsWith(`${from}/`));
    if (match) {
        const [from, to] = match;
        const isSource = to.startsWith("ui/") && (name.endsWith(".pdn") || name === "999999.png");
        return `${isSource ? "_source/" : ""}${to}${asset.slice(from.length)}`;
    }
    if (asset.startsWith("_characters/")) return asset.replace("_characters/", "_source/cards/");
    return null;
};

const getCardArt = () => {
    const file = "cards.js";
    const code = fs.readFileSync(path.join(SRC, file), "utf8");
    return new Set([...code.matchAll(REFERENCE)].map((match) => resolveReference(file, match[2]).replace("assets/", "")));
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

const organize = () => {
    if (fs.existsSync(LOG)) throw new Error("It already ran. Use \"node organize.mjs undo\" first if you want to run it again.");

    const assets = listFiles(ASSETS);
    const cardArt = getCardArt();
    let moves = [];
    let ignored = [];
    for (let asset of assets) {
        const to = getDestination(asset, cardArt);
        if (!to) ignored.push(asset);
        else if (to !== asset) moves.push([asset, to]);
    }

    // check everything before touching anything, windows doesn't care about capital letters so neither does this
    const taken = new Set(ignored.map((asset) => asset.toLowerCase()));
    for (let [from, to] of moves) {
        if (taken.has(to.toLowerCase()) || fs.existsSync(path.join(ASSETS, to))) throw new Error(`Two files want to be ${to}, one of them is ${from}`);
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
        // the drawings and leftovers don't have to load with the game
        if (file === "preloadAssets.js" && !after.includes("_source")) {
            after = after.replace(
                /("\/src\/assets\/\*\*\/\*\.\{[^"]*\}")/,
                "[$1, \"!/src/assets/_source/**\", \"!/src/assets/_unused/**\"]"
            );
        }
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

    console.log(`Moved ${moves.length} files and updated ${count} paths in ${edits.length} code files.`);
    if (ignored.length) console.log(`Left these alone, I don't know them:\n  ${ignored.join("\n  ")}`);
    console.log("To put it all back: node organize.mjs undo");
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
    else organize();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
