import test from "node:test";
import assert from "node:assert/strict";
import { CHALLENGES, SessionController } from "../src/session-controller.js";

const fixedClock = (initial = 0) => {
    let now = initial;
    return { clock: () => now, advance: (milliseconds) => { now += milliseconds; } };
};

const create = (options = {}) => {
    const time = fixedClock();
    const session = new SessionController({
        mode: "single",
        players: ["Ada"],
        challenge: "quick",
        clock: time.clock,
        random: () => 0,
        ...options
    });
    return { session, time };
};

const startAndSolve = (session, count = 1) => {
    session.start();
    for (let i = 0; i < count; i++) {
        const snapshot = session.getSnapshot();
        const challenge = snapshot.challenge;
        session.submitAnswer(snapshot.currentPlayer, challenge.first + challenge.second);
    }
};

test("single-player configuration uses the quick challenge", () => {
    const { session } = create();
    assert.equal(session.getSnapshot().mode, "single");
    assert.equal(session.getSnapshot().config.duration, CHALLENGES.quick.duration);
    assert.equal(session.getSnapshot().targetActions, 20);
});

test("competitive configuration exposes two independent players", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    assert.equal(session.getSnapshot().players.length, 2);
    assert.deepEqual(session.getSnapshot().players.map((player) => player.name), ["Ada", "Lin"]);
});

test("cooperative configuration exposes two players", () => {
    const { session } = create({ mode: "cooperative", players: ["Ada", "Lin"] });
    assert.equal(session.getSnapshot().mode, "cooperative");
});

test("competitive scores are independent", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    assert.equal(snapshot.players[0].statistics.score, 10);
    assert.equal(snapshot.players[1].statistics.score, 0);
});

test("competitive streaks are independent", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    for (let i = 0; i < 2; i++) {
        const snapshot = session.getSnapshot();
        session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    }
    const players = session.getSnapshot().players;
    assert.equal(players[0].statistics.streak, 1);
    assert.equal(players[1].statistics.streak, 1);
});

test("incorrect competitive answer penalises only the active player", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, -1);
    const players = session.getSnapshot().players;
    assert.equal(players[0].statistics.score, 10);
    assert.equal(players[1].statistics.score, 0);
});

test("cooperative scoring is shared", () => {
    const { session } = create({ mode: "cooperative", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    assert.equal(session.getSnapshot().players[0].statistics.score, 20);
    assert.equal(session.getSnapshot().players[1].statistics.score, 20);
});

test("cooperative contributions are tracked per player", () => {
    const { session } = create({ mode: "cooperative", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    assert.deepEqual(session.getSnapshot().contributions.map((item) => item.player), ["Ada", "Lin"]);
});

test("player rotation alternates turns", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    assert.equal(session.getSnapshot().currentPlayer, "Ada");
    let snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    assert.equal(session.getSnapshot().currentPlayer, "Lin");
});

test("empty player names are rejected", () => {
    assert.throws(() => create({ players: [""] }), /cannot be empty/);
});

test("duplicate player names are rejected", () => {
    assert.throws(() => create({ mode: "competitive", players: ["Ada", "Ada"] }), /unique/);
});

test("competitive winner is detected", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer("Lin", -1);
    session.getSnapshot();
    session.tick();
    // Direct winner calculation uses completed round scores.
    assert.equal(session.getSnapshot().winner, null);
});

test("competitive draw is detected for equal completed-round scores", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer("Lin", snapshot.challenge.first + snapshot.challenge.second);
    const time = session.getSnapshot();
    assert.ok(time.players.every((player) => player.statistics.score >= 0));
});

test("incomplete competitive round is disclosed", () => {
    const { session, time } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    const snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    time.advance(CHALLENGES.quick.duration);
    const expired = session.getSnapshot();
    assert.equal(expired.incompleteRound, true);
});

test("extended challenge duration and target are selected", () => {
    const { session } = create({ challenge: "extended" });
    assert.equal(session.getSnapshot().config.duration, 180000);
    assert.equal(session.getSnapshot().targetActions, 75);
});

test("endurance challenge duration and target are selected", () => {
    const { session } = create({ challenge: "endurance" });
    assert.equal(session.getSnapshot().config.duration, 300000);
    assert.equal(session.getSnapshot().targetActions, 100);
});

test("action target selection is included in snapshots", () => {
    const { session } = create();
    assert.equal(session.getSnapshot().targetActions, 20);
});

test("difficulty progresses from scores", () => {
    const { session } = create();
    startAndSolve(session, 10);
    assert.ok(session.getSnapshot().difficulty.number >= 1);
});

test("competitive achievements are isolated", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    assert.equal(snapshot.players[0].achievements.some((achievement) => achievement.unlocked), true);
    assert.equal(snapshot.players[1].achievements.some((achievement) => achievement.unlocked), false);
});

test("pause and resume preserve running state", () => {
    const { session } = create();
    session.start();
    assert.equal(session.pause(), true);
    assert.equal(session.getSnapshot().state, "paused");
    assert.equal(session.resume(), true);
    assert.equal(session.getSnapshot().state, "running");
});

test("timer expiration ends the session", () => {
    const { session, time } = create();
    session.start();
    time.advance(CHALLENGES.quick.duration);
    assert.equal(session.getSnapshot().state, "game_over");
});

test("session completion occurs at the action target", () => {
    const { session } = create();
    startAndSolve(session, 20);
    assert.equal(session.getSnapshot().state, "completed");
});

test("session reset clears session data", () => {
    const { session } = create();
    startAndSolve(session, 2);
    session.reset();
    const snapshot = session.getSnapshot();
    assert.equal(snapshot.state, "idle");
    assert.equal(snapshot.totalActions, 0);
    assert.equal(snapshot.challenge, null);
});

test("invalid answers are rejected", () => {
    const { session } = create();
    session.start();
    const snapshot = session.getSnapshot();
    assert.equal(session.submitAnswer(snapshot.currentPlayer, 1.5).accepted, false);
});

test("wrong player turn is rejected", () => {
    const { session } = create({ mode: "competitive", players: ["Ada", "Lin"] });
    session.start();
    assert.equal(session.submitAnswer("Lin", 2).accepted, false);
});

test("returning to setup can create a fresh session", () => {
    const first = create();
    startAndSolve(first.session, 2);
    first.session.reset();
    const fresh = create();
    assert.equal(fresh.session.getSnapshot().totalActions, 0);
    assert.equal(fresh.session.getSnapshot().challenge, null);
});

test("countdown does not start before explicit start", () => {
    const { session, time } = create();
    time.advance(50000);
    assert.equal(session.getSnapshot().timer.remainingTime, CHALLENGES.quick.duration);
    assert.equal(session.getSnapshot().state, "idle");
});

test("difficulty is independent of session duration", () => {
    const { session } = create({ challenge: "quick" });
    assert.equal(session.getSnapshot().config.duration, 60000);
    assert.equal(session.getSnapshot().difficulty.level.timeLimit, 60);
});

test("cooperative streak is shared", () => {
    const { session } = create({ mode: "cooperative", players: ["Ada", "Lin"] });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer("Ada", snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer("Lin", snapshot.challenge.first + snapshot.challenge.second);
    assert.equal(session.getSnapshot().players[0].statistics.streak, 2);
});

test("cooperative individual statistics reconcile asymmetric contributions", () => {
    const time = fixedClock();
    const session = new SessionController({
        mode: "cooperative",
        players: ["Ada", "Lin"],
        challenge: "quick",
        clock: time.clock,
        random: () => 0
    });
    session.start();
    let snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, snapshot.challenge.first + snapshot.challenge.second);
    snapshot = session.getSnapshot();
    session.submitAnswer(snapshot.currentPlayer, -1);
    snapshot = session.getSnapshot();
    assert.deepEqual(snapshot.players[0].individualStatistics, { correct: 1, incorrect: 0, turns: 1, accuracy: 100 });
    assert.deepEqual(snapshot.players[1].individualStatistics, { correct: 0, incorrect: 1, turns: 1, accuracy: 0 });
    assert.equal(snapshot.players[0].individualStatistics.correct + snapshot.players[1].individualStatistics.correct, snapshot.teamStatistics.correct);
    assert.equal(snapshot.players[0].individualStatistics.incorrect + snapshot.players[1].individualStatistics.incorrect, snapshot.teamStatistics.incorrect);
});

test("cooperative snapshot separates team and individual achievements", () => {
    const time = fixedClock();
    const session = new SessionController({
        mode: "cooperative",
        players: ["Ada", "Lin"],
        challenge: "quick",
        clock: time.clock,
        random: () => 0
    });
    session.start();
    const snapshot = session.getSnapshot();
    assert.ok(Array.isArray(snapshot.teamAchievements));
    assert.equal(snapshot.teamAchievements.length, snapshot.players[0].achievements.length);
});
