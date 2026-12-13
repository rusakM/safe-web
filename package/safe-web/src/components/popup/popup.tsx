import { useEffect, type FC, type MouseEvent, type ReactNode } from "react";

import CloseIcon from "../../assets/icons/close_gradient.svg";
import styles from "./popup.module.scss";

interface IPopup {
    children: ReactNode;
    visible: boolean;
    onClose?: () => void;
    showCloseButton?: boolean;
    additionalPopupClasses?: string;
    ariaLabelledBy?: string;
}

const Popup: FC<IPopup> = ({
    children,
    visible,
    onClose,
    showCloseButton = false,
    additionalPopupClasses,
    ariaLabelledBy,
}) => {
    useEffect(() => {
        if (!visible || !onClose) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [visible, onClose]);

    const handleBackdropClick = (event: MouseEvent<HTMLElement>) => {
        if (event.target === event.currentTarget && onClose) {
            onClose();
        }
    };

    return (
        <aside
            className={`${styles.container}${!visible ? ` ${styles.hidden}` : ""}`}
            aria-hidden={!visible ? true : undefined}
            onClick={handleBackdropClick}
        >
            <div
                className={`${styles.popup}${additionalPopupClasses ? ` ${additionalPopupClasses}` : ""}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={ariaLabelledBy}
            >
                {showCloseButton && onClose && (
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <img src={CloseIcon} alt="" aria-hidden="true" />
                    </button>
                )}
                {children}
            </div>
        </aside>
    );
};

export default Popup;