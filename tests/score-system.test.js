/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Score System
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { ScoreSystem } from "../src/score-system.js";

describe("Score System", () => {
    test("Initialises with zero statistics", () => {
        const score = new ScoreSystem();

        assert.equal(score.getScore(), 0);
        assert.equal(score.getStreak(), 0);
        assert.equal(score.getHighScore(), 0);
        assert.equal(score.getAccuracy(), 0);
    });

    test("Awards points for correct actions", () => {
        const score = new ScoreSystem();

        assert.equal(score.recordCorrect(), 10);
        assert.equal(score.getScore(), 10);
    });

    test("Deducts points for incorrect actions", () => {
        const score = new ScoreSystem();

        score.recordCorrect();

        assert.equal(score.recordIncorrect(), 5);
        assert.equal(score.getScore(), 5);
    });

    test("Prevents negative scores", () => {
        const score = new ScoreSystem();

        assert.equal(score.recordIncorrect(), 0);
        assert.equal(score.getScore(), 0);
    });

    test("Tracks consecutive correct actions", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordCorrect();

        assert.equal(score.getStreak(), 2);
    });

    test("Awards streak bonuses", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordCorrect();

        assert.equal(score.recordCorrect(), 15);
        assert.equal(score.getScore(), 35);
        assert.equal(score.getStreak(), 3);
    });

    test("Resets the streak after an incorrect action", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordCorrect();
        score.recordCorrect();
        score.recordIncorrect();

        assert.equal(score.getStreak(), 0);
        assert.equal(score.getBestStreak(), 3);
    });

    test("Preserves the highest score", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordCorrect();
        score.recordIncorrect();

        assert.equal(score.getScore(), 15);
        assert.equal(score.getHighScore(), 20);
    });

    test("Calculates accuracy and action statistics", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordCorrect();
        score.recordCorrect();
        score.recordIncorrect();

        const statistics = score.getStatistics();

        assert.equal(statistics.correct, 3);
        assert.equal(statistics.incorrect, 1);
        assert.equal(statistics.totalActions, 4);
        assert.equal(statistics.accuracy, 75);
    });

    test("Supports custom scoring configurations", () => {
        const score = new ScoreSystem({
            basePoints: 20,
            penalty: 10,
            streakThreshold: 2,
            streakBonus: 10
        });

        assert.equal(score.recordCorrect(), 20);
        assert.equal(score.recordCorrect(), 30);
        assert.equal(score.getScore(), 50);

        score.recordIncorrect();

        assert.equal(score.getScore(), 40);

        const config = score.getConfiguration();
        config.basePoints = 999;

        assert.equal(
            score.getConfiguration().basePoints,
            20
        );
    });

    test("Rejects invalid configurations and unsafe scores", () => {
        assert.throws(
            () => new ScoreSystem({ basePoints: -10 }),
            RangeError
        );

        assert.throws(
            () => new ScoreSystem({ streakThreshold: 0 }),
            RangeError
        );

        assert.throws(
            () => new ScoreSystem({ penalty: NaN }),
            RangeError
        );

        const score = new ScoreSystem({
            basePoints: Number.MAX_SAFE_INTEGER
        });

        score.recordCorrect();

        assert.throws(
            () => score.recordCorrect(),
            RangeError
        );

        assert.equal(
            score.getScore(),
            Number.MAX_SAFE_INTEGER
        );
    });

    test("Resets all session statistics", () => {
        const score = new ScoreSystem();

        score.recordCorrect();
        score.recordIncorrect();
        score.reset();

        assert.deepEqual(score.getStatistics(), {
            score: 0,
            highScore: 0,
            streak: 0,
            bestStreak: 0,
            correct: 0,
            incorrect: 0,
            totalActions: 0,
            accuracy: 0
        });
    });
});