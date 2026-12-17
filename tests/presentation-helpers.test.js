import test from "node:test";
import assert from "node:assert/strict";
import { playerFieldsForMode, competitivePresentation, victoryMargin, clearSessionData } from "../src/presentation-helpers.js";

test("single-player mode exposes only player one", () => {
    assert.deepEqual(playerFieldsForMode("single"), ["player1"]);
});

test("competitive mode exposes both player fields", () => {
    assert.deepEqual(playerFieldsForMode("competitive"), ["player1", "player2"]);
});

test("cooperative mode exposes both player fields", () => {
    assert.deepEqual(playerFieldsForMode("cooperative"), ["player1", "player2"]);
});

test("competitive presentation identifies a winner", () => {
    const result = competitivePresentation([
        { name: "Ada", statistics: { score: 20 } },
        { name: "Lin", statistics: { score: 10 } }
    ]);
    assert.equal(result.status, "winner");
    assert.equal(result.winner, "Ada");
});

test("competitive presentation identifies a draw", () => {
    const result = competitivePresentation([
        { name: "Ada", statistics: { score: 20 } },
        { name: "Lin", statistics: { score: 20 } }
    ]);
    assert.equal(result.status, "draw");
    assert.equal(result.winner, null);
});

test("competitive victory margin is calculated from final scores", () => {
    assert.equal(victoryMargin([
        { statistics: { score: 260 } },
        { statistics: { score: 205 } }
    ]), 55);
});

test("competitive draw has a zero victory margin", () => {
    assert.equal(victoryMargin([
        { statistics: { score: 200 } },
        { statistics: { score: 200 } }
    ]), 0);
});

test("clearing session data resets and removes session", () => {
    let resets = 0;
    assert.equal(clearSessionData({ reset: () => { resets++; } }), null);
    assert.equal(resets, 1);
});

test("clearing null session data remains safe", () => {
    assert.equal(clearSessionData(null), null);
});
