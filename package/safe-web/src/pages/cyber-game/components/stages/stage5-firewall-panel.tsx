import {
    useCallback,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useTranslate } from "@tolgee/react";

import Checkbox from "../../../../components/checkbox/checkbox";
import Popup from "../../../../components/popup/popup";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import TextInput from "../../../../components/text-input/text-input";
import { submitStage5Incident } from "../../../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage5-firewall-panel.module.scss";

export interface IStage5FirewallPanelProps {
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

type TIncidentTagId =
    | "open_wifi"
    | "mitm"
    | "credential_stuffing"
    | "sql_injection"
    | "ddos"
    | "ransomware"
    | "phishing"
    | "zero_day";

interface IIncidentTagConfig {
    id: TIncidentTagId;
    labelKey: string;
    labelFallback: string;
}

const INCIDENT_TAGS: readonly IIncidentTagConfig[] = [
    {
        id: "open_wifi",
        labelKey: "cyberGame.stage5.tags.openWifi",
        labelFallback: "Open Wi-Fi",
    },
    {
        id: "mitm",
        labelKey: "cyberGame.stage5.tags.mitm",
        labelFallback: "MITM (Man-in-the-Middle)",
    },
    {
        id: "credential_stuffing",
        labelKey: "cyberGame.stage5.tags.credentialStuffing",
        labelFallback: "Credential Stuffing",
    },
    {
        id: "sql_injection",
        labelKey: "cyberGame.stage5.tags.sqlInjection",
        labelFallback: "SQL Injection",
    },
    {
        id: "ddos",
        labelKey: "cyberGame.stage5.tags.ddos",
        labelFallback: "DDoS",
    },
    {
        id: "ransomware",
        labelKey: "cyberGame.stage5.tags.ransomware",
        labelFallback: "Ransomware",
    },
    {
        id: "phishing",
        labelKey: "cyberGame.stage5.tags.phishing",
        labelFallback: "Phishing",
    },
    {
        id: "zero_day",
        labelKey: "cyberGame.stage5.tags.zeroDay",
        labelFallback: "Zero-Day",
    },
];

const Stage5FirewallPanel: FC<IStage5FirewallPanelProps> = ({
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [selectedTags, setSelectedTags] = useState<TIncidentTagId[]>([]);
    const [maliciousIp, setMaliciousIp] = useState<string>("");
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const handleCompareLogs = useCallback(() => {
        osActions.openCloudDoc("logs", "firewall-auth-logs");
        osActions.tileApps("teamchat", "clouddrive");
        setIsOpen(false);
    }, [osActions]);

    const handleOpenWhitelist = useCallback(() => {
        osActions.openCloudDoc("logs", "corporate-whitelist-ips");
        setIsOpen(false);
    }, [osActions]);

    const handleToggleTag = (tagId: TIncidentTagId) => {
        setSelectedTags((prev) =>
            prev.includes(tagId)
                ? prev.filter((item) => item !== tagId)
                : [...prev, tagId]
        );
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleIpChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setMaliciousIp(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmedIp = maliciousIp.trim();
        if (!trimmedIp) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage5.ipEmpty",
                    t,
                    "cyberGame.stage5.ipEmpty"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage5Incident({
                tags: selectedTags,
                maliciousIp: trimmedIp,
            });

            if (!response.valid) {
                onSessionUpdate(response.session);
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage5.invalidIp"
                    )
                );
                return;
            }

            setFeedbackMessage(null);
            setIsOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage5.successBanner",
                    "Malicious IP blocked and incident escalated! Critical alert triggered at 16:45."
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(errKey, t, "cyberGame.stage5.invalidIp")
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        isSubmitting,
        maliciousIp,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        selectedTags,
        t,
    ]);

    const handleIpKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
        if (event?.key === "Enter") {
            void handleSubmit();
        }
    };

    return (
        <>
            <PrimaryButton
                color="violet"
                onClick={() => {
                    setFeedbackMessage(null);
                    setIsOpen(true);
                }}
            >
                {t(
                    "cyberGame.stage5.triggerButton",
                    "Firewall & Incident Response (15:00)"
                )}
            </PrimaryButton>

            <Popup
                visible={isOpen}
                onClose={() => setIsOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.modalBox}
                ariaLabelledBy="stage5-firewall-panel-title"
            >
                <div
                    className={styles.panelBody}
                    data-testid="stage5-firewall-panel"
                >
                    <div className={styles.headerRow}>
                        <span className={styles.stageBadge}>
                            {t(
                                "cyberGame.stage5.badge",
                                "Stage 5 — Network Breach & Log Correlation"
                            )}
                        </span>
                        <h2
                            id="stage5-firewall-panel-title"
                            className={styles.title}
                        >
                            {t(
                                "cyberGame.stage5.title",
                                "Firewall & Incident Response"
                            )}
                        </h2>
                    </div>

                    <p className={styles.instruction}>
                        {t(
                            "cyberGame.stage5.instruction",
                            "Correlate @CEO_Marcus's travel update in TeamChat with firewall_auth_logs.csv and corporate_whitelist_ips.txt in CloudDrive to tag the attack vectors and block the malicious IP."
                        )}
                    </p>

                    <div className={styles.quickActionRow}>
                        <button
                            type="button"
                            className={styles.quickActionButton}
                            onClick={handleCompareLogs}
                        >
                            {t(
                                "cyberGame.stage5.compareButton",
                                "Compare TeamChat & Firewall Logs"
                            )}
                        </button>
                        <button
                            type="button"
                            className={styles.quickActionButton}
                            onClick={handleOpenWhitelist}
                        >
                            {t(
                                "cyberGame.stage5.openWhitelistButton",
                                "Open Corporate IP Whitelist"
                            )}
                        </button>
                    </div>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage5.tagsHeading",
                                "1. Incident Classification Tags"
                            )}
                        </h3>
                        <div className={styles.tagGrid}>
                            {INCIDENT_TAGS.map((tag) => (
                                <div key={tag.id} className={styles.tagItem}>
                                    <Checkbox
                                        checked={selectedTags.includes(tag.id)}
                                        disabled={isSubmitting}
                                        onChange={() => handleToggleTag(tag.id)}
                                        label={t(tag.labelKey, tag.labelFallback)}
                                    />
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className={styles.sectionCard}>
                        <label className={styles.inputGroup}>
                            <span className={styles.fieldLabel}>
                                {t(
                                    "cyberGame.stage5.ipLabel",
                                    "2. Malicious IP Address"
                                )}
                            </span>
                            <span className={styles.fieldHint}>
                                {t(
                                    "cyberGame.stage5.ipHint",
                                    "Identify the single successful non-whitelisted IP executing DB_EXPORT_START."
                                )}
                            </span>
                            <TextInput
                                name="stage5MaliciousIp"
                                value={maliciousIp}
                                onChange={handleIpChange}
                                onKeyDown={handleIpKeyDown}
                                inputMode="decimal"
                                placeholder={t(
                                    "cyberGame.stage5.ipPlaceholder",
                                    "e.g. 198.51.100.xx"
                                )}
                                error={Boolean(feedbackMessage)}
                                disabled={isSubmitting}
                            />
                        </label>
                    </section>

                    {feedbackMessage && (
                        <p className={styles.errorAlert} role="alert">
                            {feedbackMessage}
                        </p>
                    )}

                    <div className={styles.footerActions}>
                        <PrimaryButton
                            color="violet"
                            increaseHorizontalPadding={true}
                            onClick={() => void handleSubmit()}
                            disabled={isSubmitting}
                        >
                            {t(
                                "cyberGame.stage5.submitButton",
                                "Block IP & Escalate Incident"
                            )}
                        </PrimaryButton>
                    </div>
                </div>
            </Popup>
        </>
    );
};

export default Stage5FirewallPanel;
