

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
    "hollow": {
        name: "Hollow",
        description: "Moves and attacks right through other cards",
        symbol: "◌",
        isInnate: true
    },
    "sanctity": {
        name: "Sanctity",
        description: "All of its side's rolls are a bit luckier",
        symbol: "✧",
        isInnate: true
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
    }
    // ...
};

export {
    TRAITS,
    AFFLICTIONS
}