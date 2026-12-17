/**
 * ALEDEV / Game Logic Examples
 *
 * Module 04: Difficulty Manager
 *
 * Configurable score-based difficulty levels
 * with progression tracking.
 */

export const DEFAULT_LEVELS = Object.freeze([
    Object.freeze({
        name: "Beginner",
        minScore: 0,
        timeLimit: 60,
        complexity: 1
    }),
    Object.freeze({
        name: "Easy",
        minScore: 100,
        timeLimit: 50,
        complexity: 2
    }),
    Object.freeze({
        name: "Normal",
        minScore: 250,
        timeLimit: 40,
        complexity: 3
    }),
    Object.freeze({
        name: "Hard",
        minScore: 500,
        timeLimit: 30,
        complexity: 4
    }),
    Object.freeze({
        name: "Expert",
        minScore: 1000,
        timeLimit: 20,
        complexity: 5
    })
]);

export class DifficultyManager {
    #levels;
    #score = 0;
    #currentIndex = 0;

    constructor(levels = DEFAULT_LEVELS) {
        if (
            !Array.isArray(levels) ||
            levels.length === 0
        ) {
            throw new TypeError(
                "At least one difficulty level is required."
            );
        }

        const names = new Set();

        for (let i = 0; i < levels.length; i++) {
            const level = levels[i];

            if (
                !level ||
                typeof level.name !== "string" ||
                level.name.trim() === "" ||
                !Number.isSafeInteger(level.minScore) ||
                level.minScore < 0 ||
                !Number.isSafeInteger(level.timeLimit) ||
                level.timeLimit <= 0 ||
                !Number.isSafeInteger(level.complexity) ||
                level.complexity <= 0 ||
                names.has(level.name)
            ) {
                throw new RangeError(
                    "Invalid difficulty level."
                );
            }

            if (
                i > 0 &&
                level.minScore <= levels[i - 1].minScore
            ) {
                throw new RangeError(
                    "Score thresholds must increase."
                );
            }

            names.add(level.name);
        }

        if (levels[0].minScore !== 0) {
            throw new RangeError(
                "The first level must start at zero."
            );
        }

        this.#levels = levels.map((level) =>
            Object.freeze({
                name: level.name,
                minScore: level.minScore,
                timeLimit: level.timeLimit,
                complexity: level.complexity
            })
        );
    }

    updateScore(score) {
        if (
            !Number.isSafeInteger(score) ||
            score < 0
        ) {
            throw new RangeError(
                "Score must be a non-negative integer."
            );
        }

        const previousIndex = this.#currentIndex;

        this.#score = score;
        this.#currentIndex = 0;

        for (let i = 0; i < this.#levels.length; i++) {
            if (score >= this.#levels[i].minScore) {
                this.#currentIndex = i;
            } else {
                break;
            }
        }

        return {
            changed: previousIndex !== this.#currentIndex,
            direction: Math.sign(
                this.#currentIndex - previousIndex
            ),
            level: this.getCurrentLevel()
        };
    }

    getCurrentLevel() {
        return {
            ...this.#levels[this.#currentIndex]
        };
    }

    getLevelNumber() {
        return this.#currentIndex + 1;
    }

    getScore() {
        return this.#score;
    }

    getNextLevel() {
        const next = this.#levels[
            this.#currentIndex + 1
        ];

        return next ? { ...next } : null;
    }

    getProgress() {
        const current = this.getCurrentLevel();
        const next = this.getNextLevel();

        if (!next) {
            return 100;
        }

        return (
            (this.#score - current.minScore) /
            (next.minScore - current.minScore)
        ) * 100;
    }

    getPointsToNextLevel() {
        const next = this.getNextLevel();

        return next
            ? next.minScore - this.#score
            : 0;
    }

    isMaxLevel() {
        return (
            this.#currentIndex ===
            this.#levels.length - 1
        );
    }

    getLevels() {
        return this.#levels.map(
            (level) => ({ ...level })
        );
    }

    reset() {
        this.#score = 0;
        this.#currentIndex = 0;
    }
}