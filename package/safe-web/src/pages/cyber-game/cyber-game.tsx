import { useCallback, useState, type FC } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import CyberGameAccessModal from "../../components/cyber-game-access-modal/cyber-game-access-modal";
import PrimaryButton from "../../components/primary-button/primary-button";
import Spinner from "../../components/spinner/spinner.component";
import { constantsUrls } from "../../helpers/constants";
import type { ICyberGameSessionState } from "../../types/cyber-game";
import OsShell from "./components/os-shell/os-shell";
import StageActionRouter from "./components/stages/stage-action-router";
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
        handleForbiddenError,
    } = useCyberGameSession();

    const [stageBannerMessage, setStageBannerMessage] = useState<string | null>(
        null
    );

    const handleBackToSafeWeb = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    const handleStageComplete = useCallback(
        (nextSession: ICyberGameSessionState, bannerMessage: string) => {
            setSession(nextSession);
            setStageBannerMessage(bannerMessage);
        },
        [setSession]
    );

    const handleResetClick = useCallback(() => {
        setStageBannerMessage(null);
        void handleReset();
    }, [handleReset]);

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
                onReset={handleResetClick}
                isResetting={isResetting}
                onBackToSafeWeb={handleBackToSafeWeb}
                lockedAppIds={
                    session.currentStage === 1
                        ? ["teamchat", "socialdash"]
                        : []
                }
                stageBannerMessage={stageBannerMessage}
                onDismissStageBanner={() => setStageBannerMessage(null)}
                renderStageActionPanel={(osActions) => (
                    <StageActionRouter
                        session={session}
                        osActions={osActions}
                        onSessionUpdate={setSession}
                        onStageComplete={handleStageComplete}
                        onForbiddenError={handleForbiddenError}
                    />
                )}
            />
        </div>
    );
};

export default CyberGame;
