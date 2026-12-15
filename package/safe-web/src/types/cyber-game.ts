export const CYBER_GAME_ACCESS_HEADER = "x-cyber-game-token";
export const CYBER_GAME_SESSION_STORAGE_KEY = "cyber_game_access_token";
export const CYBER_GAME_STAGE_6_DURATION_SECONDS = 300;
export const CYBER_GAME_STAGE_6_MAX_CRITICAL_ERRORS = 2;

export type TCyberGameStage = 1 | 2 | 3 | 4 | 5 | 6;
export type TCyberGameStatus = "IN_PROGRESS" | "COMPLETED";
export type TStage2Action = "PAY" | "BLOCK";

export type TStage6Command =
    | "DISCONNECT_NETWORK"
    | "FORCE_QUIT"
    | "RESTORE_BACKUPS"
    | "SEND_CERT_REPORT"
    | "SCAN_AND_FIX"
    | "PAY_RANSOM"
    | "RESTART_PC"
    | "CLOSE_POPUP"
    | "DISABLE_FIREWALL"
    | "CLEAR_LOGS"
    | "FORMAT_DRIVE"
    | "SEND_EMAIL_ALL"
    | "ENABLE_WIFI"
    | "UPDATE_OS"
    | "LOCK_SCREEN"
    | "IGNORE_WARNING";

export const CYBER_GAME_STAGE_TIMES: Record<TCyberGameStage, string> = {
    1: "09:00",
    2: "10:15",
    3: "11:45",
    4: "13:30",
    5: "15:00",
    6: "16:45",
};

export const CYBER_GAME_COMPLETED_TIME = "17:00";

export interface ICyberGameAccessStatus {
    gateEnabled: boolean;
    menuVisible: boolean;
    granted: boolean;
}

export interface ICyberGameVerifyAccessRequest {
    code: string;
}

export interface ICyberGameVerifyAccessResponse {
    granted: boolean;
    accessToken: string;
}

export interface ICyberGameMfaSetup {
    otpauthUrl: string;
    qrDataUrl: string;
    manualSecret: string;
}

export interface ICyberGameSessionState {
    currentStage: TCyberGameStage;
    completedStages: TCyberGameStage[];
    status: TCyberGameStatus;
    virtualTime: string;
    stage1PasswordSolved: boolean;
    stage6StartedAt: string | null;
    stage6RemainingSeconds: number | null;
    stage6CriticalErrors: number;
    stage6StepProgress: number;
    totalErrors: number;
    resetCount: number;
    startedAt: string;
    completedAt: string | null;
    mfaSetup?: ICyberGameMfaSetup | null;
}

export interface IStage1PassphraseRequest {
    passphrase: string;
}

export interface IStage1PassphraseResponse {
    valid: boolean;
    feedbackKey: string;
    mfaSetup?: ICyberGameMfaSetup;
    session: ICyberGameSessionState;
}

export interface IStage1MfaRequest {
    token: string;
}

export interface IStageActionResponse {
    valid: boolean;
    feedbackKey: string;
    session: ICyberGameSessionState;
}

export interface IStage2ActionRequest {
    action: TStage2Action;
    domain?: string;
}

export interface IStage3CorrectionRequest {
    crapViolations: string[];
    originalYear: number;
    statementId: string;
}

export interface IStage4ReportRequest {
    category: string;
    fakeHandle: string;
}

export interface IStage5IncidentRequest {
    tags: string[];
    maliciousIp: string;
}

export interface IStage6CertReport {
    summary: string;
    affectedAsset: string;
    actionsTaken: string[];
}

export interface IStage6CommandRequest {
    command: TStage6Command;
    certReport?: IStage6CertReport;
}

export interface IStage6CommandResponse extends IStageActionResponse {
    criticalError?: boolean;
    triggeredBsod?: boolean;
}
