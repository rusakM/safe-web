import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useTranslate } from "@tolgee/react";

import ArrowLeftIcon from "../../../../assets/icons/arrow-left.svg";
import Checkbox from "../../../../components/checkbox/checkbox";
import Popup from "../../../../components/popup/popup";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import TextInput from "../../../../components/text-input/text-input";
import {
    resetCyberGameSession,
    submitStage6Command,
} from "../../../../helpers/cyber-game.api";
import {
    CYBER_GAME_STAGE_6_DURATION_SECONDS,
    CYBER_GAME_STAGE_6_MAX_CRITICAL_ERRORS,
    type ICyberGameSessionState,
    type TStage6Command,
} from "../../../../types/cyber-game";
import {
    CLOUD_DOCUMENTS,
    type TDocBlock,
} from "../../data/cloud-drive.data";
import { LockIcon } from "../os-shell/app-icons";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage6-quarantine.module.scss";

export interface IStage6QuarantineProps {
    session: ICyberGameSessionState;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onBackToSafeWeb: () => void;
    onForbiddenError?: (error: unknown) => boolean;
}

interface IVoltageCommandConfig {
    command: TStage6Command;
    labelKey: string;
    labelFallback: string;
    sequenceIndex?: number;
}

interface ICertActionOption {
    id: string;
    labelKey: string;
    labelFallback: string;
}

interface IBsodState {
    reason: string;
    resetSession: ICyberGameSessionState | null;
}

const VOLTAGE_GRID_COMMANDS: readonly IVoltageCommandConfig[] = [
    {
        command: "RESTART_PC",
        labelKey: "cyberGame.stage6.cmd.restartPc",
        labelFallback: "Restart PC",
    },
    {
        command: "FORCE_QUIT",
        labelKey: "cyberGame.stage6.cmd.forceQuit",
        labelFallback: "Force Quit Process",
        sequenceIndex: 1,
    },
    {
        command: "DISABLE_FIREWALL",
        labelKey: "cyberGame.stage6.cmd.disableFirewall",
        labelFallback: "Disable Firewall",
    },
    {
        command: "ENABLE_WIFI",
        labelKey: "cyberGame.stage6.cmd.enableWifi",
        labelFallback: "Enable Wi-Fi",
    },
    {
        command: "PAY_RANSOM",
        labelKey: "cyberGame.stage6.cmd.payRansom",
        labelFallback: "Pay Ransom",
    },
    {
        command: "DISCONNECT_NETWORK",
        labelKey: "cyberGame.stage6.cmd.disconnectNetwork",
        labelFallback: "Disconnect Network",
        sequenceIndex: 0,
    },
    {
        command: "CLEAR_LOGS",
        labelKey: "cyberGame.stage6.cmd.clearLogs",
        labelFallback: "Clear Logs",
    },
    {
        command: "UPDATE_OS",
        labelKey: "cyberGame.stage6.cmd.updateOs",
        labelFallback: "Update OS",
    },
    {
        command: "CLOSE_POPUP",
        labelKey: "cyberGame.stage6.cmd.closePopup",
        labelFallback: "Close Popup",
    },
    {
        command: "FORMAT_DRIVE",
        labelKey: "cyberGame.stage6.cmd.formatDrive",
        labelFallback: "Format Drive",
    },
    {
        command: "RESTORE_BACKUPS",
        labelKey: "cyberGame.stage6.cmd.restoreBackups",
        labelFallback: "Restore Backups",
        sequenceIndex: 2,
    },
    {
        command: "LOCK_SCREEN",
        labelKey: "cyberGame.stage6.cmd.lockScreen",
        labelFallback: "Lock Screen",
    },
    {
        command: "SCAN_AND_FIX",
        labelKey: "cyberGame.stage6.cmd.scanAndFix",
        labelFallback: "Scan and Fix",
    },
    {
        command: "SEND_EMAIL_ALL",
        labelKey: "cyberGame.stage6.cmd.sendEmailAll",
        labelFallback: "Send Email All",
    },
    {
        command: "IGNORE_WARNING",
        labelKey: "cyberGame.stage6.cmd.ignoreWarning",
        labelFallback: "Ignore Warning",
    },
    {
        command: "SEND_CERT_REPORT",
        labelKey: "cyberGame.stage6.cmd.sendCertReport",
        labelFallback: "Send CERT Report",
        sequenceIndex: 3,
    },
];

const CERT_ACTION_OPTIONS: readonly ICertActionOption[] = [
    {
        id: "Disconnected network",
        labelKey: "cyberGame.stage6.cert.actions.disconnectedNetwork",
        labelFallback: "Disconnected network",
    },
    {
        id: "Force-quit malware",
        labelKey: "cyberGame.stage6.cert.actions.forceQuitMalware",
        labelFallback: "Force-quit malware",
    },
    {
        id: "Restored clean backups",
        labelKey: "cyberGame.stage6.cert.actions.restoredBackups",
        labelFallback: "Restored clean backups",
    },
];

const LOCKED_FILES: readonly string[] = [
    "customers_table.db.locked",
    "Q2_Rebrand_Master.fig.locked",
    "finance_ledger_2026.xlsx.locked",
];

function formatCountdown(totalSeconds: number): string {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(clamped / 60);
    const seconds = clamped % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const Stage6Quarantine: FC<IStage6QuarantineProps> = ({
    session,
    onSessionUpdate,
    onStageComplete,
    onBackToSafeWeb,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
        typeof session.stage6RemainingSeconds === "number"
            ? Math.max(0, session.stage6RemainingSeconds)
            : CYBER_GAME_STAGE_6_DURATION_SECONDS
    );
    const [bsodState, setBsodState] = useState<IBsodState | null>(null);
    const [isRebooting, setIsRebooting] = useState<boolean>(false);

    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [feedbackVariant, setFeedbackVariant] = useState<"error" | "success">(
        "error"
    );
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const [isLegendOpen, setIsLegendOpen] = useState<boolean>(false);
    const [legendPageIndex, setLegendPageIndex] = useState<number>(0);

    const [isCertModalOpen, setIsCertModalOpen] = useState<boolean>(false);
    const [affectedAsset, setAffectedAsset] = useState<string>("");
    const [actionsTaken, setActionsTaken] = useState<string[]>([]);
    const [summary, setSummary] = useState<string>("");
    const [certErrorMessage, setCertErrorMessage] = useState<string | null>(
        null
    );

    const emergencyLegendDoc = useMemo(
        () =>
            CLOUD_DOCUMENTS.find(
                (doc) => doc.id === "emergency-incident-legend"
            ) ?? null,
        []
    );

    const activeBsodReason = useMemo(() => {
        if (bsodState) {
            return bsodState.reason;
        }
        if (remainingSeconds <= 0) {
            return resolveStageFeedback(
                "cyberGame.stage6.feedback.timeoutBsod",
                t,
                "cyberGame.stage6.timeoutBsod"
            );
        }
        return null;
    }, [bsodState, remainingSeconds, t]);

    useEffect(() => {
        if (
            session.status !== "IN_PROGRESS" ||
            activeBsodReason !== null ||
            remainingSeconds <= 0
        ) {
            return;
        }

        const timerId = window.setInterval(() => {
            setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => {
            window.clearInterval(timerId);
        };
    }, [activeBsodReason, remainingSeconds, session.status]);

    const handleCommand = useCallback(
        async (command: TStage6Command) => {
            if (isSubmitting || activeBsodReason !== null) {
                return;
            }

            if (
                command === "SEND_CERT_REPORT" &&
                session.stage6StepProgress === 3
            ) {
                setCertErrorMessage(null);
                setIsCertModalOpen(true);
                return;
            }

            setIsSubmitting(true);
            setFeedbackMessage(null);

            try {
                const response = await submitStage6Command({ command });

                if (response.triggeredBsod) {
                    setIsCertModalOpen(false);
                    setIsLegendOpen(false);
                    setBsodState({
                        reason: resolveStageFeedback(
                            response.feedbackKey,
                            t,
                            "cyberGame.stage6.wrongCommandError"
                        ),
                        resetSession: response.session,
                    });
                    return;
                }

                if (typeof response.session.stage6RemainingSeconds === "number") {
                    setRemainingSeconds(
                        Math.max(0, response.session.stage6RemainingSeconds)
                    );
                }

                onSessionUpdate(response.session);

                if (!response.valid) {
                    setFeedbackVariant("error");
                    setFeedbackMessage(
                        resolveStageFeedback(
                            response.feedbackKey,
                            t,
                            "cyberGame.stage6.wrongCommandError"
                        )
                    );
                    return;
                }

                setFeedbackVariant("success");
                setFeedbackMessage(
                    t(
                        "cyberGame.stage6.stepAccepted",
                        "Containment command executed! Proceed to the next step."
                    )
                );
            } catch (error) {
                if (onForbiddenError?.(error)) {
                    return;
                }
                const errKey = extractStageErrorFeedbackKey(error);
                setFeedbackVariant("error");
                setFeedbackMessage(
                    resolveStageFeedback(
                        errKey,
                        t,
                        "cyberGame.stage6.wrongCommandError"
                    )
                );
            } finally {
                setIsSubmitting(false);
            }
        },
        [
            activeBsodReason,
            isSubmitting,
            onForbiddenError,
            onSessionUpdate,
            session.stage6StepProgress,
            t,
        ]
    );

    const handleToggleCertAction = (actionId: string) => {
        setActionsTaken((prev) =>
            prev.includes(actionId)
                ? prev.filter((item) => item !== actionId)
                : [...prev, actionId]
        );
        if (certErrorMessage) {
            setCertErrorMessage(null);
        }
    };

    const handleCertSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmedAsset = affectedAsset.trim();
        const trimmedSummary = summary.trim();

        if (
            !trimmedAsset ||
            actionsTaken.length < CERT_ACTION_OPTIONS.length ||
            trimmedSummary.length < 10
        ) {
            setCertErrorMessage(
                resolveStageFeedback(
                    "cyberGame.stage6.feedback.incompleteCertReport",
                    t,
                    "cyberGame.stage6.incompleteCertReport"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setCertErrorMessage(null);

        try {
            const response = await submitStage6Command({
                command: "SEND_CERT_REPORT",
                certReport: {
                    affectedAsset: trimmedAsset,
                    actionsTaken,
                    summary: trimmedSummary,
                },
            });

            if (response.triggeredBsod) {
                setIsCertModalOpen(false);
                setBsodState({
                    reason: resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage6.incompleteCertReport"
                    ),
                    resetSession: response.session,
                });
                return;
            }

            if (!response.valid) {
                onSessionUpdate(response.session);
                setCertErrorMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage6.incompleteCertReport"
                    )
                );
                return;
            }

            setIsCertModalOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage6.successBanner",
                    "CERT/CSIRT report transmitted! Ransomware contained — shift complete at 17:00."
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setCertErrorMessage(
                resolveStageFeedback(
                    errKey,
                    t,
                    "cyberGame.stage6.incompleteCertReport"
                )
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        actionsTaken,
        affectedAsset,
        isSubmitting,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        summary,
        t,
    ]);

    const handleAssetKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
        if (event?.key === "Enter") {
            void handleCertSubmit();
        }
    };

    const handleSummaryKeyDown = (
        event: KeyboardEvent<HTMLTextAreaElement>
    ) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            void handleCertSubmit();
        }
    };

    const handleBsodReboot = useCallback(async () => {
        if (isRebooting) {
            return;
        }

        if (
            bsodState?.resetSession &&
            bsodState.resetSession.currentStage === 1
        ) {
            onSessionUpdate(bsodState.resetSession);
            return;
        }

        setIsRebooting(true);
        try {
            const resetSession = await resetCyberGameSession();
            onSessionUpdate(resetSession);
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            onSessionUpdate({
                ...session,
                currentStage: 1,
                completedStages: [],
                status: "IN_PROGRESS",
                virtualTime: "09:00",
                stage1PasswordSolved: false,
                stage6StartedAt: null,
                stage6RemainingSeconds: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: session.resetCount + 1,
            });
        } finally {
            setIsRebooting(false);
        }
    }, [
        bsodState,
        isRebooting,
        onForbiddenError,
        onSessionUpdate,
        session,
    ]);

    const renderLegendBlock = (block: TDocBlock, index: number) => {
        const key = `legend-p${legendPageIndex}-b${index}`;
        switch (block.type) {
            case "heading":
                return (
                    <h4 key={key} className={styles.legendBlockHeading}>
                        {block.text}
                    </h4>
                );
            case "paragraph":
                return (
                    <p key={key} className={styles.legendBlockParagraph}>
                        {block.text}
                    </p>
                );
            case "list":
                return (
                    <ul key={key} className={styles.legendBlockList}>
                        {block.items.map((item, idx) => (
                            <li key={`${key}-item-${idx}`}>{item}</li>
                        ))}
                    </ul>
                );
            case "callout":
                return (
                    <div key={key} className={styles.legendCallout}>
                        <span className={styles.legendCalloutTitle}>
                            {block.title}
                        </span>
                        <p className={styles.legendCalloutText}>{block.text}</p>
                    </div>
                );
            case "keyValueTable":
                return (
                    <div key={key} className={styles.legendTableScroll}>
                        <table className={styles.legendTable}>
                            <thead>
                                <tr>
                                    <th scope="col">{block.headers[0]}</th>
                                    <th scope="col">{block.headers[1]}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {block.rows.map(([colA, colB], rowIdx) => (
                                    <tr key={`${key}-row-${rowIdx}`}>
                                        <td>
                                            <code>{colA}</code>
                                        </td>
                                        <td>{colB}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
            default:
                return null;
        }
    };

    if (activeBsodReason !== null) {
        return (
            <section
                className={styles.bsodScreen}
                data-testid="stage6-bsod-screen"
                role="alertdialog"
                aria-labelledby="bsod-error-code"
            >
                <div className={styles.bsodContainer}>
                    <div className={styles.bsodFace} aria-hidden="true">
                        :(
                    </div>
                    <h1 id="bsod-error-code" className={styles.bsodCode}>
                        CRITICAL_SYSTEM_FAILURE
                    </h1>
                    <p className={styles.bsodSubtitle}>
                        {t(
                            "cyberGame.stage6.bsod.subtitle",
                            "TrendStore OS encountered an unrecoverable ransomware containment failure and had to shut down to protect corporate infrastructure."
                        )}
                    </p>
                    <p className={styles.bsodReason}>{activeBsodReason}</p>
                    <div className={styles.bsodActions}>
                        <PrimaryButton
                            color="white"
                            increaseHorizontalPadding={true}
                            onClick={() => void handleBsodReboot()}
                            disabled={isRebooting}
                        >
                            {t(
                                "cyberGame.stage6.bsod.rebootButton",
                                "Reboot TrendStore OS (Return to 09:00)"
                            )}
                        </PrimaryButton>
                    </div>
                </div>
            </section>
        );
    }

    const totalLegendPages = emergencyLegendDoc?.pages.length ?? 0;
    const safeLegendPageIndex =
        totalLegendPages > 0
            ? Math.min(legendPageIndex, totalLegendPages - 1)
            : 0;
    const activeLegendPage =
        emergencyLegendDoc?.pages[safeLegendPageIndex] ?? null;

    return (
        <div
            className={styles.quarantineShell}
            data-testid="stage6-quarantine"
        >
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

                    <div className={styles.headerBadge}>
                        <span
                            className={styles.pulseDot}
                            aria-hidden="true"
                        />
                        <span>
                            {t(
                                "cyberGame.stage6.headerTitle",
                                "16:45 — SYSTEM QUARANTINE"
                            )}
                        </span>
                    </div>
                </div>

                <div className={styles.topBarRight}>
                    <span
                        className={`${styles.countdownBadge} ${
                            remainingSeconds <= 60
                                ? styles.countdownUrgent
                                : ""
                        }`}
                        data-testid="stage6-countdown"
                        aria-label={t(
                            "cyberGame.stage6.timerLabel",
                            "Containment countdown"
                        )}
                    >
                        {formatCountdown(remainingSeconds)}
                    </span>

                    <span
                        className={styles.errorCounterBadge}
                        data-testid="stage6-critical-errors"
                    >
                        {t("cyberGame.stage6.criticalErrors", "Critical Errors")}
                        : {session.stage6CriticalErrors} /{" "}
                        {CYBER_GAME_STAGE_6_MAX_CRITICAL_ERRORS}
                    </span>

                    <button
                        type="button"
                        className={styles.legendButton}
                        onClick={() => {
                            setLegendPageIndex(0);
                            setIsLegendOpen(true);
                        }}
                    >
                        {t(
                            "cyberGame.stage6.viewLegendButton",
                            "View Emergency Legend (CloudDrive)"
                        )}
                    </button>
                </div>
            </header>

            <main className={styles.workspace}>
                <div className={styles.leftColumn}>
                    <section
                        className={styles.scarewarePopup}
                        aria-label={t(
                            "cyberGame.stage6.scareware.ariaLabel",
                            "Suspicious security warning"
                        )}
                    >
                        <div className={styles.scarewareHeader}>
                            <span className={styles.scarewareTag}>
                                {t(
                                    "cyberGame.stage6.scareware.tag",
                                    "SECURITY WARNING"
                                )}
                            </span>
                        </div>
                        <h2 className={styles.scarewareTitle}>
                            {t(
                                "cyberGame.stage6.scareware.title",
                                "CRITICAL SYSTEM DESTRUCTION DETECTED! Immediate action required!"
                            )}
                        </h2>
                        <p className={styles.scarewareBody}>
                            {t(
                                "cyberGame.stage6.scareware.body",
                                "482 infected sectors detected on TrendStore_Workstation_01! Click below immediately to clean and unlock your drive."
                            )}
                        </p>
                        <button
                            type="button"
                            className={styles.scarewareTrapButton}
                            onClick={() => void handleCommand("SCAN_AND_FIX")}
                            disabled={isSubmitting}
                        >
                            {t(
                                "cyberGame.stage6.scareware.trapButton",
                                "SCAN AND FIX NOW"
                            )}
                        </button>
                    </section>

                    <section className={styles.ransomCard}>
                        <div className={styles.ransomHeader}>
                            <LockIcon size={20} />
                            <h2 className={styles.ransomTitle}>
                                {t(
                                    "cyberGame.stage6.ransom.title",
                                    "TRENDSTORE FILES ENCRYPTED — RANSOM NOTE"
                                )}
                            </h2>
                        </div>

                        <ul className={styles.lockedFileList}>
                            {LOCKED_FILES.map((filename) => (
                                <li
                                    key={filename}
                                    className={styles.lockedFileItem}
                                >
                                    <LockIcon size={14} />
                                    <code>{filename}</code>
                                </li>
                            ))}
                        </ul>

                        <div className={styles.ransomVerse}>
                            <p>
                                {t(
                                    "cyberGame.stage6.ransom.line1Prefix",
                                    "Your "
                                )}
                                <strong>bridge</strong>
                                {t(
                                    "cyberGame.stage6.ransom.line1Suffix",
                                    " to the corporate world is ours..."
                                )}
                            </p>
                            <p>
                                {t(
                                    "cyberGame.stage6.ransom.line2Prefix",
                                    "Every "
                                )}
                                <strong>phantom</strong>
                                {t(
                                    "cyberGame.stage6.ransom.line2Suffix",
                                    " process feeds on your panic..."
                                )}
                            </p>
                            <p>
                                {t(
                                    "cyberGame.stage6.ransom.line3Prefix",
                                    "Forget your "
                                )}
                                <strong>archive</strong>
                                {t(
                                    "cyberGame.stage6.ransom.line3Suffix",
                                    ", all customer data is encrypted..."
                                )}
                            </p>
                            <p>
                                {t(
                                    "cyberGame.stage6.ransom.line4Prefix",
                                    "No "
                                )}
                                <strong>beacon</strong>
                                {t(
                                    "cyberGame.stage6.ransom.line4Suffix",
                                    " will save TrendStore before the clock hits zero..."
                                )}
                            </p>
                        </div>

                        <div className={styles.ransomDemand}>
                            {t(
                                "cyberGame.stage6.ransom.demand",
                                "DEMAND: Transfer 0.85 BTC to wallet bc1qtrendstorelocked99x within 05:00 to receive the decryption key."
                            )}
                        </div>
                    </section>
                </div>

                <section
                    className={styles.consoleSection}
                    aria-label={t(
                        "cyberGame.stage6.grid.heading",
                        "Virtual Voltage Grid — Emergency Response Console"
                    )}
                >
                    <div className={styles.consoleHeader}>
                        <div>
                            <h1 className={styles.consoleTitle}>
                                {t(
                                    "cyberGame.stage6.grid.heading",
                                    "Virtual Voltage Grid — Emergency Response Console"
                                )}
                            </h1>
                            <p className={styles.consoleSubtitle}>
                                {t(
                                    "cyberGame.stage6.grid.subtitle",
                                    "Decode the 4 bold keywords from the ransom note using Emergency_Incident_Response_Legend.pdf and execute commands in exact sequence."
                                )}
                            </p>
                        </div>
                        <span
                            className={styles.progressBadge}
                            data-testid="stage6-step-progress"
                        >
                            {t("cyberGame.stage6.stepLabel", "Step")}{" "}
                            {session.stage6StepProgress} / 4
                        </span>
                    </div>

                    {feedbackMessage && (
                        <div
                            className={
                                feedbackVariant === "success"
                                    ? styles.successAlert
                                    : styles.errorAlert
                            }
                            role="alert"
                        >
                            {feedbackMessage}
                        </div>
                    )}

                    <div
                        className={styles.voltageGrid}
                        data-testid="stage6-voltage-grid"
                    >
                        {VOLTAGE_GRID_COMMANDS.map((item) => {
                            const isCompleted =
                                typeof item.sequenceIndex === "number" &&
                                session.stage6StepProgress > item.sequenceIndex;

                            return (
                                <button
                                    key={item.command}
                                    type="button"
                                    data-command={item.command}
                                    disabled={isSubmitting || isCompleted}
                                    className={`${styles.voltageButton} ${
                                        isCompleted
                                            ? styles.voltageButtonCompleted
                                            : ""
                                    }`}
                                    onClick={() =>
                                        void handleCommand(item.command)
                                    }
                                >
                                    <span className={styles.voltageLabel}>
                                        {t(item.labelKey, item.labelFallback)}
                                    </span>
                                    <span className={styles.voltageCode}>
                                        {item.command}
                                    </span>
                                    {isCompleted && (
                                        <span
                                            className={styles.completedCheck}
                                            aria-label={t(
                                                "cyberGame.stage6.completedStep",
                                                "Completed"
                                            )}
                                        >
                                            ✓
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>
            </main>

            <Popup
                visible={isLegendOpen}
                onClose={() => setIsLegendOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.legendModalBox}
                ariaLabelledBy="stage6-legend-title"
            >
                <div
                    className={styles.legendModalBody}
                    data-testid="stage6-emergency-legend-modal"
                >
                    <div className={styles.modalHeader}>
                        <span className={styles.modalBadge}>
                            {t(
                                "cyberGame.stage6.legend.badge",
                                "CloudDrive — Read-Only Preview"
                            )}
                        </span>
                        <h2
                            id="stage6-legend-title"
                            className={styles.modalTitle}
                        >
                            {emergencyLegendDoc?.filename ??
                                "Emergency_Incident_Response_Legend.pdf"}
                        </h2>
                        {emergencyLegendDoc && (
                            <p className={styles.modalDesc}>
                                {emergencyLegendDoc.summary}
                            </p>
                        )}
                    </div>

                    {totalLegendPages > 0 && (
                        <nav
                            className={styles.legendPageNav}
                            aria-label={t(
                                "cyberGame.os.clouddrive.pageNavigation",
                                "Document pages"
                            )}
                        >
                            <button
                                type="button"
                                className={styles.legendPageButton}
                                onClick={() =>
                                    setLegendPageIndex((prev) =>
                                        Math.max(0, prev - 1)
                                    )
                                }
                                disabled={safeLegendPageIndex === 0}
                            >
                                {t("cyberGame.os.clouddrive.prevPage", "Prev")}
                            </button>
                            <span className={styles.legendPageIndicator}>
                                {t("cyberGame.os.clouddrive.pageWord", "Page")}{" "}
                                {safeLegendPageIndex + 1}{" "}
                                {t("cyberGame.os.clouddrive.ofWord", "of")}{" "}
                                {totalLegendPages}
                            </span>
                            <button
                                type="button"
                                className={styles.legendPageButton}
                                onClick={() =>
                                    setLegendPageIndex((prev) =>
                                        Math.min(totalLegendPages - 1, prev + 1)
                                    )
                                }
                                disabled={
                                    safeLegendPageIndex >= totalLegendPages - 1
                                }
                            >
                                {t("cyberGame.os.clouddrive.nextPage", "Next")}
                            </button>
                        </nav>
                    )}

                    {activeLegendPage && (
                        <article className={styles.legendPageCard}>
                            <h3 className={styles.legendPageTitle}>
                                {activeLegendPage.title}
                            </h3>
                            {activeLegendPage.blocks.map((block, idx) =>
                                renderLegendBlock(block, idx)
                            )}
                        </article>
                    )}
                </div>
            </Popup>

            <Popup
                visible={isCertModalOpen}
                onClose={() => setIsCertModalOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.certModalBox}
                ariaLabelledBy="stage6-cert-title"
            >
                <div
                    className={styles.certModalBody}
                    data-testid="stage6-cert-report-modal"
                >
                    <div className={styles.modalHeader}>
                        <span className={styles.modalBadge}>
                            {t(
                                "cyberGame.stage6.cert.badge",
                                "Step 4 — Final Escalation"
                            )}
                        </span>
                        <h2
                            id="stage6-cert-title"
                            className={styles.modalTitle}
                        >
                            {t(
                                "cyberGame.stage6.cert.title",
                                "CERT/CSIRT Final Incident Report"
                            )}
                        </h2>
                        <p className={styles.modalDesc}>
                            {t(
                                "cyberGame.stage6.cert.desc",
                                "Document the affected asset, containment actions completed, and a concise incident summary (minimum 10 characters) to finalize TrendStore OS recovery."
                            )}
                        </p>
                    </div>

                    <label className={styles.inputGroup}>
                        <span className={styles.fieldLabel}>
                            {t(
                                "cyberGame.stage6.cert.assetLabel",
                                "Affected Asset"
                            )}
                        </span>
                        <TextInput
                            name="stage6AffectedAsset"
                            value={affectedAsset}
                            onChange={(
                                event?: ChangeEvent<HTMLInputElement>
                            ) => {
                                setAffectedAsset(event?.target.value ?? "");
                                if (certErrorMessage) {
                                    setCertErrorMessage(null);
                                }
                            }}
                            onKeyDown={handleAssetKeyDown}
                            placeholder={t(
                                "cyberGame.stage6.cert.assetPlaceholder",
                                "TrendStore Customer DB & Workstations"
                            )}
                            error={Boolean(certErrorMessage)}
                            disabled={isSubmitting}
                        />
                    </label>

                    <div className={styles.certSection}>
                        <span className={styles.fieldLabel}>
                            {t(
                                "cyberGame.stage6.cert.actionsHeading",
                                "Containment Actions Taken"
                            )}
                        </span>
                        <div className={styles.certCheckboxList}>
                            {CERT_ACTION_OPTIONS.map((opt) => (
                                <Checkbox
                                    key={opt.id}
                                    checked={actionsTaken.includes(opt.id)}
                                    disabled={isSubmitting}
                                    onChange={() =>
                                        handleToggleCertAction(opt.id)
                                    }
                                    label={t(opt.labelKey, opt.labelFallback)}
                                />
                            ))}
                        </div>
                    </div>

                    <label className={styles.inputGroup}>
                        <span className={styles.fieldLabel}>
                            {t(
                                "cyberGame.stage6.cert.summaryLabel",
                                "Incident Summary (min. 10 characters)"
                            )}
                        </span>
                        <textarea
                            name="stage6CertSummary"
                            className={styles.summaryTextarea}
                            rows={3}
                            value={summary}
                            onChange={(
                                event: ChangeEvent<HTMLTextAreaElement>
                            ) => {
                                setSummary(event.target.value);
                                if (certErrorMessage) {
                                    setCertErrorMessage(null);
                                }
                            }}
                            onKeyDown={handleSummaryKeyDown}
                            placeholder={t(
                                "cyberGame.stage6.cert.summaryPlaceholder",
                                "Isolated workstation, killed ransomware process, and restored verified clean backups."
                            )}
                            disabled={isSubmitting}
                        />
                    </label>

                    {certErrorMessage && (
                        <p className={styles.errorAlert} role="alert">
                            {certErrorMessage}
                        </p>
                    )}

                    <div className={styles.certFooter}>
                        <PrimaryButton
                            color="violet"
                            increaseHorizontalPadding={true}
                            onClick={() => void handleCertSubmit()}
                            disabled={isSubmitting}
                        >
                            {t(
                                "cyberGame.stage6.cert.submitButton",
                                "Transmit CERT/CSIRT Report"
                            )}
                        </PrimaryButton>
                    </div>
                </div>
            </Popup>
        </div>
    );
};

export default Stage6Quarantine;
