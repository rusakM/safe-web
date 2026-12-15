import * as Api from "../api/index";
import { constantsUrls } from "./constants";
import {
    CYBER_GAME_ACCESS_HEADER,
    CYBER_GAME_SESSION_STORAGE_KEY,
    type ICyberGameAccessStatus,
    type ICyberGameSessionState,
    type ICyberGameVerifyAccessResponse,
    type IStage1PassphraseResponse,
    type IStage2ActionRequest,
    type IStage3CorrectionRequest,
    type IStage4ReportRequest,
    type IStage5IncidentRequest,
    type IStage6CommandRequest,
    type IStage6CommandResponse,
    type IStageActionResponse,
} from "../types/cyber-game";

/**
 * Safely reads the stored Cyber Game access token from sessionStorage.
 */
export function getStoredCyberGameToken(): string | null {
    try {
        return sessionStorage.getItem(CYBER_GAME_SESSION_STORAGE_KEY);
    } catch {
        return null;
    }
}

/**
 * Safely stores the Cyber Game access token in sessionStorage.
 */
export function setStoredCyberGameToken(token: string): void {
    try {
        sessionStorage.setItem(CYBER_GAME_SESSION_STORAGE_KEY, token);
    } catch {
        // Ignore storage errors when sessionStorage is unavailable
    }
}

/**
 * Safely removes the Cyber Game access token from sessionStorage.
 */
export function clearStoredCyberGameToken(): void {
    try {
        sessionStorage.removeItem(CYBER_GAME_SESSION_STORAGE_KEY);
    } catch {
        // Ignore storage errors when sessionStorage is unavailable
    }
}

/**
 * Builds request headers containing the Cyber Game access token if present.
 */
export function getCyberGameHeaders(): Record<string, string> {
    const token = getStoredCyberGameToken();
    if (!token) {
        return {};
    }
    return {
        [CYBER_GAME_ACCESS_HEADER]: token,
    };
}

/**
 * Checks whether an error thrown by the API layer represents HTTP 403 Forbidden.
 */
export function isCyberGameForbiddenError(error: unknown): boolean {
    if (error instanceof Api.AppError) {
        return error.code === 403;
    }
    if (typeof error !== "object" || error === null) {
        return false;
    }

    const candidate = error as Record<string, unknown>;
    if (
        candidate.httpCode === 403 ||
        candidate.status === 403 ||
        candidate.statusCode === 403 ||
        candidate.code === 403
    ) {
        return true;
    }

    if (typeof candidate.response === "object" && candidate.response !== null) {
        const responseObj = candidate.response as Record<string, unknown>;
        return responseObj.status === 403;
    }

    return false;
}

/**
 * Fetches Cyber Game feature flag and current user access status.
 */
export function fetchCyberGameAccessStatus(): Promise<ICyberGameAccessStatus> {
    return Api.getData<ICyberGameAccessStatus>(
        constantsUrls.CyberGame.access,
        getCyberGameHeaders()
    );
}

/**
 * Verifies a Cyber Game access code and persists the returned access token on success.
 */
export async function verifyCyberGameAccessCode(
    code: string
): Promise<ICyberGameVerifyAccessResponse> {
    const response = await Api.sendData<ICyberGameVerifyAccessResponse>(
        constantsUrls.CyberGame.verifyAccess,
        { code },
        "POST",
        getCyberGameHeaders()
    );

    if (response.granted && response.accessToken) {
        setStoredCyberGameToken(response.accessToken);
    }

    return response;
}

/**
 * Fetches the current Cyber Game session state.
 */
export function fetchCyberGameSession(): Promise<ICyberGameSessionState> {
    return Api.getData<ICyberGameSessionState>(
        constantsUrls.CyberGame.session,
        getCyberGameHeaders()
    );
}

/**
 * Resets the current Cyber Game session state.
 */
export function resetCyberGameSession(): Promise<ICyberGameSessionState> {
    return Api.sendData<ICyberGameSessionState>(
        constantsUrls.CyberGame.resetSession,
        {},
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 1 decoded 4-word passphrase for verification and MFA setup provisioning.
 */
export function submitStage1Passphrase(
    passphrase: string
): Promise<IStage1PassphraseResponse> {
    return Api.sendData<IStage1PassphraseResponse>(
        constantsUrls.CyberGame.stage1Passphrase,
        { passphrase },
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 1 6-digit TOTP token to complete MFA enrollment and unlock the desktop.
 */
export function submitStage1Mfa(token: string): Promise<IStageActionResponse> {
    return Api.sendData<IStageActionResponse>(
        constantsUrls.CyberGame.stage1Mfa,
        { token },
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 2 supplier invoice decision (PAY or BLOCK with domain).
 */
export function submitStage2Action(
    payload: IStage2ActionRequest
): Promise<IStageActionResponse> {
    return Api.sendData<IStageActionResponse>(
        constantsUrls.CyberGame.stage2Action,
        payload,
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 3 CRAP test analysis, reverse-image-searched photo year, and PR correction statement.
 */
export function submitStage3Correction(
    payload: IStage3CorrectionRequest
): Promise<IStageActionResponse> {
    return Api.sendData<IStageActionResponse>(
        constantsUrls.CyberGame.stage3Correction,
        payload,
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 4 HR cyberbullying category classification and impersonating handle.
 */
export function submitStage4Report(
    payload: IStage4ReportRequest
): Promise<IStageActionResponse> {
    return Api.sendData<IStageActionResponse>(
        constantsUrls.CyberGame.stage4Report,
        payload,
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 5 incident classification tags and malicious IP address.
 */
export function submitStage5Incident(
    payload: IStage5IncidentRequest
): Promise<IStageActionResponse> {
    return Api.sendData<IStageActionResponse>(
        constantsUrls.CyberGame.stage5Incident,
        payload,
        "POST",
        getCyberGameHeaders()
    );
}

/**
 * Submits Stage 6 quarantine containment command (and optional CERT/CSIRT report).
 */
export function submitStage6Command(
    payload: IStage6CommandRequest
): Promise<IStage6CommandResponse> {
    return Api.sendData<IStage6CommandResponse>(
        constantsUrls.CyberGame.stage6Command,
        payload,
        "POST",
        getCyberGameHeaders()
    );
}
