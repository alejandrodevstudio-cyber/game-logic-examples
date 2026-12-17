/**
 * ALEDEV / Game Logic Examples
 *
 * Central Game Engine
 *
 * Coordinates eight independent game systems
 * through a unified public interface.
 *
 * Educational demonstration: Number Challenge.
 */

import { GameStateManager } from "./game-state.js";
import { ScoreSystem } from "./score-system.js";
import { CountdownTimer } from "./countdown-timer.js";
import { DifficultyManager } from "./difficulty-manager.js";
import { RandomisationEngine } from "./randomisation.js";
import { TurnManager } from "./turn-manager.js";
import { AchievementSystem } from "./achievements.js";
import { RuleValidator } from "./rule-validator.js";

export class GameEngine {
    #state;
    #score;
    #timer;
    #difficulty;
    #random;
    #turns;
    #achievements;
    #validator;
    #challenge = null;
    #targetActions;

    constructor({
        players = ["Player A", "Player B"],
        duration = 60000,
        targetActions = 20,
        clock = () => performance.now(),
        random = Math.random
    } = {}) {
        if (
            !Number.isSafeInteger(targetActions) ||
            targetActions <= 0
        ) {
            throw new RangeError(
                "Target actions must be a positive integer."
            );
        }

        this.#targetActions = targetActions;

        this.#state = new GameStateManager();
        this.#score = new ScoreSystem();
        this.#difficulty = new DifficultyManager();
        this.#random = new RandomisationEngine(random);
        this.#turns = new TurnManager(players);
        this.#achievements = new AchievementSystem();
        this.#validator = new RuleValidator();

        this.#timer = new CountdownTimer(duration, {
            clock,
            onExpire: () => {
                this.#state.end();
            }
        });
    }

    #generateChallenge() {
        const level = this.#difficulty.getCurrentLevel();
        const maximum = level.complexity * 10;

        const first = this.#random.randomInt(1, maximum);
        const second = this.#random.randomInt(1, maximum);

        this.#challenge = {
            first,
            second,
            operator: "+"
        };
    }

    start() {
        if (!this.#state.canTransition("start")) {
            return false;
        }

        this.#generateChallenge();
        this.#timer.start();
        this.#state.start();

        return true;
    }

    pause() {
        this.#timer.tick();

        if (!this.#state.isRunning()) {
            return false;
        }

        if (!this.#timer.pause()) {
            return false;
        }

        return this.#state.pause();
    }

    resume() {
        if (!this.#state.isPaused()) {
            return false;
        }

        if (!this.#timer.resume()) {
            return false;
        }

        return this.#state.resume();
    }

    submitAnswer(player, answer) {
        const remainingTime =
            this.#timer.getRemainingTime();

        const validation = this.#validator.validate({
            state: this.#state.getState(),
            player,
            currentPlayer: this.#turns.getCurrentPlayer(),
            remainingTime,
            actionValid:
                this.#challenge !== null &&
                Number.isSafeInteger(answer)
        });

        if (!validation.valid) {
            return {
                accepted: false,
                failures: validation.failures
            };
        }

        const expectedAnswer =
            this.#challenge.first +
            this.#challenge.second;

        const correct = answer === expectedAnswer;

        const scoreChange = correct
            ? this.#score.recordCorrect()
            : -this.#score.recordIncorrect();

        const statistics = this.#score.getStatistics();

        const difficultyChange =
            this.#difficulty.updateScore(
                statistics.score
            );

        const newAchievements =
            this.#achievements.evaluate(statistics);

        this.#turns.nextTurn();

        if (
            statistics.totalActions >=
            this.#targetActions
        ) {
            this.#state.complete();
            this.#timer.reset();
            this.#challenge = null;
        } else {
            this.#generateChallenge();
        }

        return {
            accepted: true,
            correct,
            expectedAnswer,
            scoreChange: scoreChange || 0,
            difficultyChange,
            newAchievements,
            snapshot: this.getSnapshot()
        };
    }

    tick() {
        this.#timer.tick();

        return this.getSnapshot();
    }

    getSnapshot() {
        const remainingTime =
            this.#timer.getRemainingTime();

        const state = this.#state.getState();

        return {
            state,

            challenge:
                this.#challenge !== null &&
                state !== "game_over"
                    ? { ...this.#challenge }
                    : null,

            statistics: this.#score.getStatistics(),

            difficulty: {
                level: this.#difficulty.getCurrentLevel(),
                number: this.#difficulty.getLevelNumber(),
                progress: this.#difficulty.getProgress(),
                nextLevel: this.#difficulty.getNextLevel()
            },

            timer: {
                duration: this.#timer.getDuration(),
                remainingTime:
                    state === "completed"
                        ? 0
                        : remainingTime,
                state: this.#timer.getState()
            },

            turns: {
                currentPlayer: this.#turns.getCurrentPlayer(),
                nextPlayer: this.#turns.getNextPlayer(),
                round: this.#turns.getRound(),
                completedTurns:
                    this.#turns.getCompletedTurns(),
                players: this.#turns.getPlayers()
            },

            achievements:
                this.#achievements.getAchievements(),

            achievementProgress:
                this.#achievements.getProgress(),

            targetActions: this.#targetActions
        };
    }

    reset() {
        this.#state.reset();
        this.#score.reset();
        this.#timer.reset();
        this.#difficulty.reset();
        this.#turns.reset();
        this.#achievements.reset();

        this.#challenge = null;

        return this.getSnapshot();
    }
}