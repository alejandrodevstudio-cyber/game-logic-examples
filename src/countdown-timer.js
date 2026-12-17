/**
 * ALEDEV / Game Logic Examples
 *
 * Module 03: Countdown Timer
 *
 * Supports pause, resume, reset, expiration
 * callbacks and an injectable clock.
 *
 * All time values are expressed in milliseconds.
 */

export class CountdownTimer {
    #duration;
    #remaining;
    #clock;
    #onExpire;
    #startedAt = 0;
    #state = "idle";

    constructor(
        duration,
        {
            clock = () => performance.now(),
            onExpire = () => {}
        } = {}
    ) {
        if (
            !Number.isSafeInteger(duration) ||
            duration <= 0
        ) {
            throw new RangeError(
                "Duration must be a positive integer."
            );
        }

        if (
            typeof clock !== "function" ||
            typeof onExpire !== "function"
        ) {
            throw new TypeError(
                "Clock and onExpire must be functions."
            );
        }

        this.#duration = duration;
        this.#remaining = duration;
        this.#clock = clock;
        this.#onExpire = onExpire;
    }

    start() {
        if (this.#state !== "idle") {
            return false;
        }

        this.#startedAt = this.#clock();
        this.#state = "running";

        return true;
    }

    tick() {
        if (this.#state !== "running") {
            return this.#remaining;
        }

        const now = this.#clock();

        const elapsed = Math.max(
            0,
            now - this.#startedAt
        );

        this.#remaining = Math.max(
            0,
            this.#remaining - elapsed
        );

        this.#startedAt = now;

        if (this.#remaining === 0) {
            this.#state = "expired";
            this.#onExpire();
        }

        return this.#remaining;
    }

    pause() {
        if (this.#state !== "running") {
            return false;
        }

        this.tick();

        if (this.#state === "expired") {
            return false;
        }

        this.#state = "paused";

        return true;
    }

    resume() {
        if (this.#state !== "paused") {
            return false;
        }

        this.#startedAt = this.#clock();
        this.#state = "running";

        return true;
    }

    reset() {
        this.#remaining = this.#duration;
        this.#startedAt = 0;
        this.#state = "idle";
    }

    getRemainingTime() {
        return this.tick();
    }

    getDuration() {
        return this.#duration;
    }

    getProgress() {
        const remaining = this.getRemainingTime();

        return (
            (this.#duration - remaining) /
            this.#duration
        ) * 100;
    }

    getState() {
        this.tick();

        return this.#state;
    }

    isExpired() {
        return this.getState() === "expired";
    }
}