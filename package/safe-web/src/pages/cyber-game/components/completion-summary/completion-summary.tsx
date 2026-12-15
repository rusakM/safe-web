import type { FC } from "react";
import { useTranslate } from "@tolgee/react";

import PrimaryButton from "../../../../components/primary-button/primary-button";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import styles from "./completion-summary.module.scss";

export interface ICompletionSummaryProps {
    session: ICyberGameSessionState;
    isResetting: boolean;
    onPlayAgain: () => void;
    onExploreDesktop: () => void;
    onBackToSafeWeb: () => void;
}

interface IEducationalTakeaway {
    stage: number;
    titleKey: string;
    titleFallback: string;
    descKey: string;
    descFallback: string;
}

const EDUCATIONAL_TAKEAWAYS: readonly IEducationalTakeaway[] = [
    {
        stage: 1,
        titleKey: "cyberGame.summary.takeaway1.title",
        titleFallback: "High-Entropy Passphrases & App MFA",
        descKey: "cyberGame.summary.takeaway1.desc",
        descFallback:
            "Use long multi-word passphrases and TOTP authenticator apps rather than vulnerable SMS codes.",
    },
    {
        stage: 2,
        titleKey: "cyberGame.summary.takeaway2.title",
        titleFallback: "BEC & Typosquatting Defense",
        descKey: "cyberGame.summary.takeaway2.desc",
        descFallback:
            "Verify every character of a supplier's domain and banking coordinates against archived Finance records before wiring funds.",
    },
    {
        stage: 3,
        titleKey: "cyberGame.summary.takeaway3.title",
        titleFallback: "OSINT & CRAP Verification",
        descKey: "cyberGame.summary.takeaway3.desc",
        descFallback:
            "Combine Reverse Image Search with Currency, Reliability, Authority, and Purpose checks to debunk viral disinformation.",
    },
    {
        stage: 4,
        titleKey: "cyberGame.summary.takeaway4.title",
        titleFallback: "Workplace Cyberbullying & Impersonation",
        descKey: "cyberGame.summary.takeaway4.desc",
        descFallback:
            "Recognize non-profane exclusion patterns and look-alike handle spoofing that automated word filters miss.",
    },
    {
        stage: 5,
        titleKey: "cyberGame.summary.takeaway5.title",
        titleFallback: "Public Wi-Fi, MITM & Log Correlation",
        descKey: "cyberGame.summary.takeaway5.desc",
        descFallback:
            "Never access admin portals over open Wi-Fi without VPN; correlate SIEM alerts and firewall logs against IP allowlists.",
    },
    {
        stage: 6,
        titleKey: "cyberGame.summary.takeaway6.title",
        titleFallback: "Ransomware Containment & CERT Escalation",
        descKey: "cyberGame.summary.takeaway6.desc",
        descFallback:
            "Ignore scareware traps and ransom demands: disconnect the network first, kill malware, restore clean backups, and file a CERT/CSIRT report.",
    },
];

function formatDuration(startedAt: string, completedAt: string | null): string {
    if (!completedAt) {
        return "—";
    }
    const startMs = new Date(startedAt).getTime();
    const endMs = new Date(completedAt).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
        return "—";
    }

    const totalSeconds = Math.floor((endMs - startMs) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
        return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
    }
    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

const CompletionSummary: FC<ICompletionSummaryProps> = ({
    session,
    isResetting,
    onPlayAgain,
    onExploreDesktop,
    onBackToSafeWeb,
}) => {
    const { t } = useTranslate();

    const completedCount =
        session.completedStages.length > 0 ? session.completedStages.length : 6;
    const durationLabel = formatDuration(
        session.startedAt,
        session.completedAt
    );

    return (
        <main
            className={styles.summaryPage}
            data-testid="cyber-game-completion-summary"
        >
            <div className={styles.summaryCard}>
                <header className={styles.header}>
                    <span className={styles.badge}>
                        {t(
                            "cyberGame.summary.badge",
                            "TrendStore Security Operations"
                        )}
                    </span>
                    <h1 className={styles.title}>
                        {t(
                            "cyberGame.summary.title",
                            "17:00 — Cyber-Champion Shift Complete!"
                        )}
                    </h1>
                    <p className={styles.subtitle}>
                        {t(
                            "cyberGame.summary.subtitle",
                            "All 6 security incidents at TrendStore were successfully investigated, contained, and reported before end of shift."
                        )}
                    </p>
                </header>

                <section
                    className={styles.statsGrid}
                    aria-label={t(
                        "cyberGame.summary.statsLabel",
                        "Shift statistics"
                    )}
                >
                    <div className={styles.statCard}>
                        <span className={styles.statLabel}>
                            {t(
                                "cyberGame.summary.stats.stages",
                                "Stages Completed"
                            )}
                        </span>
                        <span
                            className={styles.statValue}
                            data-testid="summary-stat-stages"
                        >
                            {completedCount} / 6
                        </span>
                    </div>

                    <div className={styles.statCard}>
                        <span className={styles.statLabel}>
                            {t("cyberGame.summary.stats.duration", "Duration")}
                        </span>
                        <span
                            className={styles.statValue}
                            data-testid="summary-stat-duration"
                        >
                            {durationLabel}
                        </span>
                    </div>

                    <div className={styles.statCard}>
                        <span className={styles.statLabel}>
                            {t(
                                "cyberGame.summary.stats.errors",
                                "Total Errors"
                            )}
                        </span>
                        <span
                            className={styles.statValue}
                            data-testid="summary-stat-errors"
                        >
                            {session.totalErrors}
                        </span>
                    </div>

                    <div className={styles.statCard}>
                        <span className={styles.statLabel}>
                            {t("cyberGame.summary.stats.resets", "Resets")}
                        </span>
                        <span
                            className={styles.statValue}
                            data-testid="summary-stat-resets"
                        >
                            {session.resetCount}
                        </span>
                    </div>
                </section>

                <section className={styles.takeawaysSection}>
                    <h2 className={styles.sectionHeading}>
                        {t(
                            "cyberGame.summary.takeawaysHeading",
                            "6 Key Cybersecurity Takeaways"
                        )}
                    </h2>
                    <div className={styles.takeawaysGrid}>
                        {EDUCATIONAL_TAKEAWAYS.map((item) => (
                            <article
                                key={item.stage}
                                className={styles.takeawayCard}
                            >
                                <span className={styles.takeawayStage}>
                                    {t("cyberGame.stage.label", "Stage")}{" "}
                                    {item.stage}
                                </span>
                                <h3 className={styles.takeawayTitle}>
                                    {t(item.titleKey, item.titleFallback)}
                                </h3>
                                <p className={styles.takeawayDesc}>
                                    {t(item.descKey, item.descFallback)}
                                </p>
                            </article>
                        ))}
                    </div>
                </section>

                <footer className={styles.actionsRow}>
                    <PrimaryButton
                        color="violet"
                        increaseHorizontalPadding={true}
                        onClick={onPlayAgain}
                        disabled={isResetting}
                    >
                        {t(
                            "cyberGame.summary.playAgain",
                            "Play Again (Reset)"
                        )}
                    </PrimaryButton>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={onExploreDesktop}
                    >
                        {t(
                            "cyberGame.summary.exploreDesktop",
                            "Explore Desktop"
                        )}
                    </button>
                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        increaseHorizontalPadding={true}
                        onClick={onBackToSafeWeb}
                    >
                        {t("cyberGame.bar.back", "Back to SafeWeb")}
                    </PrimaryButton>
                </footer>
            </div>
        </main>
    );
};

export default CompletionSummary;
