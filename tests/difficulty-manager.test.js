/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Difficulty Manager
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
    DifficultyManager,
    DEFAULT_LEVELS
} from "../src/difficulty-manager.js";

describe("Difficulty Manager", () => {
    test("Initialises at the first difficulty level", () => {
        const manager = new DifficultyManager();

        assert.equal(manager.getLevelNumber(), 1);
        assert.equal(manager.getScore(), 0);
        assert.equal(
            manager.getCurrentLevel().name,
            "Beginner"
        );
    });

    test("Increases difficulty at the score threshold", () => {
        const manager = new DifficultyManager();

        const result = manager.updateScore(100);

        assert.equal(result.changed, true);
        assert.equal(result.direction, 1);
        assert.equal(manager.getLevelNumber(), 2);
    });

    test("Maintains the current level below the threshold", () => {
        const manager = new DifficultyManager();

        const result = manager.updateScore(99);

        assert.equal(result.changed, false);
        assert.equal(result.direction, 0);
        assert.equal(manager.getLevelNumber(), 1);
    });

    test("Supports progression across multiple levels", () => {
        const manager = new DifficultyManager();

        manager.updateScore(550);

        assert.equal(manager.getLevelNumber(), 4);
        assert.equal(
            manager.getCurrentLevel().name,
            "Hard"
        );
    });

    test("Supports decreasing difficulty", () => {
        const manager = new DifficultyManager();

        manager.updateScore(500);

        const result = manager.updateScore(50);

        assert.equal(result.changed, true);
        assert.equal(result.direction, -1);
        assert.equal(manager.getLevelNumber(), 1);
    });

    test("Returns the correct difficulty configuration", () => {
        const manager = new DifficultyManager();

        manager.updateScore(250);

        const level = manager.getCurrentLevel();

        assert.equal(level.name, "Normal");
        assert.equal(level.timeLimit, 40);
        assert.equal(level.complexity, 3);
    });

    test("Calculates progress towards the next level", () => {
        const manager = new DifficultyManager();

        manager.updateScore(50);

        assert.equal(manager.getProgress(), 50);
        assert.equal(manager.getPointsToNextLevel(), 50);
    });

    test("Returns the next difficulty level", () => {
        const manager = new DifficultyManager();

        manager.updateScore(100);

        assert.equal(
            manager.getNextLevel().name,
            "Normal"
        );

        assert.equal(
            manager.getPointsToNextLevel(),
            150
        );
    });

    test("Handles the maximum difficulty level", () => {
        const manager = new DifficultyManager();

        manager.updateScore(2000);

        assert.equal(manager.isMaxLevel(), true);
        assert.equal(manager.getLevelNumber(), 5);
        assert.equal(manager.getNextLevel(), null);
        assert.equal(manager.getProgress(), 100);
        assert.equal(manager.getPointsToNextLevel(), 0);
    });

    test("Supports custom difficulty configurations", () => {
        const manager = new DifficultyManager([
            {
                name: "Training",
                minScore: 0,
                timeLimit: 120,
                complexity: 1
            },
            {
                name: "Challenge",
                minScore: 50,
                timeLimit: 30,
                complexity: 2
            }
        ]);

        manager.updateScore(50);

        assert.equal(manager.getLevelNumber(), 2);
        assert.equal(
            manager.getCurrentLevel().name,
            "Challenge"
        );

        assert.equal(manager.isMaxLevel(), true);
    });

    test("Protects configuration and supports reset", () => {
        const levels = DEFAULT_LEVELS.map(
            (level) => ({ ...level })
        );

        const manager = new DifficultyManager(levels);

        levels[0].name = "Modified";

        const current = manager.getCurrentLevel();
        current.name = "Invalid";

        const copies = manager.getLevels();
        copies[0].name = "Changed";

        assert.equal(
            manager.getCurrentLevel().name,
            "Beginner"
        );

        manager.updateScore(1000);
        manager.reset();

        assert.equal(manager.getScore(), 0);
        assert.equal(manager.getLevelNumber(), 1);
    });

    test("Rejects invalid scores and configurations", () => {
        const manager = new DifficultyManager();

        assert.throws(
            () => manager.updateScore(-10),
            RangeError
        );

        assert.throws(
            () => manager.updateScore(NaN),
            RangeError
        );

        assert.throws(
            () => new DifficultyManager([]),
            TypeError
        );

        assert.throws(
            () => new DifficultyManager([
                DEFAULT_LEVELS[0],
                DEFAULT_LEVELS[0]
            ]),
            RangeError
        );

        assert.throws(
            () => new DifficultyManager([
                DEFAULT_LEVELS[1]
            ]),
            RangeError
        );

        assert.throws(
            () => new DifficultyManager([
                DEFAULT_LEVELS[0],
                DEFAULT_LEVELS[2],
                DEFAULT_LEVELS[1]
            ]),
            RangeError
        );
    });
});