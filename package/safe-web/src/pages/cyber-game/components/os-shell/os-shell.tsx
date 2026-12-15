import {
    useCallback,
    useEffect,
    useMemo,
    useReducer,
    useRef,
    useState,
    type FC,
    type ReactNode,
} from "react";
import { useTranslate } from "@tolgee/react";

import ArrowLeftIcon from "../../../../assets/icons/arrow-left.svg";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import { useDeviceType } from "../../../../helpers/responsiveContainers";
import type {
    ICyberGameSessionState,
    TCyberGameStage,
} from "../../../../types/cyber-game";
import { CHAT_CHANNELS } from "../../data/chat-logs.data";
import type { TCloudFolderId } from "../../data/cloud-drive.data";
import { CYBER_EMAILS } from "../../data/emails.data";
import CloudDriveApp from "../apps/clouddrive-app";
import MailBoxApp from "../apps/mailbox-app";
import SocialDashApp from "../apps/socialdash-app";
import TeamChatApp from "../apps/teamchat-app";
import {
    AppIcon,
    CloseIcon,
    LockIcon,
    ShowDesktopIcon,
    StartGridIcon,
    TileSideBySideIcon,
} from "./app-icons";
import styles from "./os-shell.module.scss";
import OsWindow from "./os-window";
import {
    APP_ORDER,
    createInitialWindows,
    DEFAULT_DESKTOP_BOUNDS,
    getTopActiveAppId,
    windowManagerReducer,
    type IDesktopBounds,
    type TCyberAppId,
} from "./window-manager";

export type { TCyberAppId } from "./window-manager";

export interface ICloudDriveTarget {
    folderId: TCloudFolderId;
    docId: string;
    pageIndex?: number;
    requestKey: number;
}

export interface IOsShellActions {
    openApp: (appId: TCyberAppId) => void;
    openCloudDoc: (
        folderId: TCloudFolderId,
        docId: string,
        pageIndex?: number
    ) => void;
    tileApps: (left: TCyberAppId, right: TCyberAppId) => void;
}

export interface IOsShellProps {
    session: ICyberGameSessionState;
    onSessionChange?: (session: ICyberGameSessionState) => void;
    onReset: () => void;
    isResetting: boolean;
    onBackToSafeWeb: () => void;
    stageActionPanel?: ReactNode;
    renderStageActionPanel?: (actions: IOsShellActions) => ReactNode;
    lockedAppIds?: TCyberAppId[];
    stageBannerMessage?: string | null;
    onDismissStageBanner?: () => void;
}

const OsShell: FC<IOsShellProps> = ({
    session,
    onReset,
    isResetting,
    onBackToSafeWeb,
    stageActionPanel,
    renderStageActionPanel,
    lockedAppIds,
    stageBannerMessage,
    onDismissStageBanner,
}) => {
    const { t } = useTranslate();
    const { isDesktop } = useDeviceType();

    const lockedAppSet = useMemo(
        () => new Set<TCyberAppId>(lockedAppIds ?? []),
        [lockedAppIds]
    );

    const [windows, dispatchWindows] = useReducer(
        windowManagerReducer,
        undefined,
        createInitialWindows
    );
    const [mobileActiveApp, setMobileActiveApp] =
        useState<TCyberAppId>("mailbox");
    const [cloudDriveTarget, setCloudDriveTarget] =
        useState<ICloudDriveTarget | null>(null);

    const [readEmailKeys, setReadEmailKeys] = useState<ReadonlySet<string>>(
        () => new Set()
    );
    const [visitedAppStageKeys, setVisitedAppStageKeys] = useState<
        ReadonlySet<string>
    >(() => new Set());
    const [isMissionCollapsed, setIsMissionCollapsed] =
        useState<boolean>(false);
    const [isStartMenuOpen, setIsStartMenuOpen] = useState<boolean>(false);

    const desktopStageRef = useRef<HTMLDivElement | null>(null);
    const startMenuContainerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!isStartMenuOpen) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (
                startMenuContainerRef.current &&
                target &&
                !startMenuContainerRef.current.contains(target)
            ) {
                setIsStartMenuOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsStartMenuOpen(false);
            }
        };

        window.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isStartMenuOpen]);

    const appLabels: Record<TCyberAppId, string> = {
        mailbox: t("cyberGame.os.apps.mailbox", "MailBox"),
        teamchat: t("cyberGame.os.apps.teamchat", "TeamChat"),
        socialdash: t("cyberGame.os.apps.socialdash", "SocialDash"),
        clouddrive: t("cyberGame.os.apps.clouddrive", "CloudDrive"),
    };

    const missionCopy = useMemo(() => {
        if (session.status === "COMPLETED") {
            return {
                title: t(
                    "cyberGame.os.mission.completed.title",
                    "Shift Complete — All Incidents Resolved"
                ),
                desc: t(
                    "cyberGame.os.mission.completed.desc",
                    "You successfully protected TrendStore across all 6 stages. You may continue inspecting files or click Reset to play again."
                ),
            };
        }

        const stageMap: Record<TCyberGameStage, { title: string; desc: string }> =
            {
                1: {
                    title: t(
                        "cyberGame.os.mission.stage1.title",
                        "Mission 1: Onboarding & Account Security"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage1.desc",
                        "Read IT Security Onboarding in MailBox and decode your 4-word passphrase using the 5x5 grid in CloudDrive -> Security."
                    ),
                },
                2: {
                    title: t(
                        "cyberGame.os.mission.stage2.title",
                        "Mission 2: Urgent Supplier Invoice Check"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage2.desc",
                        "Inspect Vikram Mehta's urgent invoice email in MailBox and compare sender domain and bank details against CloudDrive -> Finance."
                    ),
                },
                3: {
                    title: t(
                        "cyberGame.os.mission.stage3.title",
                        "Mission 3: Viral Disinformation Crisis"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage3.desc",
                        "Check SocialDash for the viral river accusation and apply the CRAP test criteria from Security Policy Page 4."
                    ),
                },
                4: {
                    title: t(
                        "cyberGame.os.mission.stage4.title",
                        "Mission 4: Confidential HR Chat Investigation"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage4.desc",
                        "Read Elena Kowalska's email and analyze team_chat_export_raw.txt in TeamChat (#hr-investigation-log)."
                    ),
                },
                5: {
                    title: t(
                        "cyberGame.os.mission.stage5.title",
                        "Mission 5: CEO Account & Network Breach"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage5.desc",
                        "Correlate the SOC Alert, @CEO_Marcus's update in TeamChat, and firewall_auth_logs.csv against corporate_whitelist_ips.txt in CloudDrive."
                    ),
                },
                6: {
                    title: t(
                        "cyberGame.os.mission.stage6.title",
                        "Mission 6: Emergency Incident Containment"
                    ),
                    desc: t(
                        "cyberGame.os.mission.stage6.desc",
                        "Open Emergency_Incident_Response_Legend.pdf in CloudDrive -> Emergency and follow the exact containment sequence."
                    ),
                },
            };

        return stageMap[session.currentStage];
    }, [session.currentStage, session.status, t]);

    const readEmailIdsForReset = useMemo(() => {
        const prefix = `${session.resetCount}:`;
        const ids = new Set<string>();
        readEmailKeys.forEach((entry) => {
            if (entry.startsWith(prefix)) {
                ids.add(entry.slice(prefix.length));
            }
        });
        return ids;
    }, [readEmailKeys, session.resetCount]);

    const appBadges = useMemo<Record<TCyberAppId, number>>(() => {
        const stage = session.currentStage;
        const resetPrefix = `${session.resetCount}:${stage}:`;

        const unreadEmails = CYBER_EMAILS.filter(
            (email) =>
                email.unlockStage <= stage &&
                !readEmailIdsForReset.has(email.id)
        ).length;

        const hasNewChat =
            CHAT_CHANNELS.some((channel) => channel.highlightStage === stage) &&
            !visitedAppStageKeys.has(`${resetPrefix}teamchat`)
                ? 1
                : 0;

        const hasSocialAlert =
            stage === 3 && !visitedAppStageKeys.has(`${resetPrefix}socialdash`)
                ? 1
                : 0;

        const hasDriveAlert =
            (stage === 5 || stage === 6) &&
            !visitedAppStageKeys.has(`${resetPrefix}clouddrive`)
                ? 1
                : 0;

        return {
            mailbox: lockedAppSet.has("mailbox") ? 0 : unreadEmails,
            teamchat: lockedAppSet.has("teamchat") ? 0 : hasNewChat,
            socialdash: lockedAppSet.has("socialdash") ? 0 : hasSocialAlert,
            clouddrive: lockedAppSet.has("clouddrive") ? 0 : hasDriveAlert,
        };
    }, [
        lockedAppSet,
        readEmailIdsForReset,
        session.currentStage,
        session.resetCount,
        visitedAppStageKeys,
    ]);

    const markAppVisited = useCallback(
        (appId: TCyberAppId) => {
            const key = `${session.resetCount}:${session.currentStage}:${appId}`;
            setVisitedAppStageKeys((prev) => {
                if (prev.has(key)) {
                    return prev;
                }
                const next = new Set(prev);
                next.add(key);
                return next;
            });
        },
        [session.currentStage, session.resetCount]
    );

    const handleMarkEmailRead = useCallback(
        (emailId: string) => {
            const key = `${session.resetCount}:${emailId}`;
            setReadEmailKeys((prev) => {
                if (prev.has(key)) {
                    return prev;
                }
                const next = new Set(prev);
                next.add(key);
                return next;
            });
        },
        [session.resetCount]
    );

    const getDesktopBounds = useCallback((): IDesktopBounds => {
        const rect = desktopStageRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) {
            return DEFAULT_DESKTOP_BOUNDS;
        }
        return {
            width: rect.width,
            height: rect.height,
        };
    }, []);

    const topActiveAppId = useMemo(
        () => getTopActiveAppId(windows),
        [windows]
    );

    const openVisibleApps = useMemo(
        () =>
            APP_ORDER.filter(
                (appId) =>
                    !lockedAppSet.has(appId) &&
                    windows[appId].isOpen &&
                    !windows[appId].isMinimized
            ),
        [lockedAppSet, windows]
    );

    const areTwoWindowsTiled = useMemo(() => {
        const hasLeft = openVisibleApps.some(
            (appId) => windows[appId].snapSide === "left"
        );
        const hasRight = openVisibleApps.some(
            (appId) => windows[appId].snapSide === "right"
        );
        return hasLeft && hasRight;
    }, [openVisibleApps, windows]);

    const handleDesktopOpenApp = (appId: TCyberAppId) => {
        if (lockedAppSet.has(appId)) {
            return;
        }
        markAppVisited(appId);
        dispatchWindows({ type: "OPEN_OR_FOCUS", appId });
        setIsStartMenuOpen(false);
    };

    const handleTaskbarAppClick = (appId: TCyberAppId) => {
        if (lockedAppSet.has(appId)) {
            return;
        }
        markAppVisited(appId);

        if (!isDesktop) {
            setMobileActiveApp(appId);
            return;
        }

        const targetWindow = windows[appId];
        if (!targetWindow.isOpen || targetWindow.isMinimized) {
            dispatchWindows({ type: "OPEN_OR_FOCUS", appId });
            return;
        }

        if (topActiveAppId === appId) {
            dispatchWindows({ type: "MINIMIZE", appId });
            return;
        }

        dispatchWindows({ type: "FOCUS", appId });
    };

    const handleOpenCloudDocument = (
        folderId: TCloudFolderId,
        docId: string
    ) => {
        if (lockedAppSet.has("clouddrive")) {
            return;
        }
        markAppVisited("clouddrive");
        setCloudDriveTarget((prev) => ({
            folderId,
            docId,
            pageIndex: 0,
            requestKey: (prev?.requestKey ?? 0) + 1,
        }));

        if (isDesktop) {
            dispatchWindows({
                type: "TILE",
                leftAppId: "mailbox",
                rightAppId: "clouddrive",
            });
            return;
        }

        setMobileActiveApp("clouddrive");
    };

    const osActions = useMemo<IOsShellActions>(
        () => ({
            openApp: (appId: TCyberAppId) => {
                if (lockedAppSet.has(appId)) {
                    return;
                }
                markAppVisited(appId);
                if (isDesktop) {
                    dispatchWindows({ type: "OPEN_OR_FOCUS", appId });
                    return;
                }
                setMobileActiveApp(appId);
            },
            openCloudDoc: (
                folderId: TCloudFolderId,
                docId: string,
                pageIndex = 0
            ) => {
                if (lockedAppSet.has("clouddrive")) {
                    return;
                }
                markAppVisited("clouddrive");
                setCloudDriveTarget((prev) => ({
                    folderId,
                    docId,
                    pageIndex,
                    requestKey: (prev?.requestKey ?? 0) + 1,
                }));
                if (isDesktop) {
                    dispatchWindows({
                        type: "OPEN_OR_FOCUS",
                        appId: "clouddrive",
                    });
                    return;
                }
                setMobileActiveApp("clouddrive");
            },
            tileApps: (left: TCyberAppId, right: TCyberAppId) => {
                if (lockedAppSet.has(left) || lockedAppSet.has(right)) {
                    return;
                }
                markAppVisited(left);
                markAppVisited(right);
                if (isDesktop) {
                    dispatchWindows({
                        type: "TILE",
                        leftAppId: left,
                        rightAppId: right,
                    });
                    return;
                }
                setMobileActiveApp(right);
            },
        }),
        [isDesktop, lockedAppSet, markAppVisited]
    );

    const resolvedStageActionPanel = renderStageActionPanel
        ? renderStageActionPanel(osActions)
        : stageActionPanel;

    const handleTileSideBySide = () => {
        const leftAppId: TCyberAppId =
            topActiveAppId && !lockedAppSet.has(topActiveAppId)
                ? topActiveAppId
                : "mailbox";
        const otherVisibleApp = openVisibleApps
            .filter((appId) => appId !== leftAppId)
            .sort((a, b) => windows[b].zIndex - windows[a].zIndex)[0];
        const preferredRight: TCyberAppId =
            leftAppId === "clouddrive" ? "mailbox" : "clouddrive";
        const fallbackRight = !lockedAppSet.has(preferredRight)
            ? preferredRight
            : APP_ORDER.find(
                  (appId) => appId !== leftAppId && !lockedAppSet.has(appId)
              ) ?? preferredRight;
        const rightAppId: TCyberAppId = otherVisibleApp ?? fallbackRight;

        if (lockedAppSet.has(leftAppId) || lockedAppSet.has(rightAppId)) {
            return;
        }

        markAppVisited(leftAppId);
        markAppVisited(rightAppId);
        dispatchWindows({
            type: "TILE",
            leftAppId,
            rightAppId,
        });
        setIsStartMenuOpen(false);
    };

    const handleShowDesktop = () => {
        dispatchWindows({ type: "MINIMIZE_ALL" });
        setIsStartMenuOpen(false);
    };

    const handleFocusWindow = useCallback((appId: TCyberAppId) => {
        dispatchWindows({ type: "FOCUS", appId });
    }, []);

    const handleMinimizeWindow = useCallback((appId: TCyberAppId) => {
        dispatchWindows({ type: "MINIMIZE", appId });
    }, []);

    const handleToggleMaximizeWindow = useCallback((appId: TCyberAppId) => {
        dispatchWindows({ type: "TOGGLE_MAXIMIZE", appId });
    }, []);

    const handleCloseWindow = useCallback((appId: TCyberAppId) => {
        dispatchWindows({ type: "CLOSE", appId });
    }, []);

    const handleMoveWindow = useCallback(
        (
            appId: TCyberAppId,
            x: number,
            y: number,
            bounds: IDesktopBounds
        ) => {
            dispatchWindows({ type: "MOVE", appId, x, y, bounds });
        },
        []
    );

    const handleResizeWindow = useCallback(
        (
            appId: TCyberAppId,
            width: number,
            height: number,
            bounds: IDesktopBounds
        ) => {
            dispatchWindows({ type: "RESIZE", appId, width, height, bounds });
        },
        []
    );

    const renderAppContent = (appId: TCyberAppId) => {
        switch (appId) {
            case "mailbox":
                return (
                    <MailBoxApp
                        currentStage={session.currentStage}
                        readEmailIds={readEmailIdsForReset}
                        onMarkEmailRead={handleMarkEmailRead}
                        onOpenCloudDocument={handleOpenCloudDocument}
                    />
                );
            case "teamchat":
                return <TeamChatApp currentStage={session.currentStage} />;
            case "socialdash":
                return <SocialDashApp currentStage={session.currentStage} />;
            case "clouddrive":
                return (
                    <CloudDriveApp
                        key={cloudDriveTarget?.requestKey ?? 0}
                        currentStage={session.currentStage}
                        initialFolderId={cloudDriveTarget?.folderId}
                        initialDocId={cloudDriveTarget?.docId}
                        initialPageIndex={cloudDriveTarget?.pageIndex}
                    />
                );
        }
    };

    const renderStageBanner = () => {
        if (!stageBannerMessage) {
            return null;
        }
        return (
            <div
                className={styles.stageBanner}
                role="status"
                aria-live="polite"
                data-testid="os-stage-banner"
            >
                <span className={styles.stageBannerDot} aria-hidden="true" />
                <span className={styles.stageBannerText}>
                    {stageBannerMessage}
                </span>
                {onDismissStageBanner && (
                    <button
                        type="button"
                        className={styles.stageBannerClose}
                        onClick={onDismissStageBanner}
                        aria-label={t(
                            "cyberGame.os.dismissBanner",
                            "Dismiss notification"
                        )}
                    >
                        <CloseIcon size={12} />
                    </button>
                )}
            </div>
        );
    };

    const activeMobileApp: TCyberAppId = lockedAppSet.has(mobileActiveApp)
        ? "mailbox"
        : mobileActiveApp;

    if (!isDesktop) {
        return (
            <div className={styles.osShell} data-testid="trendstore-os-shell">
                <header className={styles.topBar}>
                    <div className={styles.topBarLeft}>
                        <button
                            type="button"
                            className={styles.backButton}
                            onClick={onBackToSafeWeb}
                        >
                            <img
                                src={ArrowLeftIcon}
                                alt=""
                                aria-hidden="true"
                                className={styles.backIcon}
                            />
                            <span>
                                {t("cyberGame.bar.back", "Back to SafeWeb")}
                            </span>
                        </button>

                        <div className={styles.osBrand}>
                            <span
                                className={styles.osStatusDot}
                                aria-hidden="true"
                            />
                            <span>
                                {t("cyberGame.os.brand", "TrendStore OS")}
                            </span>
                        </div>
                    </div>

                    <div className={styles.topBarRight}>
                        <span
                            className={styles.statusBadge}
                            aria-label={t(
                                "cyberGame.os.clockLabel",
                                "Virtual clock"
                            )}
                        >
                            {session.virtualTime}
                        </span>

                        <span className={styles.statusBadge}>
                            {t("cyberGame.stage.label", "Stage")}{" "}
                            {session.currentStage} / 6
                        </span>

                        <PrimaryButton
                            color="grey"
                            gradient={true}
                            onClick={onReset}
                            disabled={isResetting}
                        >
                            {t("cyberGame.buttons.reset", "Reset")}
                        </PrimaryButton>
                    </div>
                </header>

                <section
                    className={styles.missionBar}
                    aria-label={t(
                        "cyberGame.os.mission.regionLabel",
                        "Current mission"
                    )}
                >
                    <div className={styles.missionTextGroup}>
                        <h1 className={styles.missionTitle}>
                            {missionCopy.title}
                        </h1>
                        <p className={styles.missionDesc}>{missionCopy.desc}</p>
                    </div>
                    {resolvedStageActionPanel && (
                        <div className={styles.missionActionSlot}>
                            {resolvedStageActionPanel}
                        </div>
                    )}
                </section>

                {renderStageBanner()}

                <main className={styles.mobileWorkspace}>
                    <section
                        className={styles.appWindow}
                        aria-label={appLabels[activeMobileApp]}
                        data-testid={`os-window-${activeMobileApp}`}
                    >
                        <header className={styles.windowTitleBar}>
                            <div className={styles.windowTitleLeft}>
                                <span
                                    className={styles.windowTitleIcon}
                                    aria-hidden="true"
                                >
                                    <AppIcon
                                        appId={activeMobileApp}
                                        size={16}
                                    />
                                </span>
                                <span className={styles.windowTitle}>
                                    {appLabels[activeMobileApp]}
                                </span>
                            </div>
                        </header>
                        <div className={styles.windowBody}>
                            {renderAppContent(activeMobileApp)}
                        </div>
                    </section>
                </main>

                <nav
                    className={styles.mobileDock}
                    aria-label={t(
                        "cyberGame.os.launcherLabel",
                        "TrendStore OS Applications"
                    )}
                >
                    {APP_ORDER.map((appId) => {
                        const isLocked = lockedAppSet.has(appId);
                        const isOpen = !isLocked && activeMobileApp === appId;
                        const badgeCount = appBadges[appId];

                        return (
                            <button
                                key={appId}
                                type="button"
                                className={`${styles.mobileDockButton} ${
                                    isOpen ? styles.mobileDockButtonActive : ""
                                } ${
                                    isLocked ? styles.mobileDockButtonLocked : ""
                                }`}
                                onClick={() => handleTaskbarAppClick(appId)}
                                aria-pressed={isOpen}
                                aria-disabled={isLocked ? "true" : undefined}
                                title={
                                    isLocked
                                        ? t(
                                              "cyberGame.os.appLocked",
                                              "Locked until MFA setup is complete"
                                          )
                                        : undefined
                                }
                            >
                                <AppIcon appId={appId} size={20} />
                                <span className={styles.taskbarAppName}>
                                    {appLabels[appId]}
                                </span>
                                {isLocked ? (
                                    <span className={styles.lockedBadge}>
                                        <LockIcon size={11} />
                                    </span>
                                ) : (
                                    badgeCount > 0 && (
                                        <span
                                            className={styles.appBadge}
                                            aria-label={`${badgeCount} ${t(
                                                "cyberGame.os.alertsCount",
                                                "alerts"
                                            )}`}
                                        >
                                            {badgeCount}
                                        </span>
                                    )
                                )}
                            </button>
                        );
                    })}
                </nav>
            </div>
        );
    }

    return (
        <div className={styles.osShell} data-testid="trendstore-os-shell">
            <section
                className={`${styles.missionBar} ${
                    isMissionCollapsed ? styles.missionBarCollapsed : ""
                }`}
                aria-label={t(
                    "cyberGame.os.mission.regionLabel",
                    "Current mission"
                )}
            >
                <div className={styles.missionTextGroup}>
                    <h1 className={styles.missionTitle}>{missionCopy.title}</h1>
                    {!isMissionCollapsed && (
                        <p className={styles.missionDesc}>{missionCopy.desc}</p>
                    )}
                </div>

                {resolvedStageActionPanel && (
                    <div className={styles.missionActionSlot}>
                        {resolvedStageActionPanel}
                    </div>
                )}

                <button
                    type="button"
                    className={styles.missionCollapseButton}
                    onClick={() => setIsMissionCollapsed((prev) => !prev)}
                    aria-expanded={!isMissionCollapsed}
                >
                    {isMissionCollapsed
                        ? t("cyberGame.os.mission.expand", "Expand")
                        : t("cyberGame.os.mission.collapse", "Collapse")}
                </button>
            </section>

            {renderStageBanner()}

            <main
                ref={desktopStageRef}
                className={styles.desktopStage}
                data-testid="desktop-stage"
            >
                <div className={styles.desktopWatermark} aria-hidden="true">
                    <span className={styles.desktopWatermarkTitle}>
                        TrendStore // OS
                    </span>
                    <span className={styles.desktopWatermarkSubtitle}>
                        {t(
                            "cyberGame.os.watermarkSubtitle",
                            "Enterprise Workstation"
                        )}
                    </span>
                </div>

                <div
                    className={styles.desktopIcons}
                    data-testid="desktop-icons"
                    aria-label={t(
                        "cyberGame.os.desktopIconsLabel",
                        "Desktop shortcuts"
                    )}
                >
                    {APP_ORDER.map((appId) => {
                        const isLocked = lockedAppSet.has(appId);
                        const badgeCount = appBadges[appId];

                        return (
                            <button
                                key={appId}
                                type="button"
                                className={`${styles.desktopIconButton} ${
                                    isLocked ? styles.desktopIconLocked : ""
                                }`}
                                onClick={() => handleDesktopOpenApp(appId)}
                                aria-disabled={isLocked ? "true" : undefined}
                                title={
                                    isLocked
                                        ? t(
                                              "cyberGame.os.appLocked",
                                              "Locked until MFA setup is complete"
                                          )
                                        : undefined
                                }
                            >
                                <span className={styles.desktopIconTile}>
                                    <AppIcon appId={appId} size={28} />
                                    {isLocked ? (
                                        <span
                                            className={
                                                styles.desktopIconLockedBadge
                                            }
                                            aria-hidden="true"
                                        >
                                            <LockIcon size={11} />
                                        </span>
                                    ) : (
                                        badgeCount > 0 && (
                                            <span
                                                className={
                                                    styles.desktopIconBadge
                                                }
                                                aria-label={`${badgeCount} ${t(
                                                    "cyberGame.os.alertsCount",
                                                    "alerts"
                                                )}`}
                                            >
                                                {badgeCount}
                                            </span>
                                        )
                                    )}
                                </span>
                                <span className={styles.desktopIconLabel}>
                                    {appLabels[appId]}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className={styles.windowsLayer}>
                    {APP_ORDER.map((appId) => {
                        const windowState = windows[appId];
                        if (
                            lockedAppSet.has(appId) ||
                            !windowState.isOpen ||
                            windowState.isMinimized
                        ) {
                            return null;
                        }

                        return (
                            <OsWindow
                                key={appId}
                                windowState={windowState}
                                title={appLabels[appId]}
                                badgeCount={appBadges[appId]}
                                isActive={topActiveAppId === appId}
                                getDesktopBounds={getDesktopBounds}
                                onFocus={handleFocusWindow}
                                onMinimize={handleMinimizeWindow}
                                onToggleMaximize={handleToggleMaximizeWindow}
                                onClose={handleCloseWindow}
                                onMove={handleMoveWindow}
                                onResize={handleResizeWindow}
                            >
                                {renderAppContent(appId)}
                            </OsWindow>
                        );
                    })}
                </div>
            </main>

            <footer className={styles.taskbar} data-testid="os-taskbar">
                <div className={styles.taskbarLeft}>
                    <div
                        className={styles.startMenuWrapper}
                        ref={startMenuContainerRef}
                    >
                        <button
                            type="button"
                            className={styles.startButton}
                            onClick={() =>
                                setIsStartMenuOpen((prev) => !prev)
                            }
                            aria-expanded={isStartMenuOpen}
                            aria-haspopup="menu"
                        >
                            <StartGridIcon size={16} />
                            <span>
                                {t("cyberGame.os.brand", "TrendStore OS")}
                            </span>
                        </button>

                        {isStartMenuOpen && (
                            <div
                                className={styles.startMenu}
                                role="menu"
                                aria-label={t(
                                    "cyberGame.os.startMenu.label",
                                    "TrendStore OS Start Menu"
                                )}
                                data-testid="start-menu"
                            >
                                <div className={styles.startMenuHeader}>
                                    <span>
                                        {t(
                                            "cyberGame.os.startMenu.label",
                                            "TrendStore OS Start Menu"
                                        )}
                                    </span>
                                    <span>
                                        {t("cyberGame.stage.label", "Stage")}{" "}
                                        {session.currentStage} / 6
                                    </span>
                                </div>

                                {APP_ORDER.map((appId) => {
                                    const isLocked = lockedAppSet.has(appId);
                                    const badgeCount = appBadges[appId];

                                    return (
                                        <button
                                            key={appId}
                                            type="button"
                                            role="menuitem"
                                            className={`${styles.startMenuItem} ${
                                                isLocked
                                                    ? styles.startMenuItemLocked
                                                    : ""
                                            }`}
                                            aria-disabled={
                                                isLocked ? "true" : undefined
                                            }
                                            onClick={() =>
                                                handleDesktopOpenApp(appId)
                                            }
                                        >
                                            <span
                                                className={
                                                    styles.startMenuItemLabel
                                                }
                                            >
                                                <AppIcon
                                                    appId={appId}
                                                    size={18}
                                                />
                                                <span>{appLabels[appId]}</span>
                                            </span>
                                            {isLocked ? (
                                                <LockIcon size={13} />
                                            ) : (
                                                badgeCount > 0 && (
                                                    <span
                                                        className={
                                                            styles.appBadge
                                                        }
                                                    >
                                                        {badgeCount}
                                                    </span>
                                                )
                                            )}
                                        </button>
                                    );
                                })}

                                <div className={styles.startMenuDivider} />

                                <button
                                    type="button"
                                    role="menuitem"
                                    className={styles.startMenuItem}
                                    disabled={isResetting}
                                    onClick={() => {
                                        setIsStartMenuOpen(false);
                                        onReset();
                                    }}
                                >
                                    <span>
                                        {t("cyberGame.buttons.reset", "Reset")}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    role="menuitem"
                                    className={styles.startMenuItem}
                                    onClick={() => {
                                        setIsStartMenuOpen(false);
                                        onBackToSafeWeb();
                                    }}
                                >
                                    <span>
                                        {t(
                                            "cyberGame.bar.back",
                                            "Back to SafeWeb"
                                        )}
                                    </span>
                                </button>
                            </div>
                        )}
                    </div>

                    <nav
                        className={styles.taskbarApps}
                        aria-label={t(
                            "cyberGame.os.launcherLabel",
                            "TrendStore OS Applications"
                        )}
                    >
                        {APP_ORDER.map((appId) => {
                            const isLocked = lockedAppSet.has(appId);
                            const win = windows[appId];
                            const isTopActive =
                                !isLocked && topActiveAppId === appId;
                            const badgeCount = appBadges[appId];

                            const buttonClasses = [
                                styles.taskbarAppButton,
                                !isLocked && win.isOpen
                                    ? styles.taskbarAppOpen
                                    : "",
                                isTopActive ? styles.taskbarAppActive : "",
                                !isLocked && win.isOpen && win.isMinimized
                                    ? styles.taskbarAppMinimized
                                    : "",
                                isLocked ? styles.taskbarAppLocked : "",
                            ]
                                .filter(Boolean)
                                .join(" ");

                            return (
                                <button
                                    key={appId}
                                    type="button"
                                    className={buttonClasses}
                                    onClick={() => handleTaskbarAppClick(appId)}
                                    aria-pressed={isTopActive}
                                    aria-disabled={
                                        isLocked ? "true" : undefined
                                    }
                                    title={
                                        isLocked
                                            ? t(
                                                  "cyberGame.os.appLocked",
                                                  "Locked until MFA setup is complete"
                                              )
                                            : undefined
                                    }
                                >
                                    <AppIcon appId={appId} size={18} />
                                    <span className={styles.taskbarAppName}>
                                        {appLabels[appId]}
                                    </span>
                                    {isLocked ? (
                                        <span className={styles.lockedBadge}>
                                            <LockIcon size={12} />
                                        </span>
                                    ) : (
                                        badgeCount > 0 && (
                                            <span
                                                className={styles.appBadge}
                                                aria-label={`${badgeCount} ${t(
                                                    "cyberGame.os.alertsCount",
                                                    "alerts"
                                                )}`}
                                            >
                                                {badgeCount}
                                            </span>
                                        )
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                <div className={styles.systemTray}>
                    <button
                        type="button"
                        className={`${styles.trayButton} ${
                            areTwoWindowsTiled ? styles.trayButtonActive : ""
                        }`}
                        onClick={handleTileSideBySide}
                        aria-pressed={areTwoWindowsTiled}
                    >
                        <TileSideBySideIcon size={15} />
                        <span>
                            {t(
                                "cyberGame.os.tileSideBySide",
                                "Tile Side-by-Side"
                            )}
                        </span>
                    </button>

                    <button
                        type="button"
                        className={`${styles.trayButton} ${
                            openVisibleApps.length === 0
                                ? styles.trayButtonActive
                                : ""
                        }`}
                        onClick={handleShowDesktop}
                        aria-pressed={openVisibleApps.length === 0}
                    >
                        <ShowDesktopIcon size={15} />
                        <span>
                            {t("cyberGame.os.showDesktop", "Show Desktop")}
                        </span>
                    </button>

                    <span className={styles.statusBadge}>
                        {t("cyberGame.stage.label", "Stage")}{" "}
                        {session.currentStage} / 6
                    </span>

                    <span
                        className={styles.statusBadge}
                        aria-label={t(
                            "cyberGame.os.clockLabel",
                            "Virtual clock"
                        )}
                    >
                        {session.virtualTime}
                    </span>

                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        onClick={onReset}
                        disabled={isResetting}
                    >
                        {t("cyberGame.buttons.reset", "Reset")}
                    </PrimaryButton>

                    <button
                        type="button"
                        className={styles.backButton}
                        onClick={onBackToSafeWeb}
                    >
                        <img
                            src={ArrowLeftIcon}
                            alt=""
                            aria-hidden="true"
                            className={styles.backIcon}
                        />
                        <span>
                            {t("cyberGame.bar.back", "Back to SafeWeb")}
                        </span>
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default OsShell;
