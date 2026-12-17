/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Countdown Timer
 *
 * Uses a simulated clock for deterministic testing.
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { CountdownTimer } from
    "../src/countdown-timer.js";

function createClock() {
    let now = 0;

    return {
        read: () => now,
        advance: (milliseconds) => {
            now += milliseconds;
        }
    };
}

describe("Countdown Timer", () => {
    test("Initialises with the configured duration", () => {
        const timer = new CountdownTimer(60000);

        assert.equal(timer.getDuration(), 60000);
        assert.equal(timer.getRemainingTime(), 60000);
        assert.equal(timer.getState(), "idle");
    });

    test("Starts the countdown", () => {
        const clock = createClock();

        const timer = new CountdownTimer(60000, {
            clock: clock.read
        });

        assert.equal(timer.start(), true);
        assert.equal(timer.getState(), "running");
    });

    test("Reduces remaining time as the clock advances", () => {
        const clock = createClock();

        const timer = new CountdownTimer(60000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(10000);

        assert.equal(timer.getRemainingTime(), 50000);
    });

    test("Pauses the countdown", () => {
        const clock = createClock();

        const timer = new CountdownTimer(60000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(15000);
        timer.pause();

        assert.equal(timer.getState(), "paused");

        clock.advance(20000);

        assert.equal(timer.getRemainingTime(), 45000);
    });

    test("Resumes without counting paused time", () => {
        const clock = createClock();

        const timer = new CountdownTimer(60000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(10000);
        timer.pause();

        clock.advance(30000);

        assert.equal(timer.resume(), true);

        clock.advance(5000);

        assert.equal(timer.getRemainingTime(), 45000);
    });

    test("Expires when the duration is exhausted", () => {
        const clock = createClock();

        const timer = new CountdownTimer(10000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(10000);

        assert.equal(timer.isExpired(), true);
        assert.equal(timer.getState(), "expired");
        assert.equal(timer.getRemainingTime(), 0);
    });

    test("Prevents negative remaining time", () => {
        const clock = createClock();

        const timer = new CountdownTimer(10000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(20000);

        assert.equal(timer.tick(), 0);
    });

    test("Calls the expiration callback only once", () => {
        const clock = createClock();
        let calls = 0;

        const timer = new CountdownTimer(1000, {
            clock: clock.read,
            onExpire: () => {
                calls++;
            }
        });

        timer.start();
        clock.advance(1000);

        timer.tick();
        timer.tick();
        timer.getRemainingTime();

        assert.equal(calls, 1);
    });

    test("Calculates elapsed progress", () => {
        const clock = createClock();

        const timer = new CountdownTimer(60000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(15000);

        assert.equal(timer.getProgress(), 25);
    });

    test("Resets the timer and supports reuse", () => {
        const clock = createClock();

        const timer = new CountdownTimer(10000, {
            clock: clock.read
        });

        timer.start();
        clock.advance(10000);
        timer.tick();

        timer.reset();

        assert.equal(timer.getState(), "idle");
        assert.equal(timer.getRemainingTime(), 10000);

        timer.start();
        clock.advance(2000);

        assert.equal(timer.getRemainingTime(), 8000);
    });

    test("Rejects invalid state transitions", () => {
        const timer = new CountdownTimer(60000);

        assert.equal(timer.pause(), false);
        assert.equal(timer.resume(), false);

        timer.start();

        assert.equal(timer.start(), false);

        timer.pause();

        assert.equal(timer.pause(), false);
    });

    test("Rejects invalid constructor arguments", () => {
        assert.throws(
            () => new CountdownTimer(0),
            RangeError
        );

        assert.throws(
            () => new CountdownTimer(-1000),
            RangeError
        );

        assert.throws(
            () => new CountdownTimer(NaN),
            RangeError
        );

        assert.throws(
            () => new CountdownTimer(1000, {
                clock: "invalid"
            }),
            TypeError
        );

        assert.throws(
            () => new CountdownTimer(1000, {
                onExpire: null
            }),
            TypeError
        );
    });
});