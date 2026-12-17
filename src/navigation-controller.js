export class NavigationController {
    #state = "menu";

    requestLeave(currentState) {
        if (currentState === "idle") {
            this.#state = "menu";
            return { requiresConfirmation: false, leave: true };
        }

        if (currentState === "running" || currentState === "paused") {
            this.#state = "confirm";
            return { requiresConfirmation: true, leave: false };
        }

        this.#state = "menu";
        return { requiresConfirmation: false, leave: true };
    }

    cancelLeave() {
        if (this.#state !== "confirm") return false;
        this.#state = "session";
        return true;
    }

    confirmLeave() {
        if (this.#state !== "confirm") return false;
        this.#state = "menu";
        return true;
    }

    enterSession() {
        this.#state = "session";
    }

    enterMenu() {
        this.#state = "menu";
    }

    getState() {
        return this.#state;
    }
}
