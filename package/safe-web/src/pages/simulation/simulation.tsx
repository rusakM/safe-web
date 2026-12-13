import {
    Component,
    useCallback,
    useEffect,
    useState,
    type FC,
    type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { useTranslate } from "@tolgee/react";

import ArrowLeftIcon from "../../assets/icons/arrow-left.svg";
import Logo from "../../assets/icons/logo.png";
import PrimaryButton from "../../components/primary-button/primary-button";
import Spinner from "../../components/spinner/spinner.component";
import { constantsUrls } from "../../helpers/constants";
import { resolveAndVerifySimulation } from "../../helpers/simulation.functions";
import type { TSimulationLoadStatus } from "../../types/simulation";
import styles from "./simulation.module.scss";

const CROSS_ORIGIN_LOAD_TIMEOUT_MS = 15000;

interface ISimulationErrorStateProps {
    onRetry: () => void;
    onBackToSafeWeb: () => void;
}

const SimulationErrorState: FC<ISimulationErrorStateProps> = ({
    onRetry,
    onBackToSafeWeb,
}) => {
    const { t } = useTranslate();

    return (
        <div className={styles.errorWrapper} role="alert">
            <div className={styles.errorCard}>
                <p className={styles.errorMessage}>
                    {t(
                        "simulation.error.unavailable",
                        "The simulation is temporarily unavailable. Please try again later or return to the SafeWeb platform."
                    )}
                </p>
                <div className={styles.errorActions}>
                    <PrimaryButton
                        color="violet"
                        increaseHorizontalPadding={true}
                        onClick={onRetry}
                        additionalClasses={styles.errorActionButton}
                    >
                        {t("simulation.error.buttons.retry", "Try again")}
                    </PrimaryButton>
                    <PrimaryButton
                        color="grey"
                        gradient={true}
                        increaseHorizontalPadding={true}
                        onClick={onBackToSafeWeb}
                        additionalClasses={styles.errorActionButton}
                    >
                        {t("simulation.bar.back", "Back to SafeWeb")}
                    </PrimaryButton>
                </div>
            </div>
        </div>
    );
};

interface ISimulationErrorBoundaryProps {
    children: ReactNode;
    onBackToSafeWeb: () => void;
}

interface ISimulationErrorBoundaryState {
    hasError: boolean;
}

/**
 * Isolates unexpected rendering failures inside the simulation container
 * so the rest of the SafeWeb platform remains unaffected.
 */
class SimulationErrorBoundary extends Component<
    ISimulationErrorBoundaryProps,
    ISimulationErrorBoundaryState
> {
    public state: ISimulationErrorBoundaryState = { hasError: false };

    public static getDerivedStateFromError(): ISimulationErrorBoundaryState {
        return { hasError: true };
    }

    private handleReset = () => {
        this.setState({ hasError: false });
    };

    public render() {
        if (this.state.hasError) {
            return (
                <SimulationErrorState
                    onRetry={this.handleReset}
                    onBackToSafeWeb={this.props.onBackToSafeWeb}
                />
            );
        }

        return this.props.children;
    }
}

interface ISimulationContentProps {
    onBackToSafeWeb: () => void;
}

const SimulationContent: FC<ISimulationContentProps> = ({ onBackToSafeWeb }) => {
    const { t } = useTranslate();
    const [status, setStatus] = useState<TSimulationLoadStatus>("loading");
    const [resolvedUrl, setResolvedUrl] = useState<string>("");
    const [isCrossOrigin, setIsCrossOrigin] = useState<boolean>(false);
    const [isIframeLoaded, setIsIframeLoaded] = useState<boolean>(false);
    const [attempt, setAttempt] = useState<number>(0);

    useEffect(() => {
        const controller = new AbortController();

        const loadSimulation = async () => {
            try {
                const result = await resolveAndVerifySimulation(controller.signal);
                if (controller.signal.aborted) {
                    return;
                }

                if (!result.available || !result.resolvedUrl) {
                    setStatus("error");
                    return;
                }

                setResolvedUrl(result.resolvedUrl);
                setIsCrossOrigin(result.isCrossOrigin);
                setStatus("ready");
            } catch {
                if (!controller.signal.aborted) {
                    setStatus("error");
                }
            }
        };

        void loadSimulation();

        return () => {
            controller.abort();
        };
    }, [attempt]);

    useEffect(() => {
        if (status !== "ready" || !isCrossOrigin || isIframeLoaded) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setStatus("error");
        }, CROSS_ORIGIN_LOAD_TIMEOUT_MS);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [status, isCrossOrigin, isIframeLoaded]);

    const handleRetry = useCallback(() => {
        setStatus("loading");
        setResolvedUrl("");
        setIsCrossOrigin(false);
        setIsIframeLoaded(false);
        setAttempt((prev) => prev + 1);
    }, []);

    if (status === "error") {
        return (
            <SimulationErrorState
                onRetry={handleRetry}
                onBackToSafeWeb={onBackToSafeWeb}
            />
        );
    }

    return (
        <>
            {(status === "loading" || (status === "ready" && !isIframeLoaded)) && (
                <div className={styles.spinnerOverlay} aria-busy="true">
                    <Spinner />
                </div>
            )}
            {status === "ready" && (
                <iframe
                    key={`${resolvedUrl}-${attempt}`}
                    src={resolvedUrl}
                    title={t("simulation.iframe.title", "Interactive Simulation")}
                    className={styles.simulationFrame}
                    sandbox="allow-scripts"
                    referrerPolicy="no-referrer"
                    allow=""
                    onLoad={() => setIsIframeLoaded(true)}
                    onError={() => setStatus("error")}
                />
            )}
        </>
    );
};

const Simulation: FC = () => {
    const { t } = useTranslate();
    const navigate = useNavigate();

    const handleGoHome = useCallback(() => {
        navigate(constantsUrls.LandingPage.main);
    }, [navigate]);

    const handleBackToSafeWeb = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    return (
        <div className={styles.simulationPage}>
            <header className={styles.topBar}>
                <button
                    type="button"
                    className={styles.logoButton}
                    onClick={handleGoHome}
                    aria-label="SafeWeb Home"
                >
                    <img src={Logo} alt="SafeWeb Logo" className={styles.logo} />
                </button>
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
                    <span>{t("simulation.bar.back", "Back to SafeWeb")}</span>
                </button>
            </header>

            <main className={styles.frameContainer}>
                <SimulationErrorBoundary onBackToSafeWeb={handleBackToSafeWeb}>
                    <SimulationContent onBackToSafeWeb={handleBackToSafeWeb} />
                </SimulationErrorBoundary>
            </main>
        </div>
    );
};

export default Simulation;
