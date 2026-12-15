import {
    useEffect,
    useRef,
    type CSSProperties,
    type FC,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from "react";
import { useTranslate } from "@tolgee/react";

import {
    AppIcon,
    CloseIcon,
    MaximizeIcon,
    MinimizeIcon,
    RestoreIcon,
} from "./app-icons";
import styles from "./os-shell.module.scss";
import type {
    IDesktopBounds,
    IWindowState,
    TCyberAppId,
} from "./window-manager";

export interface IOsWindowProps {
    windowState: IWindowState;
    title: string;
    badgeCount?: number;
    isActive: boolean;
    getDesktopBounds: () => IDesktopBounds;
    onFocus: (appId: TCyberAppId) => void;
    onMinimize: (appId: TCyberAppId) => void;
    onToggleMaximize: (appId: TCyberAppId) => void;
    onClose: (appId: TCyberAppId) => void;
    onMove: (
        appId: TCyberAppId,
        x: number,
        y: number,
        bounds: IDesktopBounds
    ) => void;
    onResize: (
        appId: TCyberAppId,
        width: number,
        height: number,
        bounds: IDesktopBounds
    ) => void;
    children: ReactNode;
}

const OsWindow: FC<IOsWindowProps> = ({
    windowState,
    title,
    badgeCount = 0,
    isActive,
    getDesktopBounds,
    onFocus,
    onMinimize,
    onToggleMaximize,
    onClose,
    onMove,
    onResize,
    children,
}) => {
    const { t } = useTranslate();
    const activeListenersCleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            activeListenersCleanupRef.current?.();
            activeListenersCleanupRef.current = null;
        };
    }, []);

    const startPointerDrag = (event: ReactPointerEvent<HTMLElement>) => {
        if (event.button !== 0) {
            return;
        }
        const target = event.target as HTMLElement | null;
        if (target?.closest("button")) {
            return;
        }

        onFocus(windowState.appId);

        const bounds = getDesktopBounds();
        const startClientX = event.clientX;
        const startClientY = event.clientY;
        const originX = windowState.isMaximized
            ? 0
            : windowState.snapSide === "left"
              ? 0
              : windowState.snapSide === "right"
                ? Math.round(bounds.width / 2)
                : windowState.x;
        const originY =
            windowState.isMaximized || windowState.snapSide !== "none"
                ? 0
                : windowState.y;

        const handlePointerMove = (moveEvent: PointerEvent) => {
            const dx = moveEvent.clientX - startClientX;
            const dy = moveEvent.clientY - startClientY;
            if (dx === 0 && dy === 0) {
                return;
            }
            onMove(
                windowState.appId,
                originX + dx,
                originY + dy,
                getDesktopBounds()
            );
        };

        const cleanup = () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", cleanup);
            window.removeEventListener("pointercancel", cleanup);
            if (activeListenersCleanupRef.current === cleanup) {
                activeListenersCleanupRef.current = null;
            }
        };

        activeListenersCleanupRef.current?.();
        activeListenersCleanupRef.current = cleanup;

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", cleanup);
        window.addEventListener("pointercancel", cleanup);
    };

    const startPointerResize = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) {
            return;
        }
        event.stopPropagation();
        onFocus(windowState.appId);

        const startClientX = event.clientX;
        const startClientY = event.clientY;
        const originWidth = windowState.width;
        const originHeight = windowState.height;

        const handlePointerMove = (moveEvent: PointerEvent) => {
            const dx = moveEvent.clientX - startClientX;
            const dy = moveEvent.clientY - startClientY;
            if (dx === 0 && dy === 0) {
                return;
            }
            onResize(
                windowState.appId,
                originWidth + dx,
                originHeight + dy,
                getDesktopBounds()
            );
        };

        const cleanup = () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", cleanup);
            window.removeEventListener("pointercancel", cleanup);
            if (activeListenersCleanupRef.current === cleanup) {
                activeListenersCleanupRef.current = null;
            }
        };

        activeListenersCleanupRef.current?.();
        activeListenersCleanupRef.current = cleanup;

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", cleanup);
        window.addEventListener("pointercancel", cleanup);
    };

    const handleTitleBarDoubleClick = (
        event: ReactMouseEvent<HTMLElement>
    ) => {
        const target = event.target as HTMLElement | null;
        if (target?.closest("button")) {
            return;
        }
        onToggleMaximize(windowState.appId);
    };

    const isFloating =
        !windowState.isMaximized && windowState.snapSide === "none";

    const windowStyle: CSSProperties = isFloating
        ? {
              left: `${windowState.x}px`,
              top: `${windowState.y}px`,
              width: `${windowState.width}px`,
              height: `${windowState.height}px`,
              zIndex: windowState.zIndex,
          }
        : {
              zIndex: windowState.zIndex,
          };

    const windowClassNames = [
        styles.appWindow,
        styles.desktopWindow,
        isActive ? styles.appWindowActive : "",
        windowState.isMaximized ? styles.appWindowMaximized : "",
        windowState.snapSide === "left" ? styles.appWindowSnapLeft : "",
        windowState.snapSide === "right" ? styles.appWindowSnapRight : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <section
            className={windowClassNames}
            style={windowStyle}
            role="region"
            aria-label={title}
            data-testid={`os-window-${windowState.appId}`}
            onPointerDown={() => onFocus(windowState.appId)}
        >
            <header
                className={styles.windowTitleBar}
                onPointerDown={startPointerDrag}
                onDoubleClick={handleTitleBarDoubleClick}
                data-testid={`os-window-titlebar-${windowState.appId}`}
            >
                <div className={styles.windowTitleLeft}>
                    <span className={styles.windowTitleIcon} aria-hidden="true">
                        <AppIcon appId={windowState.appId} size={16} />
                    </span>
                    <span className={styles.windowTitle}>{title}</span>
                    {badgeCount > 0 && (
                        <span
                            className={styles.windowAlertBadge}
                            aria-label={`${badgeCount} ${t(
                                "cyberGame.os.alertsCount",
                                "alerts"
                            )}`}
                        >
                            {badgeCount}
                        </span>
                    )}
                </div>

                <div className={styles.windowControls}>
                    <button
                        type="button"
                        className={styles.windowControlButton}
                        aria-label={t(
                            "cyberGame.os.window.minimize",
                            "Minimize"
                        )}
                        title={t("cyberGame.os.window.minimize", "Minimize")}
                        onClick={() => onMinimize(windowState.appId)}
                    >
                        <MinimizeIcon size={13} />
                    </button>

                    <button
                        type="button"
                        className={styles.windowControlButton}
                        aria-label={
                            windowState.isMaximized
                                ? t("cyberGame.os.window.restore", "Restore")
                                : t("cyberGame.os.window.maximize", "Maximize")
                        }
                        title={
                            windowState.isMaximized
                                ? t("cyberGame.os.window.restore", "Restore")
                                : t("cyberGame.os.window.maximize", "Maximize")
                        }
                        onClick={() => onToggleMaximize(windowState.appId)}
                    >
                        {windowState.isMaximized ? (
                            <RestoreIcon size={13} />
                        ) : (
                            <MaximizeIcon size={13} />
                        )}
                    </button>

                    <button
                        type="button"
                        className={`${styles.windowControlButton} ${styles.windowControlClose}`}
                        aria-label={t("cyberGame.os.window.close", "Close")}
                        title={t("cyberGame.os.window.close", "Close")}
                        onClick={() => onClose(windowState.appId)}
                    >
                        <CloseIcon size={13} />
                    </button>
                </div>
            </header>

            <div className={styles.windowBody}>{children}</div>

            {isFloating && (
                <div
                    className={styles.resizeHandle}
                    data-testid={`os-window-resize-${windowState.appId}`}
                    onPointerDown={startPointerResize}
                    aria-hidden="true"
                />
            )}
        </section>
    );
};

export default OsWindow;
