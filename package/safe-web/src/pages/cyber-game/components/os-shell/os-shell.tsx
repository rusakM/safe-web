import { useMemo, useState, type FC, type ReactNode } from "react";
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
import styles from "./os-shell.module.scss";

export type TCyberAppId = "mailbox" | "teamchat" | "socialdash" | "clouddrive";

export interface ICloudDriveTarget {
    folderId: TCloudFolderId;
    docId: string;
    requestKey: number;
}

export interface IOsShellProps {
    session: ICyberGameSessionState;
    onSessionChange?: (session: ICyberGameSessionState) => void;
    onReset: () => void;
    isResetting: boolean;
    onBackToSafeWeb: () => void;
    stageActionPanel?: ReactNode;
}

const APP_ORDER: TCyberAppId[] = [
    "mailbox",
    "teamchat",
    "socialdash",
    "clouddrive",
];

const APP_MONOGRAMS: Record<TCyberAppId, string> = {
    mailbox: "MB",
    teamchat: "TC",
    socialdash: "SD",
    clouddrive: "CD",
};

const OsShell: FC<IOsShellProps> = ({
    session,
    onReset,
    isResetting,
    onBackToSafeWeb,
    stageActionPanel,
}) => {
    const { t } = useTranslate();
    const { isDesktop } = useDeviceType();

    const [primaryApp, setPrimaryApp] = useState<TCyberAppId>("mailbox");
    const [secondaryApp, setSecondaryApp] = useState<TCyberAppId>("clouddrive");
    const [isSplitView, setIsSplitView] = useState<boolean>(false);
    const [cloudDriveTarget, setCloudDriveTarget] =
        useState<ICloudDriveTarget | null>(null);

    const [readEmailKeys, setReadEmailKeys] = useState<ReadonlySet<string>>(
        () => new Set()
    );
    const [visitedAppStageKeys, setVisitedAppStageKeys] = useState<
        ReadonlySet<string>
    >(() => new Set());

    const activeSplitMode = isDesktop && isSplitView;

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

        const stageMap: Record<TCyberGameStage, { title: string; desc: string }> = {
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
            mailbox: unreadEmails,
            teamchat: hasNewChat,
            socialdash: hasSocialAlert,
            clouddrive: hasDriveAlert,
        };
    }, [
        readEmailIdsForReset,
        session.currentStage,
        session.resetCount,
        visitedAppStageKeys,
    ]);

    const markAppVisited = (appId: TCyberAppId) => {
        const key = `${session.resetCount}:${session.currentStage}:${appId}`;
        setVisitedAppStageKeys((prev) => {
            if (prev.has(key)) {
                return prev;
            }
            const next = new Set(prev);
            next.add(key);
            return next;
        });
    };

    const handleMarkEmailRead = (emailId: string) => {
        const key = `${session.resetCount}:${emailId}`;
        setReadEmailKeys((prev) => {
            if (prev.has(key)) {
                return prev;
            }
            const next = new Set(prev);
            next.add(key);
            return next;
        });
    };

    const handleLaunchApp = (appId: TCyberAppId) => {
        markAppVisited(appId);

        if (!activeSplitMode) {
            setPrimaryApp(appId);
            return;
        }

        if (appId === primaryApp || appId === secondaryApp) {
            return;
        }

        setPrimaryApp(appId);
    };

    const handleOpenCloudDocument = (
        folderId: TCloudFolderId,
        docId: string
    ) => {
        markAppVisited("clouddrive");
        setCloudDriveTarget((prev) => ({
            folderId,
            docId,
            requestKey: (prev?.requestKey ?? 0) + 1,
        }));

        if (isDesktop) {
            if (primaryApp === "clouddrive") {
                return;
            }
            setSecondaryApp("clouddrive");
            setIsSplitView(true);
            return;
        }

        setPrimaryApp("clouddrive");
    };

    const handleToggleSplitView = () => {
        setIsSplitView((prev) => {
            const next = !prev;
            if (next && secondaryApp === primaryApp) {
                const fallback =
                    APP_ORDER.find((id) => id !== primaryApp) ?? "clouddrive";
                setSecondaryApp(fallback);
            }
            return next;
        });
    };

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
                    />
                );
        }
    };

    const visibleWindows: Array<{ slot: "primary" | "secondary"; appId: TCyberAppId }> =
        activeSplitMode
            ? [
                  { slot: "primary", appId: primaryApp },
                  { slot: "secondary", appId: secondaryApp },
              ]
            : [{ slot: "primary", appId: primaryApp }];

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
                        <span>{t("cyberGame.bar.back", "Back to SafeWeb")}</span>
                    </button>

                    <div className={styles.osBrand}>
                        <span className={styles.osStatusDot} aria-hidden="true" />
                        <span>{t("cyberGame.os.brand", "TrendStore OS")}</span>
                    </div>
                </div>

                <div className={styles.topBarRight}>
                    <span
                        className={styles.statusBadge}
                        aria-label={t("cyberGame.os.clockLabel", "Virtual clock")}
                    >
                        {session.virtualTime}
                    </span>

                    <span className={styles.statusBadge}>
                        {t("cyberGame.stage.label", "Stage")} {session.currentStage} / 6
                    </span>

                    {isDesktop && (
                        <button
                            type="button"
                            className={`${styles.splitToggleButton} ${
                                activeSplitMode ? styles.splitToggleActive : ""
                            }`}
                            onClick={handleToggleSplitView}
                            aria-pressed={activeSplitMode}
                        >
                            {activeSplitMode
                                ? t("cyberGame.os.singleView", "Single View")
                                : t("cyberGame.os.splitView", "Split View")}
                        </button>
                    )}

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
                aria-label={t("cyberGame.os.mission.regionLabel", "Current mission")}
            >
                <div className={styles.missionTextGroup}>
                    <h1 className={styles.missionTitle}>{missionCopy.title}</h1>
                    <p className={styles.missionDesc}>{missionCopy.desc}</p>
                </div>
                {stageActionPanel && (
                    <div className={styles.missionActionSlot}>
                        {stageActionPanel}
                    </div>
                )}
            </section>

            <div className={styles.desktopBody}>
                <nav
                    className={styles.appLauncher}
                    aria-label={t(
                        "cyberGame.os.launcherLabel",
                        "TrendStore OS Applications"
                    )}
                >
                    {APP_ORDER.map((appId) => {
                        const isOpen = activeSplitMode
                            ? primaryApp === appId || secondaryApp === appId
                            : primaryApp === appId;
                        const badgeCount = appBadges[appId];

                        return (
                            <button
                                key={appId}
                                type="button"
                                className={`${styles.launcherButton} ${
                                    isOpen ? styles.launcherButtonActive : ""
                                }`}
                                onClick={() => handleLaunchApp(appId)}
                                aria-pressed={isOpen}
                            >
                                <span className={styles.launcherLabelGroup}>
                                    <span
                                        className={styles.appMonogram}
                                        aria-hidden="true"
                                    >
                                        {APP_MONOGRAMS[appId]}
                                    </span>
                                    <span className={styles.appName}>
                                        {appLabels[appId]}
                                    </span>
                                </span>
                                {badgeCount > 0 && (
                                    <span
                                        className={styles.appBadge}
                                        aria-label={`${badgeCount} ${t(
                                            "cyberGame.os.alertsCount",
                                            "alerts"
                                        )}`}
                                    >
                                        {badgeCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <main
                    className={`${styles.windowsWorkspace} ${
                        activeSplitMode ? styles.windowsWorkspaceSplit : ""
                    }`}
                >
                    {visibleWindows.map(({ slot, appId }) => (
                        <section
                            key={slot}
                            className={styles.appWindow}
                            aria-label={appLabels[appId]}
                            data-testid={`os-window-${slot}`}
                        >
                            <header className={styles.windowTitleBar}>
                                <span className={styles.windowTitle}>
                                    {appLabels[appId]}
                                </span>
                                {activeSplitMode && (
                                    <select
                                        className={styles.windowSwapSelect}
                                        value={appId}
                                        aria-label={t(
                                            "cyberGame.os.switchWindowApp",
                                            "Select application for pane"
                                        )}
                                        onChange={(event) => {
                                            const nextApp = event.target
                                                .value as TCyberAppId;
                                            markAppVisited(nextApp);
                                            if (slot === "primary") {
                                                setPrimaryApp(nextApp);
                                            } else {
                                                setSecondaryApp(nextApp);
                                            }
                                        }}
                                    >
                                        {APP_ORDER.map((optionId) => (
                                            <option key={optionId} value={optionId}>
                                                {appLabels[optionId]}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </header>
                            <div className={styles.windowBody}>
                                {renderAppContent(appId)}
                            </div>
                        </section>
                    ))}
                </main>
            </div>
        </div>
    );
};

export default OsShell;
