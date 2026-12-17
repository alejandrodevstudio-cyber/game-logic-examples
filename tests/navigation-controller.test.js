import test from "node:test";
import assert from "node:assert/strict";
import { NavigationController } from "../src/navigation-controller.js";

test("returning to the menu before starting does not require confirmation", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    assert.deepEqual(navigation.requestLeave("idle"), { requiresConfirmation: false, leave: true });
});

test("leaving a running session requires confirmation", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    assert.equal(navigation.requestLeave("running").requiresConfirmation, true);
});

test("leaving a paused session requires confirmation", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    assert.equal(navigation.requestLeave("paused").requiresConfirmation, true);
});

test("cancelling running-session confirmation restores session navigation", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    navigation.requestLeave("running");
    assert.equal(navigation.cancelLeave(), true);
    assert.equal(navigation.getState(), "session");
});

test("cancelling paused-session confirmation restores session navigation", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    navigation.requestLeave("paused");
    assert.equal(navigation.cancelLeave(), true);
    assert.equal(navigation.getState(), "session");
});

test("confirming leave returns to menu", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    navigation.requestLeave("running");
    assert.equal(navigation.confirmLeave(), true);
    assert.equal(navigation.getState(), "menu");
});

test("abandoned session navigation cannot confirm twice", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    navigation.requestLeave("running");
    navigation.confirmLeave();
    assert.equal(navigation.confirmLeave(), false);
});

test("menu state is reusable", () => {
    const navigation = new NavigationController();
    navigation.enterSession();
    navigation.enterMenu();
    assert.equal(navigation.requestLeave("idle").leave, true);
});
