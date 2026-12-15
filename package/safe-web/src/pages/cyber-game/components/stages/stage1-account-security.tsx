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
import {
    submitStage1Mfa,
    submitStage1Passphrase,
} from "../../../../helpers/cyber-game.api";
import type {
    ICyberGameMfaSetup,
    ICyberGameSessionState,
} from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage1-account-security.module.scss";

export interface IStage1AccountSecurityProps {
    session: ICyberGameSessionState;
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

const Stage1AccountSecurity: FC<IStage1AccountSecurityProps> = ({
    session,
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [passphrase, setPassphrase] = useState<string>("");
    const [mfaToken, setMfaToken] = useState<string>("");
    const [mfaSetup, setMfaSetup] = useState<ICyberGameMfaSetup | null>(
        session.mfaSetup ?? null
    );
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [copiedSecret, setCopiedSecret] = useState<boolean>(false);

    const activeMfaSetup = mfaSetup ?? session.mfaSetup ?? null;

    const handleOpenPolicyGrid = useCallback(() => {
        osActions.openCloudDoc("security", "security-policy-2026", 2);
        osActions.tileApps("mailbox", "clouddrive");
        setIsOpen(false);
    }, [osActions]);

    const handlePassphraseSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmed = passphrase.trim();
        if (!trimmed) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage1.passphrase.empty",
                    t,
                    "cyberGame.stage1.passphrase.empty"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage1Passphrase(trimmed);
            if (response.mfaSetup) {
                setMfaSetup(response.mfaSetup);
            } else if (response.session.mfaSetup) {
                setMfaSetup(response.session.mfaSetup);
            }
            onSessionUpdate(response.session);

            if (!response.valid) {
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage1.passphrase.invalid"
                    )
                );
                return;
            }

            setPassphrase("");
            setFeedbackMessage(null);
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(
                    errKey,
                    t,
                    "cyberGame.stage1.passphrase.invalid"
                )
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [isSubmitting, onForbiddenError, onSessionUpdate, passphrase, t]);

    const handleMfaSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmed = mfaToken.trim();
        if (!trimmed) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage1.mfa.empty",
                    t,
                    "cyberGame.stage1.mfa.empty"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage1Mfa(trimmed);
            if (!response.valid) {
                onSessionUpdate(response.session);
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage1.mfa.invalid"
                    )
                );
                return;
            }

            setMfaToken("");
            setFeedbackMessage(null);
            setIsOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage1.mfa.successBanner",
                    "Account unlocked! Authenticator MFA is active — full TrendStore OS desktop is now available (10:15)."
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(errKey, t, "cyberGame.stage1.mfa.invalid")
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        isSubmitting,
        mfaToken,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        t,
    ]);

    const handleCopySecret = useCallback(async () => {
        if (!activeMfaSetup?.manualSecret) {
            return;
        }
        try {
            await navigator.clipboard?.writeText(activeMfaSetup.manualSecret);
            setCopiedSecret(true);
        } catch {
            // Clipboard unavailable in restricted context
        }
    }, [activeMfaSetup]);

    const handlePassphraseChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setPassphrase(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handlePassphraseKeyDown = (
        event?: KeyboardEvent<HTMLInputElement>
    ) => {
        if (event?.key === "Enter") {
            void handlePassphraseSubmit();
        }
    };

    const handleMfaChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setMfaToken(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleMfaKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
        if (event?.key === "Enter") {
            void handleMfaSubmit();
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
                {t("cyberGame.stage1.triggerButton", "Unlock Account (09:00)")}
            </PrimaryButton>

            <Popup
                visible={isOpen}
                onClose={() => setIsOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.modalBox}
                ariaLabelledBy="stage1-account-security-title"
            >
                <div
                    className={styles.panelBody}
                    data-testid="stage1-account-security-panel"
                >
                    <div className={styles.headerRow}>
                        <span className={styles.stepBadge}>
                            {session.stage1PasswordSolved
                                ? t(
                                      "cyberGame.stage1.stepMfa",
                                      "Step 2 of 2 — Authenticator MFA"
                                  )
                                : t(
                                      "cyberGame.stage1.stepPassphrase",
                                      "Step 1 of 2 — Paper Cipher"
                                  )}
                        </span>
                        <h2
                            id="stage1-account-security-title"
                            className={styles.title}
                        >
                            {t(
                                "cyberGame.stage1.title",
                                "Account Security Setup"
                            )}
                        </h2>
                    </div>

                    {!session.stage1PasswordSolved ? (
                        <>
                            <p className={styles.instruction}>
                                {t(
                                    "cyberGame.stage1.passphrase.instruction",
                                    "Decode your assigned 4-word passphrase from IT Security's email using the 5x5 Letter Grid on Page 3 of TrendStore_Security_Policy_2026.pdf."
                                )}
                            </p>

                            <div className={styles.quickActionRow}>
                                <button
                                    type="button"
                                    className={styles.quickActionButton}
                                    onClick={handleOpenPolicyGrid}
                                >
                                    {t(
                                        "cyberGame.stage1.passphrase.openPolicyButton",
                                        "Open Policy 5x5 Grid"
                                    )}
                                </button>
                            </div>

                            <label className={styles.inputGroup}>
                                <span className={styles.fieldLabel}>
                                    {t(
                                        "cyberGame.stage1.passphrase.label",
                                        "4-Word Passphrase"
                                    )}
                                </span>
                                <TextInput
                                    name="stage1Passphrase"
                                    value={passphrase}
                                    onChange={handlePassphraseChange}
                                    onKeyDown={handlePassphraseKeyDown}
                                    placeholder={t(
                                        "cyberGame.stage1.passphrase.placeholder",
                                        "word1 word2 word3 word4"
                                    )}
                                    error={Boolean(feedbackMessage)}
                                    disabled={isSubmitting}
                                />
                            </label>

                            {feedbackMessage && (
                                <p className={styles.errorAlert} role="alert">
                                    {feedbackMessage}
                                </p>
                            )}

                            <div className={styles.footerActions}>
                                <PrimaryButton
                                    color="violet"
                                    increaseHorizontalPadding={true}
                                    onClick={() =>
                                        void handlePassphraseSubmit()
                                    }
                                    disabled={isSubmitting}
                                >
                                    {t(
                                        "cyberGame.stage1.passphrase.submitButton",
                                        "Verify Passphrase"
                                    )}
                                </PrimaryButton>
                            </div>
                        </>
                    ) : (
                        <>
                            <p className={styles.instruction}>
                                {t(
                                    "cyberGame.stage1.mfa.instruction",
                                    "Scan this QR code in your authenticator app (Google Authenticator, Authy, Microsoft Authenticator, or Bitwarden) and enter the 6-digit rotating code."
                                )}
                            </p>

                            {activeMfaSetup && (
                                <div className={styles.mfaGrid}>
                                    <div className={styles.qrWrapper}>
                                        <img
                                            src={activeMfaSetup.qrDataUrl}
                                            alt={t(
                                                "cyberGame.stage1.mfa.qrAlt",
                                                "MFA QR code for TrendStore account"
                                            )}
                                            className={styles.qrImage}
                                        />
                                    </div>
                                    <div className={styles.secretBox}>
                                        <span className={styles.fieldLabel}>
                                            {t(
                                                "cyberGame.stage1.mfa.manualKeyLabel",
                                                "Manual Setup Key"
                                            )}
                                        </span>
                                        <code className={styles.secretCode}>
                                            {activeMfaSetup.manualSecret}
                                        </code>
                                        <button
                                            type="button"
                                            className={styles.copyButton}
                                            onClick={() =>
                                                void handleCopySecret()
                                            }
                                        >
                                            {copiedSecret
                                                ? t(
                                                      "cyberGame.stage1.mfa.copiedKey",
                                                      "Copied!"
                                                  )
                                                : t(
                                                      "cyberGame.stage1.mfa.copyKey",
                                                      "Copy Key"
                                                  )}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <label className={styles.inputGroup}>
                                <span className={styles.fieldLabel}>
                                    {t(
                                        "cyberGame.stage1.mfa.label",
                                        "6-Digit Authenticator Code"
                                    )}
                                </span>
                                <TextInput
                                    name="stage1MfaToken"
                                    value={mfaToken}
                                    onChange={handleMfaChange}
                                    onKeyDown={handleMfaKeyDown}
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    placeholder={t(
                                        "cyberGame.stage1.mfa.placeholder",
                                        "Enter 6-digit code"
                                    )}
                                    error={Boolean(feedbackMessage)}
                                    disabled={isSubmitting}
                                />
                            </label>

                            {feedbackMessage && (
                                <p className={styles.errorAlert} role="alert">
                                    {feedbackMessage}
                                </p>
                            )}

                            <div className={styles.footerActions}>
                                <PrimaryButton
                                    color="violet"
                                    increaseHorizontalPadding={true}
                                    onClick={() => void handleMfaSubmit()}
                                    disabled={isSubmitting}
                                >
                                    {t(
                                        "cyberGame.stage1.mfa.submitButton",
                                        "Verify MFA & Unlock Desktop"
                                    )}
                                </PrimaryButton>
                            </div>
                        </>
                    )}
                </div>
            </Popup>
        </>
    );
};

export default Stage1AccountSecurity;
