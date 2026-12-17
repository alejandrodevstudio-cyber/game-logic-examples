/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Randomisation Engine
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { RandomisationEngine } from
    "../src/randomisation.js";

describe("Randomisation Engine", () => {
    test("Generates the minimum integer", () => {
        const engine = new RandomisationEngine(
            () => 0
        );

        assert.equal(
            engine.randomInt(1, 10),
            1
        );
    });

    test("Generates the maximum integer", () => {
        const engine = new RandomisationEngine(
            () => 0.999999
        );

        assert.equal(
            engine.randomInt(1, 10),
            10
        );
    });

    test("Supports negative integer ranges", () => {
        const engine = new RandomisationEngine(
            () => 0
        );

        assert.equal(
            engine.randomInt(-10, -1),
            -10
        );
    });

    test("Handles a single-value integer range", () => {
        const engine = new RandomisationEngine();

        assert.equal(
            engine.randomInt(5, 5),
            5
        );
    });

    test("Produces a deterministic Fisher-Yates shuffle", () => {
        const engine = new RandomisationEngine(
            () => 0
        );

        assert.deepEqual(
            engine.shuffle([1, 2, 3, 4]),
            [2, 3, 4, 1]
        );
    });

    test("Preserves all original elements", () => {
        const engine = new RandomisationEngine();

        const result = engine.shuffle(
            [1, 2, 2, 3, 4]
        );

        assert.deepEqual(
            result.sort((a, b) => a - b),
            [1, 2, 2, 3, 4]
        );
    });

    test("Does not modify the original array", () => {
        const engine = new RandomisationEngine(
            () => 0
        );

        const original = ["A", "B", "C"];
        const shuffled = engine.shuffle(original);

        assert.deepEqual(
            original,
            ["A", "B", "C"]
        );

        assert.notEqual(shuffled, original);
    });

    test("Handles empty and single-element arrays", () => {
        const engine = new RandomisationEngine();

        assert.deepEqual(engine.shuffle([]), []);
        assert.deepEqual(engine.shuffle([42]), [42]);
        assert.equal(engine.pick([]), undefined);
    });

    test("Selects an element using the random source", () => {
        const engine = new RandomisationEngine(
            () => 0.5
        );

        assert.equal(
            engine.pick(["A", "B", "C"]),
            "B"
        );
    });

    test("Samples elements without replacement", () => {
        const engine = new RandomisationEngine(
            () => 0
        );

        const sample = engine.sample(
            [1, 2, 3, 4, 5],
            3
        );

        assert.deepEqual(sample, [2, 3, 4]);
        assert.equal(new Set(sample).size, 3);

        assert.deepEqual(
            engine.sample([1, 2, 3], 0),
            []
        );
    });

    test("Rejects invalid ranges and sample sizes", () => {
        const engine = new RandomisationEngine();

        assert.throws(
            () => engine.randomInt(10, 1),
            RangeError
        );

        assert.throws(
            () => engine.randomInt(1.5, 10),
            RangeError
        );

        assert.throws(
            () => engine.sample([1, 2], 3),
            RangeError
        );

        assert.throws(
            () => engine.sample([1, 2], -1),
            RangeError
        );

        assert.throws(
            () => engine.shuffle(null),
            TypeError
        );

        assert.throws(
            () => engine.pick("ABC"),
            TypeError
        );
    });

    test("Rejects invalid random sources", () => {
        assert.throws(
            () => new RandomisationEngine(null),
            TypeError
        );

        for (const value of [-1, 1, NaN, Infinity]) {
            const engine = new RandomisationEngine(
                () => value
            );

            assert.throws(
                () => engine.randomInt(1, 10),
                RangeError
            );
        }
    });
});