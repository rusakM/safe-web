import {
    useCallback,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useTranslate } from "@tolgee/react";

import Popup from "../../../../components/popup/popup";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import TextInput from "../../../../components/text-input/text-input";
import { submitStage2Action } from "../../../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage2-invoice-panel.module.scss";

export interface IStage2InvoicePanelProps {
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

const Stage2InvoicePanel: FC<IStage2InvoicePanelProps> = ({
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [domain, setDomain] = useState<string>("");
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const handleCompareInvoices = useCallback(() => {
        osActions.openCloudDoc("finance", "invoice-greenleaf-2026-0419");
        osActions.tileApps("mailbox", "clouddrive");
        setIsOpen(false);
    }, [osActions]);

    const handlePayInvoice = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage2Action({ action: "PAY" });
            onSessionUpdate(response.session);
            setFeedbackMessage(
                resolveStageFeedback(
                    response.feedbackKey,
                    t,
                    "cyberGame.stage2.payWarning"
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(errKey, t, "cyberGame.stage2.payWarning")
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [isSubmitting, onForbiddenError, onSessionUpdate, t]);

    const handleBlockDomain = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmedDomain = domain.trim().toLowerCase();
        if (!trimmedDomain) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage2.domainEmpty",
                    t,
                    "cyberGame.stage2.domainEmpty"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage2Action({
                action: "BLOCK",
                domain: trimmedDomain,
            });

            if (!response.valid) {
                onSessionUpdate(response.session);
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage2.invalidDomain"
                    )
                );
                return;
            }

            setDomain("");
            setFeedbackMessage(null);
            setIsOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage2.successBanner",
                    "Fraudulent domain blocked! Wire transfer prevented — advancing to 11:45."
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(
                    errKey,
                    t,
                    "cyberGame.stage2.invalidDomain"
                )
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        domain,
        isSubmitting,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        t,
    ]);

    const handleDomainChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setDomain(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleDomainKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
        if (event?.key === "Enter") {
            void handleBlockDomain();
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
                    "cyberGame.stage2.triggerButton",
                    "Accounting & Security Action (10:15)"
                )}
            </PrimaryButton>

            <Popup
                visible={isOpen}
                onClose={() => setIsOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.modalBox}
                ariaLabelledBy="stage2-invoice-panel-title"
            >
                <div
                    className={styles.panelBody}
                    data-testid="stage2-invoice-panel"
                >
                    <div className={styles.headerRow}>
                        <span className={styles.stageBadge}>
                            {t(
                                "cyberGame.stage2.badge",
                                "Stage 2 — Supplier Invoice Review"
                            )}
                        </span>
                        <h2
                            id="stage2-invoice-panel-title"
                            className={styles.title}
                        >
                            {t(
                                "cyberGame.stage2.title",
                                "Accounting & Security Action"
                            )}
                        </h2>
                    </div>

                    <p className={styles.instruction}>
                        {t(
                            "cyberGame.stage2.instruction",
                            "Verify the urgent invoice email (#INV-2026-0894) against archived GreenLeaf Eco-Packaging records in CloudDrive before authorizing payment or blocking the sender."
                        )}
                    </p>

                    <div className={styles.quickActionRow}>
                        <button
                            type="button"
                            className={styles.quickActionButton}
                            onClick={handleCompareInvoices}
                        >
                            {t(
                                "cyberGame.stage2.compareButton",
                                "Compare Invoices Side-by-Side"
                            )}
                        </button>
                    </div>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage2.sectionA.title",
                                "Section A — Accounting Payment"
                            )}
                        </h3>
                        <p className={styles.sectionDesc}>
                            {t(
                                "cyberGame.stage2.sectionA.desc",
                                "Approve an immediate same-day wire transfer of $18,450.00 USD to settle the claimed overdue shipment."
                            )}
                        </p>
                        <div className={styles.sectionActions}>
                            <PrimaryButton
                                color="red"
                                increaseHorizontalPadding={true}
                                onClick={() => void handlePayInvoice()}
                                disabled={isSubmitting}
                            >
                                {t(
                                    "cyberGame.stage2.payButton",
                                    "Pay Overdue Invoice ($18,450.00)"
                                )}
                            </PrimaryButton>
                        </div>
                    </section>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage2.sectionB.title",
                                "Section B — Block Sender Domain"
                            )}
                        </h3>
                        <p className={styles.sectionDesc}>
                            {t(
                                "cyberGame.stage2.sectionB.desc",
                                "If the invoice is a Business Email Compromise (BEC) spoofing attempt, enter the fraudulent sender domain below to block it."
                            )}
                        </p>
                        <label className={styles.inputGroup}>
                            <span className={styles.fieldLabel}>
                                {t(
                                    "cyberGame.stage2.domainLabel",
                                    "Fraudulent Sender Domain"
                                )}
                            </span>
                            <TextInput
                                name="stage2Domain"
                                value={domain}
                                onChange={handleDomainChange}
                                onKeyDown={handleDomainKeyDown}
                                placeholder={t(
                                    "cyberGame.stage2.domainPlaceholder",
                                    "e.g. supplier-domain.com"
                                )}
                                error={Boolean(feedbackMessage)}
                                disabled={isSubmitting}
                            />
                        </label>
                        <div className={styles.sectionActions}>
                            <PrimaryButton
                                color="violet"
                                increaseHorizontalPadding={true}
                                onClick={() => void handleBlockDomain()}
                                disabled={isSubmitting}
                            >
                                {t("cyberGame.stage2.blockButton", "Block Domain")}
                            </PrimaryButton>
                        </div>
                    </section>

                    {feedbackMessage && (
                        <p className={styles.warningAlert} role="alert">
                            {feedbackMessage}
                        </p>
                    )}
                </div>
            </Popup>
        </>
    );
};

export default Stage2InvoicePanel;
