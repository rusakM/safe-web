import { useCallback, type FC } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import CyberGameAccessModal from "../../components/cyber-game-access-modal/cyber-game-access-modal";
import PrimaryButton from "../../components/primary-button/primary-button";
import Spinner from "../../components/spinner/spinner.component";
import { constantsUrls } from "../../helpers/constants";
import OsShell from "./components/os-shell/os-shell";
import { useCyberGameSession } from "./hooks/use-cyber-game-session";
import styles from "./cyber-game.module.scss";

const CyberGame: FC = () => {
    const { t } = useTranslate();
    const navigate = useNavigate();

    const {
        guardState,
        session,
        setSession,
        isLoadingSession,
        hasSessionError,
        isResetting,
        loadSession,
        handleAccessGranted,
        handleReset,
    } = useCyberGameSession();

    const handleBackToSafeWeb = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    if (guardState === "checking") {
        return (
            <div className={styles.cyberGamePage}>
                <Spinner />
            </div>
        );
    }

    if (guardState === "denied") {
        return (
            <div className={styles.cyberGamePage}>
                <CyberGameAccessModal
                    visible={true}
                    onClose={handleBackToSafeWeb}
                    onSuccess={handleAccessGranted}
                />
            </div>
        );
    }

    if (isLoadingSession && !session) {
        return (
            <div className={styles.cyberGamePage}>
                <Spinner />
            </div>
        );
    }

    if (hasSessionError && !session) {
        return (
            <div className={styles.cyberGamePage}>
                <main className={styles.workspace}>
                    <div className={styles.stageCard} role="alert">
                        <p className={styles.stageSubtitle}>
                            {t(
                                "cyberGame.error.unavailable",
                                "Unable to load the Cyber Game session. Please try again."
                            )}
                        </p>
                        <div className={styles.errorActions}>
                            <PrimaryButton
                                color="violet"
                                increaseHorizontalPadding={true}
                                onClick={() => void loadSession()}
                            >
                                {t("cyberGame.error.buttons.retry", "Try again")}
                            </PrimaryButton>
                            <PrimaryButton
                                color="grey"
                                gradient={true}
                                increaseHorizontalPadding={true}
                                onClick={handleBackToSafeWeb}
                            >
                                {t("cyberGame.bar.back", "Back to SafeWeb")}
                            </PrimaryButton>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    if (!session) {
        return (
            <div className={styles.cyberGamePage}>
                <Spinner />
            </div>
        );
    }

    return (
        <div className={styles.cyberGamePage}>
            <OsShell
                session={session}
                onSessionChange={setSession}
                onReset={() => void handleReset()}
                isResetting={isResetting}
                onBackToSafeWeb={handleBackToSafeWeb}
            />
        </div>
    );
};

export default CyberGame;
