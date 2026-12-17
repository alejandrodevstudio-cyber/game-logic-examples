import { ScoreSystem } from "./score-system.js";
import { CountdownTimer } from "./countdown-timer.js";
import { DifficultyManager } from "./difficulty-manager.js";
import { RandomisationEngine } from "./randomisation.js";
import { TurnManager } from "./turn-manager.js";
import { AchievementSystem } from "./achievements.js";
import { GameStateManager } from "./game-state.js";

export const CHALLENGES = Object.freeze({
    quick: Object.freeze({ name: "Quick Challenge", duration: 60000, targetActions: 20 }),
    extended: Object.freeze({ name: "Extended Challenge", duration: 180000, targetActions: 75 }),
    endurance: Object.freeze({ name: "Endurance", duration: 300000, targetActions: 100 })
});

export class SessionController {
    #config;
    #state;
    #timer;
    #turns;
    #random;
    #difficulty;
    #scores;
    #achievements;
    #challenge;
    #status = "idle";
    #contributions = [];
    #roundActions = new Map();

    constructor({
        mode = "single",
        players = ["Player"],
        challenge = "quick",
        clock = () => performance.now(),
        random = Math.random
    } = {}) {
        if (!["single", "competitive", "cooperative"].includes(mode)) {
            throw new RangeError("Invalid play mode.");
        }
        if (!CHALLENGES[challenge]) {
            throw new RangeError("Invalid challenge.");
        }
        if (!Array.isArray(players) || players.length === 0) {
            throw new TypeError("Players must be a non-empty array.");
        }
        if (mode === "single" && players.length !== 1) {
            throw new RangeError("Single-player mode requires one player.");
        }
        if (mode !== "single" && players.length !== 2) {
            throw new RangeError("Multiplayer modes require two players.");
        }

        const names = players.map((name) => typeof name === "string" ? name.trim() : "");
        if (names.some((name) => name === "")) {
            throw new RangeError("Player names cannot be empty.");
        }
        if (new Set(names).size !== names.length) {
            throw new RangeError("Player names must be unique.");
        }

        this.#config = Object.freeze({ mode, players: names, challenge, ...CHALLENGES[challenge] });
        this.#state = new GameStateManager();
        this.#turns = new TurnManager(names);
        this.#random = new RandomisationEngine(random);
        this.#difficulty = new DifficultyManager();
        this.#challenge = null;

        if (mode === "competitive") {
            this.#scores = new Map(names.map((name) => [name, new ScoreSystem()]));
            this.#achievements = new Map(names.map((name) => [name, new AchievementSystem()]));
        } else {
            const sharedScore = new ScoreSystem();
            const sharedAchievements = new AchievementSystem();
            this.#scores = new Map(names.map((name) => [name, sharedScore]));
            this.#achievements = new Map(names.map((name) => [name, sharedAchievements]));
        }

        this.#timer = new CountdownTimer(CHALLENGES[challenge].duration, {
            clock,
            onExpire: () => {
                this.#status = "expired";
                this.#state.end();
            }
        });
    }

    #activeScore() {
        return this.#config.mode === "competitive"
            ? this.#scores.get(this.#turns.getCurrentPlayer())
            : this.#scores.get(this.#config.players[0]);
    }

    #activeAchievements() {
        return this.#config.mode === "competitive"
            ? this.#achievements.get(this.#turns.getCurrentPlayer())
            : this.#achievements.get(this.#config.players[0]);
    }

    #generateChallenge() {
        const level = this.#difficulty.getCurrentLevel();
        const maximum = level.complexity * 10;
        const first = this.#random.randomInt(1, maximum);
        const second = this.#random.randomInt(1, maximum);
        this.#challenge = { first, second, operator: "+" };
    }

    start() {
        if (this.#status !== "idle" || !this.#state.canTransition("start")) return false;
        this.#generateChallenge();
        this.#timer.start();
        this.#state.start();
        this.#status = "running";
        return true;
    }

    pause() {
        if (this.#status !== "running" || !this.#timer.pause()) return false;
        this.#state.pause();
        this.#status = "paused";
        return true;
    }

    resume() {
        if (this.#status !== "paused" || !this.#timer.resume()) return false;
        this.#state.resume();
        this.#status = "running";
        return true;
    }

    reset() {
        this.#state.reset();
        this.#timer.reset();
        this.#difficulty.reset();
        this.#turns.reset();
        this.#challenge = null;
        this.#status = "idle";
        this.#contributions = [];
        this.#roundActions.clear();
        for (const score of new Set(this.#scores.values())) score.reset();
        for (const achievement of new Set(this.#achievements.values())) achievement.reset();
    }

    tick() {
        this.#timer.tick();
        if (this.#timer.getState() === "expired" && this.#status !== "expired") {
            this.#status = "expired";
            this.#state.end();
        }
        return this.getSnapshot();
    }

    submitAnswer(player, answer) {
        this.tick();
        if (this.#status !== "running" || this.#challenge === null ||
            !Number.isSafeInteger(answer) || !this.#turns.isCurrentPlayer(player)) {
            return { accepted: false, reason: "Invalid answer or turn." };
        }

        const expectedAnswer = this.#challenge.first + this.#challenge.second;
        const correct = answer === expectedAnswer;
        const score = this.#activeScore();
        const scoreChange = correct ? score.recordCorrect() : -score.recordIncorrect();
        const stats = score.getStatistics();
        const difficultyChange = this.#difficulty.updateScore(
            this.#config.mode === "cooperative" ? stats.score : this.#totalScore()
        );
        const achievements = this.#activeAchievements().evaluate(stats);
        const currentPlayer = this.#turns.getCurrentPlayer();
        const beforeRound = this.#turns.getRound();
        this.#contributions.push({ player: currentPlayer, correct, scoreChange });
        const roundKey = beforeRound;
        const round = this.#roundActions.get(roundKey) ?? { actions: 0, players: new Set(), scores: new Map() };
        round.actions++;
        round.players.add(currentPlayer);
        round.scores.set(currentPlayer, (round.scores.get(currentPlayer) ?? 0) + (scoreChange || 0));
        this.#roundActions.set(roundKey, round);
        const turn = this.#turns.nextTurn();

        if (turn.round !== beforeRound) this.#generateChallenge();
        else if (this.#config.mode !== "competitive" || this.#config.players.length === 1) this.#generateChallenge();

        const totalActions = this.#totalActions();
        if (totalActions >= this.#config.targetActions) {
            this.#status = "completed";
            this.#state.complete();
            this.#challenge = null;
            this.#timer.reset();
        }

        return { accepted: true, correct, expectedAnswer, scoreChange: scoreChange || 0, difficultyChange,
            newAchievements: achievements, snapshot: this.getSnapshot() };
    }

    #totalActions() {
        if (this.#config.mode === "cooperative") return this.#scores.get(this.#config.players[0]).getStatistics().totalActions;
        return [...this.#scores.values()].reduce((total, score) => total + score.getStatistics().totalActions, 0);
    }

    #totalScore() {
        return [...this.#scores.values()].reduce((total, score) => total + score.getStatistics().score, 0);
    }

    #completedCompetitiveRounds() {
        const completed = [];
        for (const [round, data] of this.#roundActions) {
            if (data.players.size === 2) completed.push(data.scores);
        }
        return completed;
    }

    getSnapshot() {
        const remainingTime = this.#timer.getRemainingTime();
        const timerState = this.#timer.getState();
        const state = this.#status === "expired" ? "game_over" : this.#status;
        const players = this.#config.players.map((name) => {
            const individualContributions = this.#contributions.filter((item) => item.player === name);
            const individualCorrect = individualContributions.filter((item) => item.correct).length;
            const individualIncorrect = individualContributions.filter((item) => !item.correct).length;
            const individualTurns = individualContributions.length;
            return {
                name,
                statistics: this.#scores.get(name).getStatistics(),
                individualStatistics: {
                    correct: individualCorrect,
                    incorrect: individualIncorrect,
                    turns: individualTurns,
                    accuracy: individualTurns === 0 ? 0 : (individualCorrect / individualTurns) * 100
                },
                achievements: this.#achievements.get(name).getAchievements()
            };
        });
        const teamStatistics = this.#config.mode === "cooperative"
            ? this.#scores.get(this.#config.players[0]).getStatistics()
            : null;
        const teamAchievements = this.#config.mode === "cooperative"
            ? this.#achievements.get(this.#config.players[0]).getAchievements()
            : [];
        const difficulty = {
            level: this.#difficulty.getCurrentLevel(),
            number: this.#difficulty.getLevelNumber(),
            progress: this.#difficulty.getProgress(),
            nextLevel: this.#difficulty.getNextLevel()
        };
        const currentRound = this.#roundActions.get(this.#turns.getRound());
        const incompleteRound = this.#config.mode === "competitive" &&
            state === "game_over" && (!currentRound || currentRound.players.size < 2);
        let winner = null;
        if (this.#config.mode === "competitive" && (state === "completed" || state === "game_over")) {
            const [first, second] = this.#config.players;
            const firstTotal = this.#scores.get(first).getStatistics().score;
            const secondTotal = this.#scores.get(second).getStatistics().score;
            winner = firstTotal === secondTotal ? "draw" : (firstTotal > secondTotal ? first : second);
        }

        return {
            state,
            mode: this.#config.mode,
            challenge: this.#challenge ? { ...this.#challenge } : null,
            config: { ...this.#config },
            players,
            currentPlayer: this.#turns.getCurrentPlayer(),
            nextPlayer: this.#turns.getNextPlayer(),
            round: this.#turns.getRound(),
            completedTurns: this.#turns.getCompletedTurns(),
            difficulty,
            timer: {
                duration: this.#timer.getDuration(),
                remainingTime: state === "completed" ? 0 : remainingTime,
                state: timerState
            },
            targetActions: this.#config.targetActions,
            totalActions: this.#totalActions(),
            teamStatistics,
            teamAchievements,
            contributions: this.#contributions.map((item) => ({ ...item })),
            incompleteRound,
            winner
        };
    }
}
