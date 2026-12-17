/**
 * ALEDEV / Game Logic Examples
 *
 * Module 01: Game State Manager
 * Pattern: Finite State Machine (FSM)
 */

export const GameStates = Object.freeze({
    IDLE: "idle",
    RUNNING: "running",
    PAUSED: "paused",
    COMPLETED: "completed",
    GAME_OVER: "game_over"
});

const transitions = {
    idle: {
        start: GameStates.RUNNING
    },
    running: {
        pause: GameStates.PAUSED,
        complete: GameStates.COMPLETED,
        end: GameStates.GAME_OVER,
        reset: GameStates.IDLE
    },
    paused: {
        resume: GameStates.RUNNING,
        end: GameStates.GAME_OVER,
        reset: GameStates.IDLE
    },
    completed: {
        reset: GameStates.IDLE
    },
    game_over: {
        reset: GameStates.IDLE
    }
};

export class GameStateManager {
    #state = GameStates.IDLE;
    #history = [];

    getState() {
        return this.#state;
    }

    canTransition(action) {
        return Object.hasOwn(
            transitions[this.#state],
            action
        );
    }

    transition(action) {
        if (!this.canTransition(action)) {
            return false;
        }

        const previousState = this.#state;
        const nextState = transitions[this.#state][action];

        this.#state = nextState;

        this.#history.push({
            action,
            from: previousState,
            to: nextState
        });

        return true;
    }

    start() {
        return this.transition("start");
    }

    pause() {
        return this.transition("pause");
    }

    resume() {
        return this.transition("resume");
    }

    complete() {
        return this.transition("complete");
    }

    end() {
        return this.transition("end");
    }

    reset() {
        return this.transition("reset");
    }

    isRunning() {
        return this.#state === GameStates.RUNNING;
    }

    isPaused() {
        return this.#state === GameStates.PAUSED;
    }

    isFinished() {
        return (
            this.#state === GameStates.COMPLETED ||
            this.#state === GameStates.GAME_OVER
        );
    }

    getHistory() {
        return this.#history.map(
            (entry) => ({ ...entry })
        );
    }
}