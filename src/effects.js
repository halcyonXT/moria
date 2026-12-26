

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
        description: "Takes 2 less damage from anyone who isn't right next to it, but always at least 1",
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
    // pacts, a card can only have one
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
    }
    // ...
};

export {
    TRAITS,
    AFFLICTIONS
}