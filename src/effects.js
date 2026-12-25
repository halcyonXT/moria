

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
    }
    // ...
};

export {
    TRAITS,
    AFFLICTIONS
}