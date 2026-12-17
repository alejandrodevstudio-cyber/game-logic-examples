/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Game State Manager
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
    GameStateManager,
    GameStates
} from "../src/game-state.js";

describe("Game State Manager", () => {
    test("Initialises in the idle state", () => {
        const game = new GameStateManager();

        assert.equal(
            game.getState(),
            GameStates.IDLE
        );
    });

    test("Starts a game", () => {
        const game = new GameStateManager();

        assert.equal(game.start(), true);
        assert.equal(game.isRunning(), true);
    });

    test("Pauses a running game", () => {
        const game = new GameStateManager();

        game.start();

        assert.equal(game.pause(), true);
        assert.equal(game.isPaused(), true);
    });

    test("Resumes a paused game", () => {
        const game = new GameStateManager();

        game.start();
        game.pause();

        assert.equal(game.resume(), true);
        assert.equal(game.isRunning(), true);
    });

    test("Completes a running game", () => {
        const game = new GameStateManager();

        game.start();

        assert.equal(game.complete(), true);
        assert.equal(game.getState(), GameStates.COMPLETED);
        assert.equal(game.isFinished(), true);
    });

    test("Ends an active game", () => {
        const game = new GameStateManager();

        game.start();

        assert.equal(game.end(), true);
        assert.equal(game.getState(), GameStates.GAME_OVER);
        assert.equal(game.isFinished(), true);
    });

    test("Rejects pausing an idle game", () => {
        const game = new GameStateManager();

        assert.equal(game.pause(), false);
        assert.equal(game.getState(), GameStates.IDLE);
    });

    test("Rejects starting an already running game", () => {
        const game = new GameStateManager();

        game.start();

        assert.equal(game.start(), false);
        assert.equal(game.isRunning(), true);
    });

    test("Rejects invalid transitions from finished states", () => {
        const game = new GameStateManager();

        game.start();
        game.complete();

        assert.equal(game.resume(), false);
        assert.equal(game.pause(), false);
        assert.equal(game.start(), false);
    });

    test("Resets a finished game", () => {
        const game = new GameStateManager();

        game.start();
        game.end();

        assert.equal(game.reset(), true);
        assert.equal(game.getState(), GameStates.IDLE);
    });

    test("Rejects unknown actions", () => {
        const game = new GameStateManager();

        assert.equal(game.transition("unknown"), false);
        assert.equal(game.transition("constructor"), false);
        assert.equal(game.getState(), GameStates.IDLE);
    });

    test("Records and protects transition history", () => {
        const game = new GameStateManager();

        game.start();
        game.pause();
        game.resume();

        const history = game.getHistory();

        assert.deepEqual(history, [
            {
                action: "start",
                from: "idle",
                to: "running"
            },
            {
                action: "pause",
                from: "running",
                to: "paused"
            },
            {
                action: "resume",
                from: "paused",
                to: "running"
            }
        ]);

        history[0].to = "modified";
        history.push({ action: "invalid" });

        assert.equal(game.getHistory().length, 3);
        assert.equal(game.getHistory()[0].to, "running");
    });
});