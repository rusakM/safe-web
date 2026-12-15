import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction,
} from "react";
import {
    clearStoredCyberGameToken,
    fetchCyberGameAccessStatus,
    fetchCyberGameSession,
    isCyberGameForbiddenError,
    resetCyberGameSession,
} from "../../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../types/cyber-game";

export type TCyberGameGuardState = "checking" | "denied" | "granted";

export interface IUseCyberGameSessionResult {
    guardState: TCyberGameGuardState;
    session: ICyberGameSessionState | null;
    setSession: Dispatch<SetStateAction<ICyberGameSessionState | null>>;
    isLoadingSession: boolean;
    hasSessionError: boolean;
    isResetting: boolean;
    loadSession: () => Promise<void>;
    handleAccessGranted: () => void;
    handleReset: () => Promise<void>;
    handleForbiddenError: (error: unknown) => boolean;
}

/**
 * Manages Cyber Game access verification, session fetching, 403 token cleanup, and resets.
 */
export function useCyberGameSession(): IUseCyberGameSessionResult {
    const isMountedRef = useRef<boolean>(true);

    const [guardState, setGuardState] = useState<TCyberGameGuardState>("checking");
    const [session, setSession] = useState<ICyberGameSessionState | null>(null);
    const [isLoadingSession, setIsLoadingSession] = useState<boolean>(false);
    const [hasSessionError, setHasSessionError] = useState<boolean>(false);
    const [isResetting, setIsResetting] = useState<boolean>(false);

    const handleForbiddenError = useCallback((error: unknown): boolean => {
        if (!isCyberGameForbiddenError(error)) {
            return false;
        }
        clearStoredCyberGameToken();
        setSession(null);
        setGuardState("denied");
        return true;
    }, []);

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

            if (handleForbiddenError(error)) {
                return;
            }

            setHasSessionError(true);
        }
    }, [handleForbiddenError]);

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

            if (handleForbiddenError(error)) {
                return;
            }

            setHasSessionError(true);
        }
    }, [handleForbiddenError, isResetting]);

    return {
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
    };
}
