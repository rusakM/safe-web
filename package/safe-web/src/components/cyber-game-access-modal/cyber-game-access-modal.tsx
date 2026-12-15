import { useCallback, useState, type ChangeEvent, type FC, type KeyboardEvent } from "react";
import { useTranslate } from "@tolgee/react";

import { verifyCyberGameAccessCode } from "../../helpers/cyber-game.api";
import Popup from "../popup/popup";
import PrimaryButton from "../primary-button/primary-button";
import TextInput from "../text-input/text-input";
import styles from "./cyber-game-access-modal.module.scss";

export interface ICyberGameAccessModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const CyberGameAccessModal: FC<ICyberGameAccessModalProps> = ({
    visible,
    onClose,
    onSuccess,
}) => {
    const { t } = useTranslate();
    const [code, setCode] = useState<string>("");
    const [hasError, setHasError] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const resetState = useCallback(() => {
        setCode("");
        setHasError(false);
        setIsSubmitting(false);
    }, []);

    const handleClose = useCallback(() => {
        resetState();
        onClose();
    }, [onClose, resetState]);

    const handleSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmedCode = code.trim();
        if (!trimmedCode) {
            setHasError(true);
            return;
        }

        setIsSubmitting(true);
        setHasError(false);

        try {
            const response = await verifyCyberGameAccessCode(trimmedCode);
            if (response.granted) {
                resetState();
                onSuccess();
                return;
            }
            setHasError(true);
        } catch {
            setHasError(true);
        } finally {
            setIsSubmitting(false);
        }
    }, [code, isSubmitting, onSuccess, resetState]);

    const handleCodeChange = useCallback(
        (event?: ChangeEvent<HTMLInputElement>) => {
            setCode(event?.target.value ?? "");
            if (hasError) {
                setHasError(false);
            }
        },
        [hasError]
    );

    const handleKeyDown = useCallback(
        (event?: KeyboardEvent<HTMLInputElement>) => {
            if (event?.key === "Enter") {
                void handleSubmit();
            }
        },
        [handleSubmit]
    );

    return (
        <Popup
            visible={visible}
            onClose={handleClose}
            showCloseButton={true}
            additionalPopupClasses={styles.modalBox}
            ariaLabelledBy="cyber-game-access-modal-title"
        >
            <div className={styles.content}>
                <h2 id="cyber-game-access-modal-title" className={styles.title}>
                    {t("cyberGame.access.title", "Cyber Game")}
                </h2>
                <p className={styles.description}>
                    {t("cyberGame.access.message", "Enter your access code to continue.")}
                </p>
                <div className={styles.inputWrapper}>
                    <TextInput
                        name="cyberGameAccessCode"
                        value={code}
                        onChange={handleCodeChange}
                        onKeyDown={handleKeyDown}
                        placeholder={t("cyberGame.access.placeholder", "Access code")}
                        error={hasError}
                        disabled={isSubmitting}
                    />
                    {hasError && (
                        <p className={styles.errorMessage} role="alert">
                            {t(
                                "cyberGame.access.error.invalid",
                                "Invalid access code. Please try again."
                            )}
                        </p>
                    )}
                </div>
                <div className={styles.actions}>
                    <PrimaryButton
                        color="violet"
                        increaseHorizontalPadding={true}
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting}
                        additionalClasses={styles.actionButton}
                    >
                        {t("cyberGame.access.buttons.continue", "Continue")}
                    </PrimaryButton>
                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        increaseHorizontalPadding={true}
                        onClick={handleClose}
                        disabled={isSubmitting}
                        additionalClasses={styles.actionButton}
                    >
                        {t("cyberGame.access.buttons.cancel", "Cancel")}
                    </PrimaryButton>
                </div>
            </div>
        </Popup>
    );
};

export default CyberGameAccessModal;
