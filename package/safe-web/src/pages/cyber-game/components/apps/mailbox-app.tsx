import { useMemo, useState, type FC } from "react";
import { useTranslate } from "@tolgee/react";

import type { TCyberGameStage } from "../../../../types/cyber-game";
import type { TCloudFolderId } from "../../data/cloud-drive.data";
import { CYBER_EMAILS, type ICyberEmail } from "../../data/emails.data";
import styles from "./mailbox-app.module.scss";

export interface IMailBoxAppProps {
    currentStage: TCyberGameStage;
    readEmailIds: ReadonlySet<string>;
    onMarkEmailRead: (emailId: string) => void;
    onOpenCloudDocument: (folderId: TCloudFolderId, docId: string) => void;
}

const MailBoxApp: FC<IMailBoxAppProps> = ({
    currentStage,
    readEmailIds,
    onMarkEmailRead,
    onOpenCloudDocument,
}) => {
    const { t } = useTranslate();

    const visibleEmails = useMemo<ICyberEmail[]>(() => {
        return CYBER_EMAILS.filter((email) => email.unlockStage <= currentStage).sort(
            (a, b) => b.unlockStage - a.unlockStage || b.timestamp.localeCompare(a.timestamp)
        );
    }, [currentStage]);

    const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

    const activeEmail = useMemo<ICyberEmail | null>(() => {
        if (visibleEmails.length === 0) {
            return null;
        }
        return (
            visibleEmails.find((email) => email.id === selectedEmailId) ?? visibleEmails[0]
        );
    }, [selectedEmailId, visibleEmails]);

    const handleSelectEmail = (emailId: string) => {
        setSelectedEmailId(emailId);
        onMarkEmailRead(emailId);
    };

    if (!activeEmail) {
        return (
            <div className={styles.emptyState}>
                {t("cyberGame.os.mailbox.empty", "No messages in your inbox yet.")}
            </div>
        );
    }

    return (
        <div className={styles.mailboxApp} data-testid="mailbox-app">
            <aside className={styles.emailListPane} aria-label={t("cyberGame.os.mailbox.inbox", "Inbox")}>
                <div className={styles.paneHeader}>
                    <span>{t("cyberGame.os.mailbox.inbox", "Inbox")}</span>
                    <span className={styles.countChip}>{visibleEmails.length}</span>
                </div>
                <ul className={styles.emailList}>
                    {visibleEmails.map((email) => {
                        const isActive = email.id === activeEmail.id;
                        const isUnread = !readEmailIds.has(email.id);
                        return (
                            <li key={email.id} className={styles.emailListItem}>
                                <button
                                    type="button"
                                    className={`${styles.emailRowButton} ${
                                        isActive ? styles.emailRowActive : ""
                                    }`}
                                    onClick={() => handleSelectEmail(email.id)}
                                    aria-current={isActive ? "true" : undefined}
                                >
                                    <div className={styles.emailRowTop}>
                                        <span className={styles.senderName}>
                                            {email.fromName}
                                        </span>
                                        <span className={styles.timestamp}>
                                            {email.timestamp}
                                        </span>
                                    </div>
                                    <span className={styles.emailSubjectPreview}>
                                        {email.subject}
                                    </span>
                                    <div className={styles.badgeRow}>
                                        {isUnread && (
                                            <span
                                                className={styles.unreadDot}
                                                aria-label={t(
                                                    "cyberGame.os.mailbox.unread",
                                                    "Unread"
                                                )}
                                            />
                                        )}
                                        {email.priority === "urgent" && (
                                            <span className={styles.urgentBadge}>
                                                {t("cyberGame.os.mailbox.urgent", "Urgent")}
                                            </span>
                                        )}
                                    </div>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </aside>

            <section className={styles.readerPane} aria-label={t("cyberGame.os.mailbox.reader", "Email content")}>
                <header className={styles.readerHeader}>
                    <div className={styles.readerTitleRow}>
                        <h2 className={styles.readerSubject}>{activeEmail.subject}</h2>
                        {activeEmail.priority === "urgent" && (
                            <span className={styles.urgentBadge}>
                                {t("cyberGame.os.mailbox.urgent", "Urgent")}
                            </span>
                        )}
                    </div>
                    <div className={styles.metaGrid}>
                        <div className={styles.metaLine}>
                            <span className={styles.metaLabel}>
                                {t("cyberGame.os.mailbox.from", "From:")}
                            </span>
                            <span>{activeEmail.fromName}</span>
                            <code className={styles.monoAddress}>{activeEmail.fromEmail}</code>
                        </div>
                        <div className={styles.metaLine}>
                            <span className={styles.metaLabel}>
                                {t("cyberGame.os.mailbox.to", "To:")}
                            </span>
                            <span>{activeEmail.to}</span>
                            <span>• {activeEmail.timestamp}</span>
                        </div>
                    </div>
                </header>

                <div className={styles.bodySection}>
                    {activeEmail.body.map((paragraph, index) => (
                        <p key={`${activeEmail.id}-p-${index}`} className={styles.bodyParagraph}>
                            {paragraph}
                        </p>
                    ))}
                </div>

                {activeEmail.attachments && activeEmail.attachments.length > 0 && (
                    <div className={styles.attachmentsBox}>
                        <h3 className={styles.attachmentsTitle}>
                            {t("cyberGame.os.mailbox.attachments", "Attachments & References")}
                        </h3>
                        <div className={styles.attachmentsList}>
                            {activeEmail.attachments.map((attachment) => (
                                <button
                                    key={`${activeEmail.id}-${attachment.driveDocId}`}
                                    type="button"
                                    className={styles.attachmentButton}
                                    onClick={() =>
                                        onOpenCloudDocument(
                                            attachment.driveFolderId,
                                            attachment.driveDocId
                                        )
                                    }
                                >
                                    <span>{attachment.label}</span>
                                    <span>
                                        ({t("cyberGame.os.mailbox.openInDrive", "Open in CloudDrive")})
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
};

export default MailBoxApp;
