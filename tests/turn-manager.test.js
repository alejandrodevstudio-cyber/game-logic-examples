/**
 * ALEDEV / Game Logic Examples
 *
 * Automated Tests: Turn Manager
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { TurnManager } from
    "../src/turn-manager.js";

describe("Turn Manager", () => {
    test("Initialises with the first player", () => {
        const manager = new TurnManager([
            "A", "B", "C"
        ]);

        assert.equal(
            manager.getCurrentPlayer(),
            "A"
        );

        assert.equal(manager.getRound(), 1);
        assert.equal(manager.getCompletedTurns(), 0);
        assert.equal(manager.getPlayerCount(), 3);
    });

    test("Advances to the next player", () => {
        const manager = new TurnManager([
            "A", "B", "C"
        ]);

        const result = manager.nextTurn();

        assert.equal(result.previousPlayer, "A");
        assert.equal(result.currentPlayer, "B");
        assert.equal(result.completedTurns, 1);
        assert.equal(result.round, 1);
    });

    test("Rotates players in the correct order", () => {
        const manager = new TurnManager([
            "A", "B", "C"
        ]);

        assert.equal(
            manager.nextTurn().currentPlayer,
            "B"
        );

        assert.equal(
            manager.nextTurn().currentPlayer,
            "C"
        );

        assert.equal(
            manager.nextTurn().currentPlayer,
            "A"
        );
    });

    test("Increases the round after a full rotation", () => {
        const manager = new TurnManager([
            "A", "B"
        ]);

        manager.nextTurn();

        assert.equal(manager.getRound(), 1);

        manager.nextTurn();

        assert.equal(manager.getRound(), 2);
    });

    test("Tracks turns across multiple rounds", () => {
        const manager = new TurnManager([
            "A", "B", "C"
        ]);

        for (let i = 0; i < 10; i++) {
            manager.nextTurn();
        }

        assert.equal(manager.getRound(), 4);
        assert.equal(manager.getCompletedTurns(), 10);
        assert.equal(manager.getCurrentPlayer(), "B");
    });

    test("Returns the next player without advancing", () => {
        const manager = new TurnManager([
            "A", "B"
        ]);

        assert.equal(manager.getNextPlayer(), "B");
        assert.equal(manager.getCurrentPlayer(), "A");
        assert.equal(manager.getCompletedTurns(), 0);

        manager.nextTurn();

        assert.equal(manager.getNextPlayer(), "A");
    });

    test("Validates the current player", () => {
        const manager = new TurnManager([
            "A", "B"
        ]);

        assert.equal(manager.isCurrentPlayer("A"), true);
        assert.equal(manager.isCurrentPlayer("B"), false);

        manager.nextTurn();

        assert.equal(manager.isCurrentPlayer("B"), true);
    });

    test("Supports single-player sessions", () => {
        const manager = new TurnManager(["A"]);

        manager.nextTurn();

        assert.equal(manager.getCurrentPlayer(), "A");
        assert.equal(manager.getRound(), 2);
        assert.equal(manager.getCompletedTurns(), 1);
    });

    test("Records the history of completed turns", () => {
        const manager = new TurnManager([
            "A", "B"
        ]);

        manager.nextTurn();
        manager.nextTurn();
        manager.nextTurn();

        assert.deepEqual(manager.getHistory(), [
            {
                player: "A",
                round: 1,
                turn: 1
            },
            {
                player: "B",
                round: 1,
                turn: 2
            },
            {
                player: "A",
                round: 2,
                turn: 3
            }
        ]);
    });

    test("Protects player data and turn history", () => {
        const players = ["A", "B"];
        const manager = new TurnManager(players);

        players.push("C");

        const copy = manager.getPlayers();
        copy[0] = "Modified";

        manager.nextTurn();

        const history = manager.getHistory();
        history[0].player = "Modified";

        assert.deepEqual(
            manager.getPlayers(),
            ["A", "B"]
        );

        assert.equal(
            manager.getHistory()[0].player,
            "A"
        );
    });

    test("Resets the session and supports reuse", () => {
        const manager = new TurnManager([
            "A", "B"
        ]);

        manager.nextTurn();
        manager.nextTurn();

        manager.reset();

        assert.equal(manager.getCurrentPlayer(), "A");
        assert.equal(manager.getRound(), 1);
        assert.equal(manager.getCompletedTurns(), 0);
        assert.deepEqual(manager.getHistory(), []);

        manager.nextTurn();

        assert.equal(manager.getCurrentPlayer(), "B");
    });

    test("Rejects invalid player configurations", () => {
        assert.throws(
            () => new TurnManager(null),
            TypeError
        );

        assert.throws(
            () => new TurnManager([]),
            RangeError
        );

        assert.throws(
            () => new TurnManager(["A", "A"]),
            RangeError
        );

        assert.throws(
            () => new TurnManager(["A", 123]),
            TypeError
        );

        assert.throws(
            () => new TurnManager(["A", ""]),
            TypeError
        );
    });
});