import { SessionController, CHALLENGES } from "../src/session-controller.js";
import { NavigationController } from "../src/navigation-controller.js";
import { competitivePresentation } from "../src/presentation-helpers.js";

import { escapeHtml } from "../src/html-escape.js";

const $ = (id) => document.getElementById(id);
const views = { setup: $("setup-view"), game: $("game-view"), results: $("results-view") };
let session = null;
let selectedMode = "single";
let previousStatus = null;
const navigation = new NavigationController();
let stateBeforeLeaveModal = null;
let modalTrigger = null;

function showView(name) {
    Object.entries(views).forEach(([key, element]) => { element.hidden = key !== name; });
    window.scrollTo({ top: 0, behavior: "auto" });
    views[name].querySelector("h1")?.focus({ preventScroll: true });
}

function formatTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function selectedValue(name) {
    return document.querySelector(`input[name="${name}"]:checked`)?.value;
}

function updateMode() {
    selectedMode = selectedValue("mode");
    $("player-two-field").hidden = selectedMode === "single";
    document.querySelectorAll(".mode-card").forEach((card) => {
        const input = card.querySelector("input");
        card.classList.toggle("selected", input.checked);
        card.removeAttribute("aria-current");
    });
}

document.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener("change", updateMode));
document.querySelectorAll('input[name="challenge"]').forEach((input) => input.addEventListener("change", () => {
    document.querySelectorAll(".challenge-card").forEach((card) => {
        const selected = card.querySelector("input").checked;
        card.classList.toggle("selected", selected);
        card.querySelector(".selection-check").textContent = selected ? "✓" : "";
    });
}));

$("main-menu-button").addEventListener("click", () => {
    if (!session) {
        showView("setup");
        return;
    }
    const snapshot = session.getSnapshot();
    const decision = navigation.requestLeave(snapshot.state);
    if (!decision.requiresConfirmation) {
        leaveToMenu();
        return;
    }
    stateBeforeLeaveModal = snapshot.state;
    modalTrigger = document.activeElement;
    if (snapshot.state === "running") session.pause();
    openLeaveModal();
});

function openLeaveModal() {
    $("leave-modal").hidden = false;
    document.body.classList.add("modal-open");
    document.querySelector(".app-shell").inert = true;
    $("continue-playing").focus();
}

function closeLeaveModal() {
    $("leave-modal").hidden = true;
    document.body.classList.remove("modal-open");
    document.querySelector(".app-shell").inert = false;
    if (modalTrigger && typeof modalTrigger.focus === "function") modalTrigger.focus();
}

$("continue-playing").addEventListener("click", () => {
    if (!navigation.cancelLeave()) return;
    closeLeaveModal();
    if (session && stateBeforeLeaveModal === "running") session.resume();
    stateBeforeLeaveModal = null;
    render();
});

$("leave-session").addEventListener("click", () => {
    if (!navigation.confirmLeave()) return;
    closeLeaveModal();
    leaveToMenu();
});

document.addEventListener("keydown", (event) => {
    if ($("leave-modal").hidden) return;
    if (event.key === "Escape") {
        event.preventDefault();
        $("continue-playing").click();
        return;
    }
    if (event.key === "Tab") {
        const controls = [$("continue-playing"), $("leave-session")];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});

function leaveToMenu() {
    if (session) session.reset();
    session = null;
    previousStatus = null;
    stateBeforeLeaveModal = null;
    $("answer").value = "";
    navigation.enterMenu();
    showView("setup");
}

$("start-challenge").addEventListener("click", () => {
    const names = [ $("player-one").value.trim(), $("player-two").value.trim() ];
    if (selectedMode !== "single") {
        if (!names[0] || !names[1]) {
            $("name-error").textContent = "Both player names are required.";
            return;
        }
        if (names[0].toLowerCase() === names[1].toLowerCase()) {
            $("name-error").textContent = "Player names must be unique.";
            return;
        }
    }
    $("name-error").textContent = "";
    session = new SessionController({
        mode: selectedMode,
        players: selectedMode === "single" ? [names[0] || "Player 1"] : names,
        challenge: selectedValue("challenge")
    });
    navigation.enterSession();
    showView("game");
    render();
});

$("start-live").addEventListener("click", () => {
    if (!session) return;
    const snapshot = session.getSnapshot();
    if (snapshot.state === "idle") {
        session.start();
        $("feedback").textContent = "Solve the challenge.";
        $("answer").focus();
    } else if (snapshot.state === "paused") {
        session.resume();
        $("feedback").textContent = "Session resumed.";
    }
    render();
    if (!$("answer").disabled) $("answer").focus();
});

$("pause-resume").addEventListener("click", () => {
    if (!session) return;
    const snapshot = session.getSnapshot();
    if (snapshot.state === "running") {
        session.pause();
        $("feedback").textContent = "Session paused.";
    } else if (snapshot.state === "paused") {
        session.resume();
        $("feedback").textContent = "Session resumed.";
    }
    render();
});

$("reset-session").addEventListener("click", () => {
    if (!session) return;
    session.reset();
    $("answer").value = "";
    $("feedback").textContent = "Session reset. Start when ready.";
    render();
});

document.getElementById("answer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!session) return;
    const snapshot = session.getSnapshot();
    const input = $("answer").value.trim();
    if (!input) return;
    const answer = Number(input);
    if (!Number.isSafeInteger(answer)) {
        $("feedback").textContent = "Enter a valid integer.";
        $("feedback").className = "feedback error";
        return;
    }
    const result = session.submitAnswer(snapshot.currentPlayer, answer);
    if (!result.accepted) {
        $("feedback").textContent = result.reason || "Answer not accepted.";
        $("feedback").className = "feedback error";
    } else {
        $("feedback").textContent = result.correct
            ? `Correct. ${result.scoreChange >= 0 ? "+" : ""}${result.scoreChange} points.`
            : `Incorrect. The answer was ${result.expectedAnswer}.`;
        $("feedback").className = `feedback ${result.correct ? "success" : "error"}`;
        if (result.newAchievements?.length) {
            $("feedback").textContent += ` Achievement unlocked: ${result.newAchievements.map((item) => item.name).join(", ")}.`;
        }
        $("answer").value = "";
    }
    render(result.snapshot);
});

function renderPlayers(snapshot) {
    $("active-player").textContent = snapshot.currentPlayer;
    $("next-player").hidden = snapshot.mode === "single";
    $("next-player").textContent = `Next: ${snapshot.nextPlayer}`;
    $("round-label").textContent = `Round ${snapshot.round}`;
    const activeIndex = snapshot.players.findIndex((player) => player.name === snapshot.currentPlayer);
    $("active-player").className = `active-player ${activeIndex === 1 ? "player-two" : "player-one"}`;
    const scoreboard = $("scoreboard");
    scoreboard.hidden = snapshot.mode === "single";
    if (snapshot.mode !== "single") {
        scoreboard.innerHTML = snapshot.players.map((player, index) =>
            `<article class="${player.name === snapshot.currentPlayer ? "active" : ""}"><span>${escapeHtml(player.name)}</span><strong>${player.statistics.score}</strong><small>${player.statistics.correct} correct · ${player.statistics.accuracy}% accuracy</small></article>`
        ).join("");
    }
}

function renderAchievements(snapshot) {
    const source = snapshot.mode === "competitive"
        ? snapshot.players.find((player) => player.name === snapshot.currentPlayer)?.achievements ?? []
        : snapshot.players[0].achievements;
    $("achievements").innerHTML = source.map((achievement) =>
        `<article class="${achievement.unlocked ? "unlocked" : ""}"><span aria-hidden="true">${achievement.unlocked ? "◆" : "◇"}</span><div><strong>${achievement.name}</strong><small>${achievement.description}</small></div></article>`
    ).join("");
    const unlocked = source.filter((achievement) => achievement.unlocked).length;
    $("achievement-count").textContent = `${unlocked} / ${source.length}`;
}

function renderTimer(snapshot) {
    const duration = snapshot.timer.duration;
    const remaining = snapshot.timer.remainingTime;
    $("timer").textContent = formatTime(remaining);
    const circumference = 326.726;
    const ratio = duration ? remaining / duration : 0;
    $("timer-progress").style.strokeDasharray = `${circumference}`;
    $("timer-progress").style.strokeDashoffset = `${circumference * (1 - ratio)}`;
    $("timer-progress").classList.toggle("warning", ratio <= 0.25 && snapshot.state === "running");
}

function render(snapshot) {
    if (!session) return;
    snapshot = snapshot || session.getSnapshot();
    const primary = snapshot.players.find((player) => player.name === snapshot.currentPlayer) || snapshot.players[0];
    const stats = snapshot.mode === "competitive" ? primary.statistics : snapshot.players[0].statistics;
    renderPlayers(snapshot);
    renderTimer(snapshot);
    renderAchievements(snapshot);
    $("challenge").textContent = snapshot.challenge ? `${snapshot.challenge.first} ${snapshot.challenge.operator} ${snapshot.challenge.second} = ?` : (snapshot.state === "paused" ? "Paused" : "Ready");
    $("score").textContent = snapshot.mode === "cooperative" ? stats.score : (snapshot.mode === "competitive" ? primary.statistics.score : stats.score);
    $("streak").textContent = stats.streak;
    $("best-streak").textContent = stats.bestStreak;
    $("correct").textContent = stats.correct;
    $("incorrect").textContent = stats.incorrect;
    $("accuracy").textContent = `${Math.round(stats.accuracy)}%`;
    $("difficulty").textContent = snapshot.difficulty.level.name;
    $("difficulty-progress").value = snapshot.difficulty.progress;
    $("action-counter").textContent = `${snapshot.totalActions} / ${snapshot.targetActions}`;
    $("session-progress").max = snapshot.targetActions;
    $("session-progress").value = snapshot.totalActions;
    const running = snapshot.state === "running";
    $("answer").disabled = !running;
    $("submit-answer").disabled = !running;
    $("start-live").disabled = snapshot.state !== "idle" && snapshot.state !== "paused";
    $("start-live").hidden = snapshot.state === "running";
    $("start-live").textContent = snapshot.state === "paused" ? "Resume" : "Start";
    $("pause-resume").disabled = snapshot.state !== "running" && snapshot.state !== "paused";
    $("pause-resume").textContent = snapshot.state === "paused" ? "Resume" : "Pause";

    if (snapshot.state !== previousStatus && (snapshot.state === "completed" || snapshot.state === "game_over")) {
        showResults(snapshot);
    }
    previousStatus = snapshot.state;
}

function showResults(snapshot) {
    const shared = snapshot.teamStatistics ?? snapshot.players[0].statistics;
    const competitive = snapshot.mode === "competitive" ? competitivePresentation(snapshot.players) : null;
    const winnerName = competitive?.winner;
    const draw = competitive?.status === "draw";
    $("results-content").querySelectorAll("[data-generated-results]").forEach((element) => element.remove());

    if (snapshot.mode === "competitive") {
        const margin = draw ? 0 : Math.abs(snapshot.players[0].statistics.score - snapshot.players[1].statistics.score);
        $("results-title").innerHTML = draw
            ? "It's a draw!"
            : `<svg class="result-trophy" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4c0 4-2 7-5 7s-5-3-5-7Z"/><path d="M7 6H3v2c0 3 2 5 5 5M17 6h4v2c0 3-2 5-5 5M12 15v5M8 20h8"/></svg>${escapeHtml(winnerName)} wins!`;
        $("results-status").textContent = (draw ? "Equal official final scores." : `Official victory margin: ${margin} points.`) + (snapshot.incompleteRound ? " Incomplete round: players had unequal numbers of turns; all accepted answers count." : "");
        $("result-score").textContent = snapshot.players.map((player) => `${player.name}: ${player.statistics.score}`).join("  ·  ");
        $("result-winner").textContent = draw ? "Draw" : winnerName ? `${winnerName} — ${margin} point margin` : "";
        $("result-player-cards").innerHTML = snapshot.players.map((player) => {
            const stats = player.statistics;
            const turns = snapshot.contributions.filter((item) => item.player === player.name).length;
            const unlocked = player.achievements.filter((achievement) => achievement.unlocked);
            const isWinner = !draw && winnerName === player.name;
            return `<article class="result-player-card ${isWinner ? "winner" : ""}">
                ${isWinner ? '<span class="winner-badge">Winner</span>' : ""}
                <div class="result-player-name"><strong>${escapeHtml(player.name)}</strong></div>
                <div class="result-player-score"><span>Official final score</span><strong>${stats.score}</strong></div>
                <dl><div><dt>Correct</dt><dd>${stats.correct}</dd></div><div><dt>Incorrect</dt><dd>${stats.incorrect}</dd></div><div><dt>Accuracy</dt><dd>${Math.round(stats.accuracy)}%</dd></div><div><dt>Best streak</dt><dd>${stats.bestStreak}</dd></div><div><dt>Completed turns</dt><dd>${turns}</dd></div></dl>
                <div class="result-achievement-badges">${unlocked.length ? unlocked.map((achievement) => `<span title="${achievement.description}"><b aria-hidden="true">◆</b>${achievement.name}</span>`).join("") : "<small>No achievements unlocked</small>"}</div>
            </article>`;
        }).join("");
        $("results-content").insertAdjacentHTML("beforeend", `<section data-generated-results="true" class="panel score-comparison" aria-label="Score comparison">${snapshot.players.map((player) => `<div><span>${escapeHtml(player.name)}</span><strong>${player.statistics.score}</strong></div>`).join("")}</section>`);
    } else if (snapshot.mode === "cooperative") {
        $("results-title").textContent = snapshot.state === "game_over" ? "Team session expired" : "Mission Complete";
        $("results-status").textContent = snapshot.incompleteRound ? "Session report" : "Shared cooperative report";
        $("result-score").textContent = shared.score;
        $("result-winner").textContent = "Team score";
        $("result-player-cards").innerHTML = snapshot.players.map((player) => {
            const individual = player.individualStatistics;
            return `<article class="result-player-card"><div class="result-player-name"><strong>${escapeHtml(player.name)}</strong></div><dl><div><dt>Individual correct</dt><dd>${individual.correct}</dd></div><div><dt>Individual incorrect</dt><dd>${individual.incorrect}</dd></div><div><dt>Completed turns</dt><dd>${individual.turns}</dd></div><div><dt>Individual accuracy</dt><dd>${Math.round(individual.accuracy)}%</dd></div></dl></article>`;
        }).join("") + `<section class="panel team-report"><h2>Team report</h2><div class="team-stats"><div><span>Shared score</span><strong>${shared.score}</strong></div><div><span>Correct</span><strong>${shared.correct}</strong></div><div><span>Incorrect</span><strong>${shared.incorrect}</strong></div><div><span>Accuracy</span><strong>${Math.round(shared.accuracy)}%</strong></div><div><span>Best streak</span><strong>${shared.bestStreak}</strong></div><div><span>Highest difficulty</span><strong>${snapshot.difficulty.level.name}</strong></div></div><div class="result-achievement-badges">${snapshot.teamAchievements.filter((achievement) => achievement.unlocked).map((achievement) => `<span><b aria-hidden="true">◆</b>${achievement.name}</span>`).join("") || "<small>No team achievements unlocked</small>"}</div></section>`;
    } else {
        $("results-title").textContent = snapshot.state === "game_over" ? "Time Expired" : "Challenge Complete";
        $("results-status").textContent = "Individual performance report";
        $("result-score").textContent = shared.score;
        $("result-winner").textContent = "Final score";
        const player = snapshot.players[0];
        const unlocked = player.achievements.filter((achievement) => achievement.unlocked);
        $("result-player-cards").innerHTML = `<article class="result-player-card"><div class="result-player-name"><strong>${escapeHtml(player.name)}</strong></div><dl><div><dt>Correct</dt><dd>${shared.correct}</dd></div><div><dt>Incorrect</dt><dd>${shared.incorrect}</dd></div><div><dt>Accuracy</dt><dd>${Math.round(shared.accuracy)}%</dd></div><div><dt>Best streak</dt><dd>${shared.bestStreak}</dd></div><div><dt>Highest difficulty</dt><dd>${snapshot.difficulty.level.name}</dd></div><div><dt>Completed actions</dt><dd>${shared.totalActions}</dd></div></dl><div class="result-achievement-badges">${unlocked.map((achievement) => `<span><b aria-hidden="true">◆</b>${achievement.name}</span>`).join("") || "<small>No achievements unlocked</small>"}</div></article>`;
    }
    renderAnswerTimeline(snapshot);
    showView("results");
}

function renderAnswerTimeline(snapshot) {
    const rows = snapshot.mode === "single" ? [snapshot.players[0].name] : snapshot.players.map((player) => player.name);
    $("answer-timeline").innerHTML = rows.map((name) => {
        const items = snapshot.contributions.filter((item) => item.player === name);
        const marks = items.map((item) => `<span class="timeline-answer ${item.correct ? "correct" : "incorrect"}" title="${item.correct ? "Correct" : "Incorrect"}" aria-label="${escapeHtml(name)}: ${item.correct ? "correct" : "incorrect"} answer">${item.correct ? "✓" : "×"}</span>`).join("");
        return `<div class="timeline-row"><strong>${escapeHtml(name)}</strong><div class="timeline-items">${marks || "<small>No completed actions</small>"}</div></div>`;
    }).join("");
}

$("play-again").addEventListener("click", () => {
    if (!session) return;
    session.reset();
    showView("game");
    render();
});

$("return-menu").addEventListener("click", () => {
    leaveToMenu();
});

window.setInterval(() => {
    if (!session) return;
    const snapshot = session.tick();
    if (snapshot.state === "running") renderTimer(snapshot);
    else if (snapshot.state !== previousStatus) render(snapshot);
}, 100);

updateMode();
document.querySelectorAll(".challenge-card").forEach((card) => {
    const selected = card.querySelector("input").checked;
    card.classList.toggle("selected", selected);
    card.querySelector(".selection-check").textContent = selected ? "✓" : "";
});
showView("setup");
