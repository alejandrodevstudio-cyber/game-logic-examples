/**
 * ALEDEV / Game Logic Examples
 *
 * Module 08: Rule Validation
 *
 * Configurable rule engine for validating
 * actions against independent conditions.
 */

export const DEFAULT_RULES = Object.freeze([
    Object.freeze({
        id: "game-running",
        message: "The game must be running.",
        condition: (context) =>
            context.state === "running"
    }),
    Object.freeze({
        id: "correct-player",
        message: "It is not this player's turn.",
        condition: (context) =>
            typeof context.player === "string" &&
            context.player.trim() !== "" &&
            context.player === context.currentPlayer
    }),
    Object.freeze({
        id: "time-remaining",
        message: "No time remaining.",
        condition: (context) =>
            Number.isFinite(context.remainingTime) &&
            context.remainingTime > 0
    }),
    Object.freeze({
        id: "valid-action",
        message: "The selected action is invalid.",
        condition: (context) =>
            context.actionValid === true
    })
]);

export class RuleValidator {
    #rules;

    constructor(rules = DEFAULT_RULES) {
        if (
            !Array.isArray(rules) ||
            rules.length === 0
        ) {
            throw new TypeError(
                "At least one validation rule is required."
            );
        }

        const ids = new Set();

        this.#rules = Array.from(rules, (rule) => {
            if (
                !rule ||
                typeof rule.id !== "string" ||
                rule.id.trim() === "" ||
                typeof rule.message !== "string" ||
                rule.message.trim() === "" ||
                typeof rule.condition !== "function"
            ) {
                throw new TypeError(
                    "Invalid rule definition."
                );
            }

            if (ids.has(rule.id)) {
                throw new RangeError(
                    "Rule identifiers must be unique."
                );
            }

            ids.add(rule.id);

            return Object.freeze({
                id: rule.id,
                message: rule.message,
                condition: rule.condition
            });
        });
    }

    validate(context) {
        if (
            context === null ||
            typeof context !== "object" ||
            Array.isArray(context)
        ) {
            throw new TypeError(
                "Validation context must be an object."
            );
        }

        const snapshot = Object.freeze({ ...context });
        const passed = [];
        const failures = [];

        for (const rule of this.#rules) {
            const result = rule.condition(snapshot);

            if (typeof result !== "boolean") {
                throw new TypeError(
                    "Rule conditions must return booleans."
                );
            }

            if (result) {
                passed.push(rule.id);
            } else {
                failures.push({
                    id: rule.id,
                    message: rule.message
                });
            }
        }

        return {
            valid: failures.length === 0,
            passed,
            failures,
            totalRules: this.#rules.length
        };
    }

    isValid(context) {
        return this.validate(context).valid;
    }

    getRules() {
        return this.#rules.map((rule) => ({
            id: rule.id,
            message: rule.message
        }));
    }

    getRuleCount() {
        return this.#rules.length;
    }
}