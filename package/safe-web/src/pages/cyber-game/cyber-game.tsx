import { useCallback, useState, type FC } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import CyberGameAccessModal from "../../components/cyber-game-access-modal/cyber-game-access-modal";
import PrimaryButton from "../../components/primary-button/primary-button";
import Spinner from "../../components/spinner/spinner.component";
import { constantsUrls } from "../../helpers/constants";
import type { ICyberGameSessionState } from "../../types/cyber-game";
import CompletionSummary from "./components/completion-summary/completion-summary";
import OsShell from "./components/os-shell/os-shell";
import StageActionRouter from "./components/stages/stage-action-router";
import Stage6Quarantine from "./components/stages/stage6-quarantine";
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
    const [isExploringCompletedDesktop, setIsExploringCompletedDesktop] =
        useState<boolean>(false);

    const handleBackToSafeWeb = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    const handleSessionUpdate = useCallback(
        (nextSession: ICyberGameSessionState) => {
            if (
                nextSession.currentStage === 1 &&
                nextSession.resetCount > (session?.resetCount ?? 0)
            ) {
                setStageBannerMessage(null);
                setIsExploringCompletedDesktop(false);
            }
            setSession(nextSession);
        },
        [session?.resetCount, setSession]
    );

    const handleStageComplete = useCallback(
        (nextSession: ICyberGameSessionState, bannerMessage: string) => {
            setSession(nextSession);
            setStageBannerMessage(bannerMessage);
            if (nextSession.status === "COMPLETED") {
                setIsExploringCompletedDesktop(false);
            }
        },
        [setSession]
    );

    const handleResetClick = useCallback(() => {
        setStageBannerMessage(null);
        setIsExploringCompletedDesktop(false);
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

    if (session.status === "COMPLETED" && !isExploringCompletedDesktop) {
        return (
            <div className={styles.cyberGamePage}>
                <CompletionSummary
                    session={session}
                    isResetting={isResetting}
                    onPlayAgain={handleResetClick}
                    onExploreDesktop={() =>
                        setIsExploringCompletedDesktop(true)
                    }
                    onBackToSafeWeb={handleBackToSafeWeb}
                />
            </div>
        );
    }

    if (session.currentStage === 6 && session.status === "IN_PROGRESS") {
        return (
            <div className={styles.cyberGamePage}>
                <Stage6Quarantine
                    key={`stage6-${session.resetCount}`}
                    session={session}
                    onSessionUpdate={handleSessionUpdate}
                    onStageComplete={handleStageComplete}
                    onBackToSafeWeb={handleBackToSafeWeb}
                    onForbiddenError={handleForbiddenError}
                />
            </div>
        );
    }

    return (
        <div className={styles.cyberGamePage}>
            <OsShell
                session={session}
                onSessionChange={handleSessionUpdate}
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
                        onSessionUpdate={handleSessionUpdate}
                        onStageComplete={handleStageComplete}
                        onViewSummary={() =>
                            setIsExploringCompletedDesktop(false)
                        }
                        onForbiddenError={handleForbiddenError}
                    />
                )}
            />
        </div>
    );
};

export default CyberGame;
