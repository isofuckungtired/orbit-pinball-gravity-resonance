"""End-to-end Playwright check for the built single-file game.

Run from the project root:

    npm run build
    python tests/test_game.py

The test opens dist/index.html in headless Chromium, starts a run, fires a
deterministic shot, triggers a Perfect Catch and Overdrive, forces a game over,
restarts, and asserts that the run state resets. Console errors, page errors,
and screenshots are collected while it runs.
"""

from pathlib import Path
import json
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GAME = os.environ.get("ORBIT_GAME_URL") or (ROOT / "dist" / "index.html").as_uri()
OUT = ROOT / ".tmp"
OUT.mkdir(exist_ok=True)

console_errors = []
console_logs = []
page_errors = []


def snapshot(page):
    return page.evaluate("window.__orbitGame.snapshot()")


def wait_state(page, expression, label, timeout=5000):
    try:
        page.wait_for_function(
            f"() => {{ const s = window.__orbitGame.snapshot(); return ({expression}); }}",
            timeout=timeout,
        )
    except Exception as exc:  # noqa: BLE001 - re-raise with useful diagnostics
        current = snapshot(page)
        raise AssertionError(
            f"timed out waiting for {label}; last snapshot={json.dumps(current)}"
        ) from exc


def assert_equal(actual, expected, label):
    if actual != expected:
        raise AssertionError(f"{label}: expected {expected!r}, got {actual!r}")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on(
            "console",
            lambda message: (
                console_errors.append(f"{message.type}: {message.text}")
                if message.type == "error"
                else console_logs.append(f"{message.type}: {message.text}")
            ),
        )
        page.on("pageerror", lambda error: page_errors.append(str(error)))

        page.goto(GAME)
        page.wait_for_load_state("networkidle")
        page.wait_for_selector("#start-btn")
        page.wait_for_function("() => Boolean(window.__orbitGame)")
        page.wait_for_timeout(400)

        initial = snapshot(page)
        print("initial:", json.dumps(initial))
        assert_equal(initial["phase"], "menu", "initial phase")
        assert_equal(initial["score"], 0, "initial score")
        assert_equal(initial["shields"], 3, "initial shields")
        assert_equal(
            page.locator("#menu-screen").get_attribute("data-visible"),
            "true",
            "menu visible",
        )
        page.screenshot(path=str(OUT / "test-menu.png"))

        # Start a run.
        page.click("#start-btn")
        wait_state(page, "s.phase === 'playing'", "run start")
        page.wait_for_timeout(450)

        started = snapshot(page)
        print("started:", json.dumps(started))
        assert_equal(started["score"], 0, "start score")
        assert_equal(started["combo"], 0, "start combo")
        assert_equal(started["shields"], 3, "start shields")
        assert_equal(started["hasBall"], False, "start ball")
        assert_equal(
            page.locator("#hud").get_attribute("data-active"),
            "true",
            "HUD active",
        )
        page.screenshot(path=str(OUT / "test-start.png"))

        # Fire a deterministic, aligned shot and wait for the matching hit.
        aligned = page.evaluate("window.__orbitGame.debug.alignShot()")
        assert aligned, "debug.alignShot returned no target"
        page.wait_for_timeout(80)
        page.keyboard.press("Space")
        wait_state(
            page,
            "s.cleared >= 1 && s.score > 0 && s.combo >= 1",
            "aligned shot hit",
        )

        hit = snapshot(page)
        print("hit:", json.dumps(hit))
        assert hit["score"] >= 100, f"expected a scored hit, got {hit['score']}"
        assert hit["cleared"] >= 1, "node was not cleared"
        assert hit["hits"] >= 1, "hit counter did not move"
        assert hit["shots"] >= 1, "shot counter did not move"
        assert page.locator("#score").inner_text() != "0", "HUD score stayed at 0"
        page.screenshot(path=str(OUT / "test-hit.png"))

        # Plant a return inside the Perfect window and catch it.
        placed = page.evaluate("window.__orbitGame.debug.placeReturn(true)")
        assert placed and placed["perfect"], "placeReturn did not arm Perfect"
        wait_state(page, "s.perfectReady === true", "Perfect catch window")
        before_catch = snapshot(page)
        page.keyboard.press("Space")
        wait_state(
            page,
            "s.perfects >= 1 && s.overdriveReady === true && s.hasBall === false",
            "Perfect Catch / Overdrive ready",
        )

        caught = snapshot(page)
        print("perfect catch:", json.dumps(caught))
        assert caught["perfects"] >= 1, "Perfect Catch was not counted"
        assert caught["overdriveReady"] is True, "Overdrive was not armed"
        assert (
            caught["score"] >= before_catch["score"] + 250
        ), "Perfect Catch bonus was not added"
        page.screenshot(path=str(OUT / "test-overdrive-ready.png"))

        # Fire the Overdrive shot.
        wait_state(page, "s.ready === true", "launcher ready after catch")
        page.keyboard.press("Space")
        wait_state(
            page,
            "s.hasBall === true && s.ballOverdrive === true && s.overdriveActive === true",
            "Overdrive launch",
        )

        overdrive = snapshot(page)
        print("overdrive launch:", json.dumps(overdrive))
        assert overdrive["overdriveReady"] is False, "Overdrive stayed armed"
        assert overdrive["shots"] >= 2, "Overdrive shot was not counted"
        page.screenshot(path=str(OUT / "test-overdrive.png"))

        # Force a game over and check the result panel.
        page.evaluate("window.__orbitGame.damage(3)")
        wait_state(page, "s.phase === 'gameover'", "game over")
        page.wait_for_timeout(350)

        over = snapshot(page)
        print("game over:", json.dumps(over))
        assert_equal(over["shields"], 0, "game over shields")
        assert_equal(over["hasBall"], False, "game over ball")
        assert_equal(
            page.locator("#gameover-screen").get_attribute("data-visible"),
            "true",
            "game over panel visible",
        )
        expected_final = f"{over['score']:,}"
        assert_equal(
            page.locator("#final-score").inner_text(),
            expected_final,
            "final score text",
        )
        assert_equal(
            page.locator("#final-perfects").inner_text(),
            str(over["perfects"]),
            "final Perfect count",
        )
        page.screenshot(path=str(OUT / "test-gameover.png"))

        # Restart and confirm that every run value reset.
        page.click("#restart-btn")
        wait_state(page, "s.phase === 'playing'", "restart into play")
        page.wait_for_timeout(450)

        restarted = snapshot(page)
        print("restart:", json.dumps(restarted))
        assert_equal(restarted["score"], 0, "restart score")
        assert_equal(restarted["combo"], 0, "restart combo")
        assert_equal(restarted["cleared"], 0, "restart cleared")
        assert_equal(restarted["perfects"], 0, "restart perfects")
        assert_equal(restarted["shots"], 0, "restart shots")
        assert_equal(restarted["shields"], 3, "restart shields")
        assert_equal(restarted["overdriveReady"], False, "restart overdrive ready")
        assert_equal(restarted["overdriveActive"], False, "restart overdrive active")
        assert_equal(restarted["hasBall"], False, "restart ball")
        assert_equal(page.locator("#score").inner_text(), "0", "restart HUD score")
        assert_equal(
            page.locator("#shields .shield.is-lost").count(),
            0,
            "restart lost shield pips",
        )
        assert_equal(
            page.locator("#gameover-screen").get_attribute("data-visible"),
            "false",
            "restart hides game over panel",
        )
        page.screenshot(path=str(OUT / "test-restart.png"))

        browser.close()

    if console_errors:
        raise AssertionError("console errors:\n" + "\n".join(console_errors))
    if page_errors:
        raise AssertionError("page errors:\n" + "\n".join(page_errors))

    print("\nPASS: start, shot, Perfect Catch, Overdrive, game over, restart")
    print(f"screenshots: {OUT}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except AssertionError as error:
        print(f"\nFAIL: {error}", file=sys.stderr)
        if console_errors:
            print("console errors:", json.dumps(console_errors), file=sys.stderr)
        if page_errors:
            print("page errors:", json.dumps(page_errors), file=sys.stderr)
        sys.exit(1)
