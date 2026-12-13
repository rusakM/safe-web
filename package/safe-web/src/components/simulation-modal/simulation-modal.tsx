import type { FC } from "react";
import { useTranslate } from "@tolgee/react";

import Popup from "../popup/popup";
import PrimaryButton from "../primary-button/primary-button";
import styles from "./simulation-modal.module.scss";

export interface ISimulationModalProps {
    visible: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

const SimulationModal: FC<ISimulationModalProps> = ({
    visible,
    onClose,
    onConfirm,
}) => {
    const { t } = useTranslate();

    return (
        <Popup
            visible={visible}
            onClose={onClose}
            showCloseButton={true}
            additionalPopupClasses={styles.modalBox}
            ariaLabelledBy="simulation-modal-title"
        >
            <div className={styles.content}>
                <h2 id="simulation-modal-title" className={styles.title}>
                    {t("simulation.modal.title", "Ready to explore the simulation?")}
                </h2>
                <p className={styles.description}>
                    {t(
                        "simulation.modal.description.1",
                        "You're about to enter an interactive simulation where you can explore real-life cybersecurity challenges and discover how your decisions influence their outcomes."
                    )}
                </p>
                <p className={styles.description}>
                    {t(
                        "simulation.modal.description.2",
                        "The simulation will open in a new browser tab. You can return to the SafeWeb platform at any time."
                    )}
                </p>
                <div className={styles.actions}>
                    <PrimaryButton
                        color="violet"
                        increaseHorizontalPadding={true}
                        onClick={onConfirm}
                        additionalClasses={styles.actionButton}
                    >
                        {t("simulation.modal.buttons.start", "Start simulation")}
                    </PrimaryButton>
                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        increaseHorizontalPadding={true}
                        onClick={onClose}
                        additionalClasses={styles.actionButton}
                    >
                        {t("simulation.modal.buttons.cancel", "Cancel")}
                    </PrimaryButton>
                </div>
            </div>
        </Popup>
    );
};

export default SimulationModal;
