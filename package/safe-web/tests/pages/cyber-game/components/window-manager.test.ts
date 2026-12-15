import { describe, it, expect } from "vitest";

import {
    closeWindow,
    createInitialWindows,
    focusWindow,
    getTopActiveAppId,
    MIN_WINDOW_HEIGHT,
    MIN_WINDOW_WIDTH,
    minimizeAllWindows,
    minimizeWindow,
    moveWindow,
    openOrFocusWindow,
    resizeWindow,
    tileTwoWindows,
    toggleMaximizeWindow,
    WINDOW_TITLE_BAR_HEIGHT,
    windowManagerReducer,
} from "../../../../src/pages/cyber-game/components/os-shell/window-manager";

describe("window-manager", () => {
    const bounds = { width: 1280, height: 720 };

    it("initializes mailbox as open floating window and others cascaded and closed", () => {
        const state = createInitialWindows();

        expect(state.mailbox).toEqual({
            appId: "mailbox",
            isOpen: true,
            isMinimized: false,
            isMaximized: false,
            snapSide: "none",
            x: 132,
            y: 20,
            width: 820,
            height: 540,
            zIndex: 2,
        });

        expect(state.teamchat.isOpen).toBe(false);
        expect(state.teamchat.x).toBe(176);
        expect(state.teamchat.y).toBe(44);
        expect(state.socialdash.isOpen).toBe(false);
        expect(state.socialdash.x).toBe(220);
        expect(state.socialdash.y).toBe(68);
        expect(state.clouddrive.isOpen).toBe(false);
        expect(state.clouddrive.x).toBe(264);
        expect(state.clouddrive.y).toBe(92);
        expect(getTopActiveAppId(state)).toBe("mailbox");
    });

    it("opens, focuses, and updates zIndex ordering cleanly", () => {
        let state = createInitialWindows();
        state = openOrFocusWindow(state, "teamchat");

        expect(state.teamchat.isOpen).toBe(true);
        expect(state.teamchat.isMinimized).toBe(false);
        expect(state.teamchat.zIndex).toBeGreaterThan(state.mailbox.zIndex);
        expect(getTopActiveAppId(state)).toBe("teamchat");

        state = focusWindow(state, "mailbox");
        expect(state.mailbox.zIndex).toBeGreaterThan(state.teamchat.zIndex);
        expect(getTopActiveAppId(state)).toBe("mailbox");

        // Focusing already top-most window returns identical state reference
        expect(focusWindow(state, "mailbox")).toBe(state);
    });

    it("minimizes, restores, maximizes, and closes windows", () => {
        let state = createInitialWindows();
        state = minimizeWindow(state, "mailbox");
        expect(state.mailbox.isMinimized).toBe(true);
        expect(getTopActiveAppId(state)).toBeNull();

        state = openOrFocusWindow(state, "mailbox");
        expect(state.mailbox.isMinimized).toBe(false);

        state = toggleMaximizeWindow(state, "mailbox");
        expect(state.mailbox.isMaximized).toBe(true);
        expect(state.mailbox.snapSide).toBe("none");

        state = toggleMaximizeWindow(state, "mailbox");
        expect(state.mailbox.isMaximized).toBe(false);

        state = closeWindow(state, "mailbox");
        expect(state.mailbox.isOpen).toBe(false);
        expect(state.mailbox.isMinimized).toBe(false);
        expect(state.mailbox.isMaximized).toBe(false);
        expect(state.mailbox.snapSide).toBe("none");
    });

    it("moves windows with clamping inside desktop bounds and detaches maximized or snapped state", () => {
        let state = createInitialWindows();
        state = toggleMaximizeWindow(state, "mailbox");
        expect(state.mailbox.isMaximized).toBe(true);

        // Moving detaches maximized state and clamps negative coords to 0
        state = moveWindow(state, "mailbox", -100, -50, bounds);
        expect(state.mailbox.isMaximized).toBe(false);
        expect(state.mailbox.snapSide).toBe("none");
        expect(state.mailbox.x).toBe(0);
        expect(state.mailbox.y).toBe(0);

        // Moving far beyond bottom-right clamps title bar inside bounds
        state = moveWindow(state, "mailbox", 5000, 5000, bounds);
        expect(state.mailbox.x).toBe(bounds.width - state.mailbox.width);
        expect(state.mailbox.y).toBe(bounds.height - WINDOW_TITLE_BAR_HEIGHT);
    });

    it("resizes windows enforcing minimum 440x320 and maximum desktop bounds", () => {
        let state = createInitialWindows();

        state = resizeWindow(state, "mailbox", 150, 100, bounds);
        expect(state.mailbox.width).toBe(MIN_WINDOW_WIDTH);
        expect(state.mailbox.height).toBe(MIN_WINDOW_HEIGHT);

        state = resizeWindow(state, "mailbox", 5000, 5000, bounds);
        expect(state.mailbox.width).toBe(bounds.width - state.mailbox.x);
        expect(state.mailbox.height).toBe(bounds.height - state.mailbox.y);
    });

    it("tiles two windows side-by-side and minimizes all windows on Show Desktop", () => {
        let state = createInitialWindows();
        state = openOrFocusWindow(state, "teamchat");
        state = tileTwoWindows(state, "mailbox", "clouddrive");

        expect(state.mailbox.isOpen).toBe(true);
        expect(state.mailbox.isMinimized).toBe(false);
        expect(state.mailbox.isMaximized).toBe(false);
        expect(state.mailbox.snapSide).toBe("left");

        expect(state.clouddrive.isOpen).toBe(true);
        expect(state.clouddrive.isMinimized).toBe(false);
        expect(state.clouddrive.isMaximized).toBe(false);
        expect(state.clouddrive.snapSide).toBe("right");

        state = minimizeAllWindows(state);
        expect(state.mailbox.isMinimized).toBe(true);
        expect(state.teamchat.isMinimized).toBe(true);
        expect(state.clouddrive.isMinimized).toBe(true);
        expect(state.socialdash.isOpen).toBe(false);
        expect(getTopActiveAppId(state)).toBeNull();
    });

    it("supports windowManagerReducer actions", () => {
        let state = createInitialWindows();
        state = windowManagerReducer(state, {
            type: "OPEN_OR_FOCUS",
            appId: "socialdash",
        });
        expect(state.socialdash.isOpen).toBe(true);

        state = windowManagerReducer(state, {
            type: "MINIMIZE_ALL",
        });
        expect(state.mailbox.isMinimized).toBe(true);
        expect(state.socialdash.isMinimized).toBe(true);
    });
});
