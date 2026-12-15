export type TCyberAppId = "mailbox" | "teamchat" | "socialdash" | "clouddrive";

export type TSnapSide = "none" | "left" | "right";

export interface IWindowState {
    appId: TCyberAppId;
    isOpen: boolean;
    isMinimized: boolean;
    isMaximized: boolean;
    snapSide: TSnapSide;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex: number;
}

export type TWindowsState = Record<TCyberAppId, IWindowState>;

export interface IDesktopBounds {
    width: number;
    height: number;
}

export const APP_ORDER: TCyberAppId[] = [
    "mailbox",
    "teamchat",
    "socialdash",
    "clouddrive",
];

export const DEFAULT_DESKTOP_BOUNDS: IDesktopBounds = {
    width: 1280,
    height: 720,
};

export const MIN_WINDOW_WIDTH = 440;
export const MIN_WINDOW_HEIGHT = 320;
export const WINDOW_TITLE_BAR_HEIGHT = 40;

export function createInitialWindows(): TWindowsState {
    return {
        mailbox: {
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
        },
        teamchat: {
            appId: "teamchat",
            isOpen: false,
            isMinimized: false,
            isMaximized: false,
            snapSide: "none",
            x: 176,
            y: 44,
            width: 820,
            height: 540,
            zIndex: 1,
        },
        socialdash: {
            appId: "socialdash",
            isOpen: false,
            isMinimized: false,
            isMaximized: false,
            snapSide: "none",
            x: 220,
            y: 68,
            width: 820,
            height: 540,
            zIndex: 1,
        },
        clouddrive: {
            appId: "clouddrive",
            isOpen: false,
            isMinimized: false,
            isMaximized: false,
            snapSide: "none",
            x: 264,
            y: 92,
            width: 820,
            height: 540,
            zIndex: 1,
        },
    };
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

export function getMaxZIndex(windows: TWindowsState): number {
    return Math.max(
        ...APP_ORDER.map((appId) => windows[appId].zIndex)
    );
}

export function getTopActiveAppId(windows: TWindowsState): TCyberAppId | null {
    let topAppId: TCyberAppId | null = null;
    let highestZ = -1;

    for (const appId of APP_ORDER) {
        const win = windows[appId];
        if (win.isOpen && !win.isMinimized && win.zIndex > highestZ) {
            highestZ = win.zIndex;
            topAppId = appId;
        }
    }

    return topAppId;
}

export function openOrFocusWindow(
    windows: TWindowsState,
    appId: TCyberAppId
): TWindowsState {
    const current = windows[appId];
    const nextZ = getMaxZIndex(windows) + 1;

    return {
        ...windows,
        [appId]: {
            ...current,
            isOpen: true,
            isMinimized: false,
            zIndex: nextZ,
        },
    };
}

export function focusWindow(
    windows: TWindowsState,
    appId: TCyberAppId
): TWindowsState {
    const current = windows[appId];
    if (!current.isOpen) {
        return windows;
    }

    const topAppId = getTopActiveAppId(windows);
    if (!current.isMinimized && topAppId === appId) {
        return windows;
    }

    const nextZ = getMaxZIndex(windows) + 1;
    return {
        ...windows,
        [appId]: {
            ...current,
            isMinimized: false,
            zIndex: nextZ,
        },
    };
}

export function minimizeWindow(
    windows: TWindowsState,
    appId: TCyberAppId
): TWindowsState {
    const current = windows[appId];
    if (!current.isOpen || current.isMinimized) {
        return windows;
    }

    return {
        ...windows,
        [appId]: {
            ...current,
            isMinimized: true,
        },
    };
}

export function toggleMaximizeWindow(
    windows: TWindowsState,
    appId: TCyberAppId
): TWindowsState {
    const current = windows[appId];
    const nextZ = getMaxZIndex(windows) + 1;

    return {
        ...windows,
        [appId]: {
            ...current,
            isOpen: true,
            isMinimized: false,
            isMaximized: !current.isMaximized,
            snapSide: "none",
            zIndex: nextZ,
        },
    };
}

export function closeWindow(
    windows: TWindowsState,
    appId: TCyberAppId
): TWindowsState {
    const current = windows[appId];
    if (!current.isOpen && !current.isMinimized && !current.isMaximized) {
        return windows;
    }

    return {
        ...windows,
        [appId]: {
            ...current,
            isOpen: false,
            isMinimized: false,
            isMaximized: false,
            snapSide: "none",
        },
    };
}

export function moveWindow(
    windows: TWindowsState,
    appId: TCyberAppId,
    x: number,
    y: number,
    bounds: IDesktopBounds = DEFAULT_DESKTOP_BOUNDS
): TWindowsState {
    const current = windows[appId];
    if (!current.isOpen) {
        return windows;
    }

    const safeWidth = Math.min(current.width, bounds.width);
    const maxX = Math.max(0, bounds.width - safeWidth);
    const maxY = Math.max(0, bounds.height - WINDOW_TITLE_BAR_HEIGHT);

    const nextX = clamp(Math.round(x), 0, maxX);
    const nextY = clamp(Math.round(y), 0, maxY);

    return {
        ...windows,
        [appId]: {
            ...current,
            isMaximized: false,
            snapSide: "none",
            x: nextX,
            y: nextY,
        },
    };
}

export function resizeWindow(
    windows: TWindowsState,
    appId: TCyberAppId,
    width: number,
    height: number,
    bounds: IDesktopBounds = DEFAULT_DESKTOP_BOUNDS
): TWindowsState {
    const current = windows[appId];
    if (!current.isOpen) {
        return windows;
    }

    const maxAllowedWidth = Math.max(MIN_WINDOW_WIDTH, bounds.width - current.x);
    const maxAllowedHeight = Math.max(
        MIN_WINDOW_HEIGHT,
        bounds.height - current.y
    );

    const nextWidth = clamp(
        Math.round(width),
        MIN_WINDOW_WIDTH,
        maxAllowedWidth
    );
    const nextHeight = clamp(
        Math.round(height),
        MIN_WINDOW_HEIGHT,
        maxAllowedHeight
    );

    return {
        ...windows,
        [appId]: {
            ...current,
            isMaximized: false,
            snapSide: "none",
            width: nextWidth,
            height: nextHeight,
        },
    };
}

export function tileTwoWindows(
    windows: TWindowsState,
    leftAppId: TCyberAppId,
    rightAppId: TCyberAppId
): TWindowsState {
    const resolvedRightId =
        rightAppId !== leftAppId
            ? rightAppId
            : APP_ORDER.find((id) => id !== leftAppId) ?? "clouddrive";

    const baseZ = getMaxZIndex(windows);

    return {
        ...windows,
        [leftAppId]: {
            ...windows[leftAppId],
            isOpen: true,
            isMinimized: false,
            isMaximized: false,
            snapSide: "left",
            zIndex: baseZ + 1,
        },
        [resolvedRightId]: {
            ...windows[resolvedRightId],
            isOpen: true,
            isMinimized: false,
            isMaximized: false,
            snapSide: "right",
            zIndex: baseZ + 2,
        },
    };
}

export function minimizeAllWindows(windows: TWindowsState): TWindowsState {
    let changed = false;
    const nextState: TWindowsState = { ...windows };

    for (const appId of APP_ORDER) {
        const current = windows[appId];
        if (current.isOpen && !current.isMinimized) {
            nextState[appId] = {
                ...current,
                isMinimized: true,
            };
            changed = true;
        }
    }

    return changed ? nextState : windows;
}

export type TWindowManagerAction =
    | { type: "OPEN_OR_FOCUS"; appId: TCyberAppId }
    | { type: "FOCUS"; appId: TCyberAppId }
    | { type: "MINIMIZE"; appId: TCyberAppId }
    | { type: "TOGGLE_MAXIMIZE"; appId: TCyberAppId }
    | { type: "CLOSE"; appId: TCyberAppId }
    | {
          type: "MOVE";
          appId: TCyberAppId;
          x: number;
          y: number;
          bounds: IDesktopBounds;
      }
    | {
          type: "RESIZE";
          appId: TCyberAppId;
          width: number;
          height: number;
          bounds: IDesktopBounds;
      }
    | {
          type: "TILE";
          leftAppId: TCyberAppId;
          rightAppId: TCyberAppId;
      }
    | { type: "MINIMIZE_ALL" };

export function windowManagerReducer(
    state: TWindowsState,
    action: TWindowManagerAction
): TWindowsState {
    switch (action.type) {
        case "OPEN_OR_FOCUS":
            return openOrFocusWindow(state, action.appId);
        case "FOCUS":
            return focusWindow(state, action.appId);
        case "MINIMIZE":
            return minimizeWindow(state, action.appId);
        case "TOGGLE_MAXIMIZE":
            return toggleMaximizeWindow(state, action.appId);
        case "CLOSE":
            return closeWindow(state, action.appId);
        case "MOVE":
            return moveWindow(
                state,
                action.appId,
                action.x,
                action.y,
                action.bounds
            );
        case "RESIZE":
            return resizeWindow(
                state,
                action.appId,
                action.width,
                action.height,
                action.bounds
            );
        case "TILE":
            return tileTwoWindows(state, action.leftAppId, action.rightAppId);
        case "MINIMIZE_ALL":
            return minimizeAllWindows(state);
    }
}
