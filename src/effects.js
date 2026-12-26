

const TRAITS = {
    "recovery": {
        name: "Recovery",
        description: "Regains 2 shield and blood per turn instead of 1",
        symbol: "+"
    },
    "recovery2": {
        name: "Recovery II",
        description: "Regains 3 shield and blood per turn instead of 1",
        symbol: "++"
    },
    "preservation": {
        name: "Preservation",
        description: "Survives one killing blow with 1 defense",
        symbol: "✝"
    },
    "ward": {
        name: "Ward",
        description: "Takes 1 less damage from every hit, but always at least 1",
        symbol: "◈"
    },
    "retribution": {
        name: "Retribution",
        description: "Whoever attacks it takes 2 damage",
        symbol: "⚡"
    },
    "zeal": {
        name: "Zeal",
        description: "Can still attack after moving",
        symbol: "»"
    },
    "devotion": {
        name: "Devotion",
        description: "Regains 1 soul per turn, normally soul never comes back",
        symbol: "☩"
    },
    "veil": {
        name: "Veil",
        description: "Takes 2 less damage from anyone not right next to it, but at least 1",
        symbol: "◐"
    },
    "judgement": {
        name: "Judgement",
        description: "Deals 2 more damage to wounded cards",
        symbol: "†"
    },
    "clarity": {
        name: "Clarity",
        description: "Its attacks don't get weaker with distance",
        symbol: "◎"
    },
    "communion": {
        name: "Communion",
        description: "Your cards right next to it regain 1 more shield per turn",
        symbol: "✢"
    },
    "innocence": {
        name: "Innocence",
        description: "Its attacks and kills don't cost any karma",
        symbol: "○"
    },
    "harvest": {
        name: "Harvest",
        description: "Every kill restores all of its shield, blood and soul",
        symbol: "☽"
    },
    "haste": {
        name: "Haste",
        description: "Moving it is free",
        symbol: "⇶"
    },
    "authority": {
        name: "Authority",
        description: "Also controls the tiles on its left and right",
        symbol: "♜"
    },
    // the rites, the best there is
    "rapture": {
        name: "Rite of Rapture",
        description: "When it kills, every enemy within 2 tiles of the victim takes 4 damage",
        symbol: "✺",
        isRite: true
    },
    "hive": {
        name: "Rite of the Hive",
        description: "Your cards right next to it deal 2 more damage",
        symbol: "⬡",
        isRite: true
    },
    "absolution": {
        name: "Rite of Absolution",
        description: "Its attacks go straight through shields",
        symbol: "❂",
        isRite: true
    },
    "restoration": {
        name: "Rite of Restoration",
        description: "Comes back from its first death with everything restored and 2 more attack",
        symbol: "☥",
        isRite: true
    },
    "hollow": {
        name: "Hollow",
        description: "Moves and attacks right through other cards",
        symbol: "◌"
    },
    "sanctity": {
        name: "Sanctity",
        description: "All of its side's rolls are a bit luckier",
        symbol: "✧"
    },
    // ...
};
const AFFLICTIONS = {
    "exhausted": {
        name: "Exhausted",
        description: "This card is unable to move or attack this turn",
        symbol: "⤩"
    },
    "wounded": {
        name: "Wounded",
        description: "This card won't regain blood next turn",
        symbol: "✖"
    },
    "winded": {
        name: "Winded",
        description: "Already moved this turn, but can still attack",
        symbol: "⤳"
    },
    "overblooded": {
        name: "Overblooded",
        description: "Already imbued, every new imbue gives half of the last one",
        symbol: "❖"
    },
    "hollow": {
        name: "Hollow",
        description: "There's nothing inside to work with, it can't be imbued or enchanted",
        symbol: "◌"
    },
    "contingency": {
        name: "Contingency",
        description: "Dies the moment its side's karma is 50 or less",
        symbol: "⌛︎"
    },
    // pacts, a card can have two
    "guilt": {
        name: "Pact of Guilt",
        description: "Has 2 more attack, but never recovers on its own",
        symbol: "‡",
        isPact: true
    },
    "ego": {
        name: "Pact of Ego",
        description: "Has 1 more attack and 2 more shield, but costs its side 3 karma every turn",
        symbol: "♛",
        isPact: true
    },
    "fear": {
        name: "Pact of Fear",
        description: "Has 1 more range and attack, but takes 2 more damage from every hit",
        symbol: "◉",
        isPact: true
    },
    "excess": {
        name: "Pact of Excess",
        description: "Has 8 more shield, but can only move 1 tile at a time",
        symbol: "▣",
        isPact: true
    },
    "insomnia": {
        name: "Pact of Insomnia",
        description: "Moves for free and can attack after it, but loses 1 health a turn",
        symbol: "☾",
        isPact: true
    },
    "murder": {
        name: "Pact of Murder",
        description: "Gains 1 attack with every kill, but every kill costs 5 more karma",
        symbol: "♆",
        isPact: true
    },
    "ruin": {
        name: "Rite of Ruin",
        description: "Has 2 more attack, but its death deals 6 damage to everything next to it",
        symbol: "✹",
        isPact: true,
        isRite: true
    }
    // ...
};

export {
    TRAITS,
    AFFLICTIONS
}