/**
 * ALEDEV / Game Logic Examples
 *
 * Module 07: Achievement System
 *
 * Configurable achievement conditions,
 * permanent session unlocks and progress tracking.
 */

export const DEFAULT_ACHIEVEMENTS = Object.freeze([
    Object.freeze({
        id: "first-steps",
        name: "First Steps",
        description: "Complete your first action.",
        condition: (stats) => stats.totalActions >= 1
    }),
    Object.freeze({
        id: "century",
        name: "Century",
        description: "Reach 100 points.",
        condition: (stats) => stats.score >= 100
    }),
    Object.freeze({
        id: "on-fire",
        name: "On Fire",
        description: "Reach a streak of five.",
        condition: (stats) => stats.bestStreak >= 5
    }),
    Object.freeze({
        id: "precision",
        name: "Precision",
        description: "Reach 90% accuracy after 10 actions.",
        condition: (stats) =>
            stats.totalActions >= 10 &&
            stats.accuracy >= 90
    }),
    Object.freeze({
        id: "high-performer",
        name: "High Performer",
        description: "Reach 500 points.",
        condition: (stats) => stats.score >= 500
    }),
    Object.freeze({
        id: "veteran",
        name: "Veteran",
        description: "Complete 50 actions.",
        condition: (stats) => stats.totalActions >= 50
    })
]);

export class AchievementSystem {
    #achievements;
    #unlocked = new Set();

    constructor(achievements = DEFAULT_ACHIEVEMENTS) {
        if (
            !Array.isArray(achievements) ||
            achievements.length === 0
        ) {
            throw new TypeError(
                "At least one achievement is required."
            );
        }

        const ids = new Set();

        this.#achievements = Array.from(
            achievements,
            (achievement) => {
                if (
                    !achievement ||
                    typeof achievement.id !== "string" ||
                    achievement.id.trim() === "" ||
                    typeof achievement.name !== "string" ||
                    achievement.name.trim() === "" ||
                    typeof achievement.description !== "string" ||
                    typeof achievement.condition !== "function"
                ) {
                    throw new TypeError(
                        "Invalid achievement definition."
                    );
                }

                if (ids.has(achievement.id)) {
                    throw new RangeError(
                        "Achievement identifiers must be unique."
                    );
                }

                ids.add(achievement.id);

                return Object.freeze({
                    id: achievement.id,
                    name: achievement.name,
                    description: achievement.description,
                    condition: achievement.condition
                });
            }
        );
    }

    #toPublic(achievement) {
        return {
            id: achievement.id,
            name: achievement.name,
            description: achievement.description,
            unlocked: this.#unlocked.has(achievement.id)
        };
    }

    evaluate(stats) {
        if (
            stats === null ||
            typeof stats !== "object" ||
            Array.isArray(stats)
        ) {
            throw new TypeError(
                "Statistics must be an object."
            );
        }

        const snapshot = Object.freeze({ ...stats });
        const matches = [];

        for (const achievement of this.#achievements) {
            if (this.#unlocked.has(achievement.id)) {
                continue;
            }

            const result = achievement.condition(snapshot);

            if (typeof result !== "boolean") {
                throw new TypeError(
                    "Achievement conditions must return booleans."
                );
            }

            if (result) {
                matches.push(achievement);
            }
        }

        for (const achievement of matches) {
            this.#unlocked.add(achievement.id);
        }

        return matches.map(
            (achievement) => this.#toPublic(achievement)
        );
    }

    isUnlocked(id) {
        return this.#unlocked.has(id);
    }

    getAchievements() {
        return this.#achievements.map(
            (achievement) => this.#toPublic(achievement)
        );
    }

    getUnlockedAchievements() {
        return this.getAchievements().filter(
            (achievement) => achievement.unlocked
        );
    }

    getLockedAchievements() {
        return this.getAchievements().filter(
            (achievement) => !achievement.unlocked
        );
    }

    getUnlockedCount() {
        return this.#unlocked.size;
    }

    getTotalCount() {
        return this.#achievements.length;
    }

    getProgress() {
        return (
            this.getUnlockedCount() /
            this.getTotalCount()
        ) * 100;
    }

    reset() {
        this.#unlocked.clear();
    }
}