/**
 * ALEDEV / Game Logic Examples
 *
 * Module 06: Turn Manager
 *
 * Circular player rotation, round tracking
 * and turn history management.
 */

export class TurnManager {
    #players;
    #currentIndex = 0;
    #round = 1;
    #completedTurns = 0;
    #history = [];

    constructor(players) {
        if (!Array.isArray(players)) {
            throw new TypeError(
                "Players must be an array."
            );
        }

        if (players.length === 0) {
            throw new RangeError(
                "At least one player is required."
            );
        }

        const copy = [...players];

        if (
            !copy.every(
                (player) =>
                    typeof player === "string" &&
                    player.trim() !== ""
            )
        ) {
            throw new TypeError(
                "Player identifiers must be non-empty strings."
            );
        }

        if (new Set(copy).size !== copy.length) {
            throw new RangeError(
                "Player identifiers must be unique."
            );
        }

        this.#players = copy;
    }

    getCurrentPlayer() {
        return this.#players[this.#currentIndex];
    }

    getNextPlayer() {
        const nextIndex = (
            this.#currentIndex + 1
        ) % this.#players.length;

        return this.#players[nextIndex];
    }

    nextTurn() {
        const previousPlayer = this.getCurrentPlayer();

        this.#history.push({
            player: previousPlayer,
            round: this.#round,
            turn: this.#completedTurns + 1
        });

        this.#completedTurns++;

        this.#currentIndex = (
            this.#currentIndex + 1
        ) % this.#players.length;

        if (this.#currentIndex === 0) {
            this.#round++;
        }

        return {
            previousPlayer,
            currentPlayer: this.getCurrentPlayer(),
            round: this.#round,
            completedTurns: this.#completedTurns
        };
    }

    isCurrentPlayer(player) {
        return player === this.getCurrentPlayer();
    }

    getRound() {
        return this.#round;
    }

    getCompletedTurns() {
        return this.#completedTurns;
    }

    getPlayerCount() {
        return this.#players.length;
    }

    getPlayers() {
        return [...this.#players];
    }

    getHistory() {
        return this.#history.map(
            (entry) => ({ ...entry })
        );
    }

    reset() {
        this.#currentIndex = 0;
        this.#round = 1;
        this.#completedTurns = 0;
        this.#history = [];
    }
}
