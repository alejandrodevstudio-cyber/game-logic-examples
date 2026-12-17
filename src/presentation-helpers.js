export function playerFieldsForMode(mode) {
    return mode === "single" ? ["player1"] : ["player1", "player2"];
}

export function competitivePresentation(players) {
    if (!Array.isArray(players) || players.length !== 2) {
        throw new TypeError("Competitive presentation requires two players.");
    }
    const [first, second] = players;
    const equal = first.statistics.score === second.statistics.score;
    return Object.freeze({
        status: equal ? "draw" : "winner",
        winner: equal ? null : (first.statistics.score > second.statistics.score ? first.name : second.name)
    });
}

export function victoryMargin(players) {
    if (!Array.isArray(players) || players.length !== 2) {
        throw new TypeError("Victory margin requires two players.");
    }
    return Math.abs(players[0].statistics.score - players[1].statistics.score);
}

export function clearSessionData(session) {
    if (session && typeof session.reset === "function") session.reset();
    return null;
}
