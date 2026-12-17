/**
 * ALEDEV / Game Logic Examples
 *
 * Module 02: Score System
 *
 * Configurable scoring, penalties,
 * streak bonuses and session statistics.
 */

export class ScoreSystem {
    #score = 0;
    #highScore = 0;
    #streak = 0;
    #bestStreak = 0;
    #correct = 0;
    #incorrect = 0;
    #config;

    constructor({
        basePoints = 10,
        penalty = 5,
        streakThreshold = 3,
        streakBonus = 5
    } = {}) {
        const values = [
            basePoints,
            penalty,
            streakThreshold,
            streakBonus
        ];

        if (
            !values.every(
                (value) => Number.isSafeInteger(value)
                    && value >= 0
            ) ||
            streakThreshold < 1
        ) {
            throw new RangeError(
                "Invalid scoring configuration."
            );
        }

        this.#config = Object.freeze({
            basePoints,
            penalty,
            streakThreshold,
            streakBonus
        });
    }

    recordCorrect() {
        const nextStreak = this.#streak + 1;

        const bonus = nextStreak >=
            this.#config.streakThreshold
            ? this.#config.streakBonus
            : 0;

        const points = this.#config.basePoints + bonus;
        const nextScore = this.#score + points;

        if (
            !Number.isSafeInteger(points) ||
            !Number.isSafeInteger(nextScore)
        ) {
            throw new RangeError(
                "Score exceeds the safe integer range."
            );
        }

        this.#correct++;
        this.#streak = nextStreak;
        this.#score = nextScore;

        this.#bestStreak = Math.max(
            this.#bestStreak,
            this.#streak
        );

        this.#highScore = Math.max(
            this.#highScore,
            this.#score
        );

        return points;
    }

    recordIncorrect() {
        this.#incorrect++;
        this.#streak = 0;

        const deducted = Math.min(
            this.#score,
            this.#config.penalty
        );

        this.#score -= deducted;

        return deducted;
    }

    getScore() {
        return this.#score;
    }

    getHighScore() {
        return this.#highScore;
    }

    getStreak() {
        return this.#streak;
    }

    getBestStreak() {
        return this.#bestStreak;
    }

    getAccuracy() {
        const total = this.#correct + this.#incorrect;

        if (total === 0) {
            return 0;
        }

        return (this.#correct / total) * 100;
    }

    getStatistics() {
        return {
            score: this.#score,
            highScore: this.#highScore,
            streak: this.#streak,
            bestStreak: this.#bestStreak,
            correct: this.#correct,
            incorrect: this.#incorrect,
            totalActions: this.#correct + this.#incorrect,
            accuracy: this.getAccuracy()
        };
    }

    getConfiguration() {
        return { ...this.#config };
    }

    reset() {
        this.#score = 0;
        this.#highScore = 0;
        this.#streak = 0;
        this.#bestStreak = 0;
        this.#correct = 0;
        this.#incorrect = 0;
    }
}