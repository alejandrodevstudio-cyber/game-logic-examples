/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Rule Validation
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { RuleValidator } from
    "../src/rule-validator.js";

function createContext(overrides = {}) {
    return {
        state: "running",
        player: "Player A",
        currentPlayer: "Player A",
        remainingTime: 30000,
        actionValid: true,
        ...overrides
    };
}

describe("Rule Validator", () => {
    test("Initialises with four default rules", () => {
        const validator = new RuleValidator();

        assert.equal(validator.getRuleCount(), 4);
        assert.equal(validator.getRules().length, 4);
    });

    test("Accepts an action satisfying all rules", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext()
        );

        assert.equal(result.valid, true);
        assert.equal(result.passed.length, 4);
        assert.deepEqual(result.failures, []);
    });

    test("Rejects actions when the game is idle", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext({ state: "idle" })
        );

        assert.equal(result.valid, false);
        assert.equal(result.failures[0].id, "game-running");
    });

    test("Rejects actions when the game is paused", () => {
        const validator = new RuleValidator();

        assert.equal(
            validator.isValid(
                createContext({ state: "paused" })
            ),
            false
        );
    });

    test("Rejects actions from the wrong player", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext({ player: "Player B" })
        );

        assert.equal(result.valid, false);
        assert.equal(result.failures[0].id, "correct-player");
    });

    test("Rejects actions when time has expired", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext({ remainingTime: 0 })
        );

        assert.equal(result.valid, false);
        assert.equal(result.failures[0].id, "time-remaining");
    });

    test("Rejects invalid actions", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext({ actionValid: false })
        );

        assert.equal(result.valid, false);
        assert.equal(result.failures[0].id, "valid-action");
    });

    test("Reports multiple rule failures", () => {
        const validator = new RuleValidator();

        const result = validator.validate(
            createContext({
                state: "paused",
                player: "Player B",
                remainingTime: 0,
                actionValid: false
            })
        );

        assert.equal(result.valid, false);
        assert.equal(result.failures.length, 4);
        assert.equal(result.passed.length, 0);
        assert.equal(result.totalRules, 4);
    });

    test("Supports custom validation rules", () => {
        const validator = new RuleValidator([
            {
                id: "minimum-score",
                message: "At least 100 points are required.",
                condition: (context) =>
                    context.score >= 100
            }
        ]);

        assert.equal(
            validator.isValid({ score: 99 }),
            false
        );

        assert.equal(
            validator.isValid({ score: 100 }),
            true
        );
    });

    test("Evaluates each context independently", () => {
        const validator = new RuleValidator();

        assert.equal(
            validator.isValid(
                createContext({ state: "paused" })
            ),
            false
        );

        assert.equal(
            validator.isValid(createContext()),
            true
        );
    });

    test("Protects rule definitions and input data", () => {
        const validator = new RuleValidator();
        const context = createContext();
        const original = { ...context };

        const rules = validator.getRules();

        rules[0].id = "modified";

        validator.validate(context);

        assert.deepEqual(context, original);

        assert.equal(
            validator.getRules()[0].id,
            "game-running"
        );
    });

    test("Rejects invalid rules and contexts", () => {
        const validator = new RuleValidator();

        assert.throws(
            () => validator.validate(null),
            TypeError
        );

        assert.throws(
            () => validator.validate([]),
            TypeError
        );

        assert.throws(
            () => new RuleValidator([]),
            TypeError
        );

        const invalid = {
            id: "invalid",
            message: "Invalid rule.",
            condition: null
        };

        assert.throws(
            () => new RuleValidator([invalid]),
            TypeError
        );

        const duplicate = {
            ...invalid,
            condition: () => true
        };

        assert.throws(
            () => new RuleValidator([
                duplicate,
                duplicate
            ]),
            RangeError
        );

        const nonBoolean = new RuleValidator([
            {
                ...duplicate,
                condition: () => "yes"
            }
        ]);

        assert.throws(
            () => nonBoolean.validate({}),
            TypeError
        );
    });
});