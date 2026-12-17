/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Achievement System
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { AchievementSystem } from
    "../src/achievements.js";

function createStats(overrides = {}) {
    return {
        score: 0,
        bestStreak: 0,
        totalActions: 0,
        accuracy: 0,
        ...overrides
    };
}

describe("Achievement System", () => {
    test("Initialises with all achievements locked", () => {
        const system = new AchievementSystem();

        assert.equal(system.getTotalCount(), 6);
        assert.equal(system.getUnlockedCount(), 0);
        assert.equal(system.getLockedAchievements().length, 6);
        assert.equal(system.getProgress(), 0);
    });

    test("Unlocks the first action achievement", () => {
        const system = new AchievementSystem();

        const result = system.evaluate(
            createStats({ totalActions: 1 })
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].id, "first-steps");
        assert.equal(result[0].unlocked, true);
    });

    test("Unlocks score-based achievements", () => {
        const system = new AchievementSystem();

        system.evaluate(createStats({ score: 100 }));

        assert.equal(system.isUnlocked("century"), true);
        assert.equal(system.isUnlocked("high-performer"), false);
    });

    test("Unlocks streak-based achievements", () => {
        const system = new AchievementSystem();

        system.evaluate(
            createStats({ bestStreak: 5 })
        );

        assert.equal(system.isUnlocked("on-fire"), true);
    });

    test("Requires sufficient actions for precision", () => {
        const system = new AchievementSystem();

        system.evaluate(createStats({
            totalActions: 5,
            accuracy: 100
        }));

        assert.equal(system.isUnlocked("precision"), false);

        system.evaluate(createStats({
            totalActions: 10,
            accuracy: 90
        }));

        assert.equal(system.isUnlocked("precision"), true);
    });

    test("Unlocks multiple achievements together", () => {
        const system = new AchievementSystem();

        const result = system.evaluate(createStats({
            score: 500,
            bestStreak: 5,
            totalActions: 50,
            accuracy: 95
        }));

        assert.equal(result.length, 6);
        assert.equal(system.getUnlockedCount(), 6);
        assert.equal(system.getProgress(), 100);
    });

    test("Prevents duplicate unlocks", () => {
        const system = new AchievementSystem();
        const stats = createStats({ score: 100 });

        system.evaluate(stats);

        assert.deepEqual(system.evaluate(stats), []);
        assert.equal(system.getUnlockedCount(), 1);
    });

    test("Preserves unlocked achievements", () => {
        const system = new AchievementSystem();

        system.evaluate(createStats({ score: 100 }));
        system.evaluate(createStats({ score: 0 }));

        assert.equal(system.isUnlocked("century"), true);
    });

    test("Supports custom achievement conditions", () => {
        const system = new AchievementSystem([
            {
                id: "custom",
                name: "Custom Achievement",
                description: "Complete three rounds.",
                condition: (stats) => stats.rounds >= 3
            }
        ]);

        system.evaluate({ rounds: 2 });

        assert.equal(system.isUnlocked("custom"), false);

        system.evaluate({ rounds: 3 });

        assert.equal(system.isUnlocked("custom"), true);
    });

    test("Protects internal achievement information", () => {
        const system = new AchievementSystem();

        const achievements = system.getAchievements();

        achievements[0].name = "Modified";
        achievements[0].unlocked = true;

        assert.equal(
            system.getAchievements()[0].name,
            "First Steps"
        );

        assert.equal(system.isUnlocked("first-steps"), false);
    });

    test("Resets achievements and supports reuse", () => {
        const system = new AchievementSystem();

        system.evaluate(createStats({ score: 100 }));
        system.reset();

        assert.equal(system.getUnlockedCount(), 0);
        assert.equal(system.getProgress(), 0);

        system.evaluate(createStats({ score: 100 }));

        assert.equal(system.isUnlocked("century"), true);
    });

    test("Rejects invalid definitions and statistics", () => {
        const system = new AchievementSystem();

        assert.throws(
            () => system.evaluate(null),
            TypeError
        );

        assert.throws(
            () => new AchievementSystem([]),
            TypeError
        );

        const invalid = {
            id: "invalid",
            name: "Invalid",
            description: "",
            condition: "invalid"
        };

        assert.throws(
            () => new AchievementSystem([invalid]),
            TypeError
        );

        const duplicate = {
            ...invalid,
            condition: () => true
        };

        assert.throws(
            () => new AchievementSystem([
                duplicate,
                duplicate
            ]),
            RangeError
        );

        const nonBoolean = new AchievementSystem([
            {
                ...duplicate,
                condition: () => 1
            }
        ]);

        assert.throws(
            () => nonBoolean.evaluate({}),
            TypeError
        );
    });
});