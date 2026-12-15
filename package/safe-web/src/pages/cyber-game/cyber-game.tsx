import { useCallback, useEffect, useRef, useState, type FC } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import ArrowLeftIcon from "../../assets/icons/arrow-left.svg";
import CyberGameAccessModal from "../../components/cyber-game-access-modal/cyber-game-access-modal";
import PrimaryButton from "../../components/primary-button/primary-button";
import Spinner from "../../components/spinner/spinner.component";
import { constantsUrls } from "../../helpers/constants";
import {
    clearStoredCyberGameToken,
    fetchCyberGameAccessStatus,
    fetchCyberGameSession,
    isCyberGameForbiddenError,
    resetCyberGameSession,
} from "../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../types/cyber-game";
import styles from "./cyber-game.module.scss";

type TCyberGameGuardState = "checking" | "denied" | "granted";

const CyberGame: FC = () => {
    const { t } = useTranslate();
    const navigate = useNavigate();
    const isMountedRef = useRef<boolean>(true);

    const [guardState, setGuardState] = useState<TCyberGameGuardState>("checking");
    const [session, setSession] = useState<ICyberGameSessionState | null>(null);
    const [isLoadingSession, setIsLoadingSession] = useState<boolean>(false);
    const [hasSessionError, setHasSessionError] = useState<boolean>(false);
    const [isResetting, setIsResetting] = useState<boolean>(false);

    const loadSession = useCallback(async () => {
        setIsLoadingSession(true);
        setHasSessionError(false);

        try {
            const sessionData = await fetchCyberGameSession();
            if (!isMountedRef.current) {
                return;
            }
            setSession(sessionData);
            setIsLoadingSession(false);
        } catch (error) {
            if (!isMountedRef.current) {
                return;
            }
            setIsLoadingSession(false);

            if (isCyberGameForbiddenError(error)) {
                clearStoredCyberGameToken();
                setSession(null);
                setGuardState("denied");
                return;
            }

            setHasSessionError(true);
        }
    }, []);

    useEffect(() => {
        isMountedRef.current = true;

        const verifyAccess = async () => {
            try {
                const status = await fetchCyberGameAccessStatus();
                if (!isMountedRef.current) {
                    return;
                }

                if (!status.granted) {
                    setGuardState("denied");
                    return;
                }

                setGuardState("granted");
                await loadSession();
            } catch {
                if (isMountedRef.current) {
                    setGuardState("denied");
                }
            }
        };

        void verifyAccess();

        return () => {
            isMountedRef.current = false;
        };
    }, [loadSession]);

    const handleBackToSafeWeb = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    const handleAccessGranted = useCallback(() => {
        setGuardState("granted");
        void loadSession();
    }, [loadSession]);

    const handleReset = useCallback(async () => {
        if (isResetting) {
            return;
        }

        setIsResetting(true);
        setHasSessionError(false);

        try {
            const nextSession = await resetCyberGameSession();
            if (!isMountedRef.current) {
                return;
            }
            setSession(nextSession);
            setIsResetting(false);
        } catch (error) {
            if (!isMountedRef.current) {
                return;
            }
            setIsResetting(false);

            if (isCyberGameForbiddenError(error)) {
                clearStoredCyberGameToken();
                setSession(null);
                setGuardState("denied");
                return;
            }

            setHasSessionError(true);
        }
    }, [isResetting]);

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

    return (
        <div className={styles.cyberGamePage}>
            <header className={styles.topBar}>
                <button
                    type="button"
                    className={styles.backButton}
                    onClick={handleBackToSafeWeb}
                >
                    <img
                        src={ArrowLeftIcon}
                        alt=""
                        aria-hidden="true"
                        className={styles.backIcon}
                    />
                    <span>{t("cyberGame.bar.back", "Back to SafeWeb")}</span>
                </button>

                {session && (
                    <div className={styles.statusControls}>
                        <span className={styles.statusBadge} aria-label="Virtual clock">
                            {session.virtualTime}
                        </span>
                        <span className={styles.statusBadge}>
                            {t("cyberGame.stage.label", "Stage")} {session.currentStage} / 6
                        </span>
                        <PrimaryButton
                            color="grey"
                            gradient={true}
                            onClick={() => void handleReset()}
                            disabled={isResetting}
                        >
                            {t("cyberGame.buttons.reset", "Reset")}
                        </PrimaryButton>
                    </div>
                )}
            </header>

            <main className={styles.workspace}>
                <section className={styles.stageCard}>
                    <h1 className={styles.stageTitle}>
                        {t("cyberGame.stage1.placeholderTitle", "Virtual OS Workspace")}
                    </h1>
                    <p className={styles.stageSubtitle}>
                        {t(
                            "cyberGame.stage1.placeholderSubtitle",
                            "Cyber Game session is active and ready for Stage 2."
                        )}
                    </p>
                </section>
            </main>
        </div>
    );
};

export default CyberGame;
