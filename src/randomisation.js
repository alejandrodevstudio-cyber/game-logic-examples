/**
 * ALEDEV / Game Logic Examples
 *
 * Module 05: Randomisation Engine
 *
 * Fisher-Yates shuffle, random selection
 * and sampling without replacement.
 *
 * Supports an injectable random source.
 */

export class RandomisationEngine {
    #random;

    constructor(random = Math.random) {
        if (typeof random !== "function") {
            throw new TypeError(
                "Random source must be a function."
            );
        }

        this.#random = random;
    }

    #next() {
        const value = this.#random();

        if (
            !Number.isFinite(value) ||
            value < 0 ||
            value >= 1
        ) {
            throw new RangeError(
                "Random source must return a value in [0, 1)."
            );
        }

        return value;
    }

    randomInt(min, max) {
        if (
            !Number.isSafeInteger(min) ||
            !Number.isSafeInteger(max) ||
            min > max
        ) {
            throw new RangeError(
                "Invalid integer range."
            );
        }

        const range = max - min + 1;

        if (!Number.isSafeInteger(range)) {
            throw new RangeError(
                "Integer range is too large."
            );
        }

        return min + Math.floor(
            this.#next() * range
        );
    }

    shuffle(items) {
        if (!Array.isArray(items)) {
            throw new TypeError(
                "Input must be an array."
            );
        }

        const shuffled = [...items];

        for (
            let i = shuffled.length - 1;
            i > 0;
            i--
        ) {
            const j = this.randomInt(0, i);

            [shuffled[i], shuffled[j]] = [
                shuffled[j],
                shuffled[i]
            ];
        }

        return shuffled;
    }

    pick(items) {
        if (!Array.isArray(items)) {
            throw new TypeError(
                "Input must be an array."
            );
        }

        if (items.length === 0) {
            return undefined;
        }

        const index = this.randomInt(
            0,
            items.length - 1
        );

        return items[index];
    }

    sample(items, count) {
        if (!Array.isArray(items)) {
            throw new TypeError(
                "Input must be an array."
            );
        }

        if (
            !Number.isSafeInteger(count) ||
            count < 0 ||
            count > items.length
        ) {
            throw new RangeError(
                "Invalid sample size."
            );
        }

        if (count === 0) {
            return [];
        }

        return this.shuffle(items).slice(0, count);
    }
}