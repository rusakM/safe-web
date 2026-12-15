import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as Api from "../../src/api/index";
import {
    clearStoredCyberGameToken,
    fetchCyberGameAccessStatus,
    fetchCyberGameSession,
    getCyberGameHeaders,
    getStoredCyberGameToken,
    isCyberGameForbiddenError,
    resetCyberGameSession,
    setStoredCyberGameToken,
    submitStage1Mfa,
    submitStage1Passphrase,
    submitStage2Action,
    submitStage3Correction,
    submitStage4Report,
    submitStage5Incident,
    submitStage6Command,
    verifyCyberGameAccessCode,
} from "../../src/helpers/cyber-game.api";
import {
    CYBER_GAME_ACCESS_HEADER,
    CYBER_GAME_SESSION_STORAGE_KEY,
    type ICyberGameAccessStatus,
    type ICyberGameSessionState,
} from "../../src/types/cyber-game";

describe("cyber-game.api", () => {
    beforeEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it("stores, reads, clears token and builds headers", () => {
        expect(getStoredCyberGameToken()).toBeNull();
        expect(getCyberGameHeaders()).toEqual({});

        setStoredCyberGameToken("token-123");
        expect(sessionStorage.getItem(CYBER_GAME_SESSION_STORAGE_KEY)).toBe("token-123");
        expect(getStoredCyberGameToken()).toBe("token-123");
        expect(getCyberGameHeaders()).toEqual({
            [CYBER_GAME_ACCESS_HEADER]: "token-123",
        });

        clearStoredCyberGameToken();
        expect(getStoredCyberGameToken()).toBeNull();
        expect(getCyberGameHeaders()).toEqual({});
    });

    it("handles sessionStorage errors gracefully", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("denied");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("denied");
        });
        vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
            throw new Error("denied");
        });

        expect(getStoredCyberGameToken()).toBeNull();
        expect(() => setStoredCyberGameToken("abc")).not.toThrow();
        expect(() => clearStoredCyberGameToken()).not.toThrow();
    });

    it("fetches access status with cyber game headers", async () => {
        setStoredCyberGameToken("tok-1");
        const status: ICyberGameAccessStatus = {
            gateEnabled: true,
            menuVisible: true,
            granted: true,
        };
        const getSpy = vi.spyOn(Api, "getData").mockResolvedValue(status);

        const result = await fetchCyberGameAccessStatus();
        expect(result).toEqual(status);
        expect(getSpy).toHaveBeenCalledWith("/api/cyber-game/access", {
            [CYBER_GAME_ACCESS_HEADER]: "tok-1",
        });
    });

    it("verifies access code and stores token on granted response", async () => {
        const sendSpy = vi.spyOn(Api, "sendData").mockResolvedValue({
            granted: true,
            accessToken: "new-token",
        });

        const result = await verifyCyberGameAccessCode("SECRET-123");
        expect(result).toEqual({ granted: true, accessToken: "new-token" });
        expect(sendSpy).toHaveBeenCalledWith(
            "/api/cyber-game/access/verify",
            { code: "SECRET-123" },
            "POST",
            {}
        );
        expect(getStoredCyberGameToken()).toBe("new-token");
    });

    it("fetches and resets cyber game session with headers", async () => {
        setStoredCyberGameToken("tok-2");
        const sessionState: ICyberGameSessionState = {
            currentStage: 1,
            completedStages: [],
            status: "IN_PROGRESS",
            virtualTime: "09:00",
            stage1PasswordSolved: false,
            stage6StartedAt: null,
            stage6RemainingSeconds: null,
            stage6CriticalErrors: 0,
            stage6StepProgress: 0,
            totalErrors: 0,
            resetCount: 0,
            startedAt: "2026-01-01T09:00:00.000Z",
            completedAt: null,
        };

        const getSpy = vi.spyOn(Api, "getData").mockResolvedValue(sessionState);
        const sendSpy = vi.spyOn(Api, "sendData").mockResolvedValue({
            ...sessionState,
            resetCount: 1,
        });

        const fetched = await fetchCyberGameSession();
        expect(fetched).toEqual(sessionState);
        expect(getSpy).toHaveBeenCalledWith("/api/cyber-game/session", {
            [CYBER_GAME_ACCESS_HEADER]: "tok-2",
        });

        const reset = await resetCyberGameSession();
        expect(reset.resetCount).toBe(1);
        expect(sendSpy).toHaveBeenCalledWith(
            "/api/cyber-game/session/reset",
            {},
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-2" }
        );
    });

    it("identifies 403 forbidden errors across response shapes", () => {
        expect(isCyberGameForbiddenError(new Api.AppError("Forbidden", 403))).toBe(true);
        expect(isCyberGameForbiddenError({ httpCode: 403 })).toBe(true);
        expect(isCyberGameForbiddenError({ status: 403 })).toBe(true);
        expect(isCyberGameForbiddenError({ statusCode: 403 })).toBe(true);
        expect(isCyberGameForbiddenError({ response: { status: 403 } })).toBe(true);
        expect(isCyberGameForbiddenError({ httpCode: 500 })).toBe(false);
        expect(isCyberGameForbiddenError(null)).toBe(false);
    });

    it("submits stage 1 passphrase and MFA token with cyber game headers", async () => {
        setStoredCyberGameToken("tok-stage1");
        const baseSession: ICyberGameSessionState = {
            currentStage: 1,
            completedStages: [],
            status: "IN_PROGRESS",
            virtualTime: "09:00",
            stage1PasswordSolved: false,
            stage6StartedAt: null,
            stage6RemainingSeconds: null,
            stage6CriticalErrors: 0,
            stage6StepProgress: 0,
            totalErrors: 0,
            resetCount: 0,
            startedAt: "2026-01-01T09:00:00.000Z",
            completedAt: null,
        };

        const sendSpy = vi
            .spyOn(Api, "sendData")
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage1.passphrase.valid",
                mfaSetup: {
                    otpauthUrl: "otpauth://totp/TrendStore:analyst?secret=ABCD",
                    qrDataUrl: "data:image/png;base64,QR",
                    manualSecret: "ABCD",
                },
                session: { ...baseSession, stage1PasswordSolved: true },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage1.mfa.valid",
                session: {
                    ...baseSession,
                    currentStage: 2,
                    completedStages: [1],
                    virtualTime: "10:15",
                    stage1PasswordSolved: true,
                },
            });

        const passRes = await submitStage1Passphrase("safe guard cloud vault");
        expect(passRes.valid).toBe(true);
        expect(passRes.mfaSetup?.manualSecret).toBe("ABCD");
        expect(sendSpy).toHaveBeenNthCalledWith(
            1,
            "/api/cyber-game/stage/1/passphrase",
            { passphrase: "safe guard cloud vault" },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage1" }
        );

        const mfaRes = await submitStage1Mfa("123456");
        expect(mfaRes.valid).toBe(true);
        expect(mfaRes.session.currentStage).toBe(2);
        expect(sendSpy).toHaveBeenNthCalledWith(
            2,
            "/api/cyber-game/stage/1/mfa",
            { token: "123456" },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage1" }
        );
    });

    it("submits stage 2 action and stage 3 correction with cyber game headers", async () => {
        setStoredCyberGameToken("tok-stage23");
        const sendSpy = vi.spyOn(Api, "sendData").mockResolvedValue({
            valid: true,
            feedbackKey: "ok",
            session: {
                currentStage: 3,
                completedStages: [1, 2],
                status: "IN_PROGRESS",
                virtualTime: "11:45",
                stage1PasswordSolved: true,
                stage6StartedAt: null,
                stage6RemainingSeconds: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: "2026-01-01T09:00:00.000Z",
                completedAt: null,
            },
        });

        await submitStage2Action({ action: "BLOCK", domain: "eco-packag1ng.com" });
        expect(sendSpy).toHaveBeenNthCalledWith(
            1,
            "/api/cyber-game/stage/2/action",
            { action: "BLOCK", domain: "eco-packag1ng.com" },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage23" }
        );

        await submitStage3Correction({
            crapViolations: ["currency", "reliability", "authority", "purpose"],
            originalYear: 2015,
            statementId: "factual_correction_2015",
        });
        expect(sendSpy).toHaveBeenNthCalledWith(
            2,
            "/api/cyber-game/stage/3/correction",
            {
                crapViolations: ["currency", "reliability", "authority", "purpose"],
                originalYear: 2015,
                statementId: "factual_correction_2015",
            },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage23" }
        );
    });

    it("submits stage 4 report, stage 5 incident, and stage 6 command with cyber game headers", async () => {
        setStoredCyberGameToken("tok-stage456");
        const sendSpy = vi.spyOn(Api, "sendData").mockResolvedValue({
            valid: true,
            feedbackKey: "ok",
            session: {
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5, 6],
                status: "COMPLETED",
                virtualTime: "17:00",
                stage1PasswordSolved: true,
                stage6StartedAt: "2026-01-01T16:45:00.000Z",
                stage6RemainingSeconds: 200,
                stage6CriticalErrors: 0,
                stage6StepProgress: 4,
                totalErrors: 0,
                resetCount: 0,
                startedAt: "2026-01-01T09:00:00.000Z",
                completedAt: "2026-01-01T17:00:00.000Z",
            },
        });

        await submitStage4Report({
            category: "exclusion",
            fakeHandle: "@Art_Dirrector",
        });
        expect(sendSpy).toHaveBeenNthCalledWith(
            1,
            "/api/cyber-game/stage/4/report",
            {
                category: "exclusion",
                fakeHandle: "@Art_Dirrector",
            },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage456" }
        );

        await submitStage5Incident({
            tags: ["open_wifi", "mitm", "credential_stuffing"],
            maliciousIp: "198.51.100.73",
        });
        expect(sendSpy).toHaveBeenNthCalledWith(
            2,
            "/api/cyber-game/stage/5/incident",
            {
                tags: ["open_wifi", "mitm", "credential_stuffing"],
                maliciousIp: "198.51.100.73",
            },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage456" }
        );

        const certReport = {
            affectedAsset: "TrendStore Customer DB & Workstations",
            actionsTaken: [
                "Disconnected network",
                "Force-quit malware",
                "Restored clean backups",
            ],
            summary: "Isolated workstation and restored clean backups.",
        };
        await submitStage6Command({
            command: "SEND_CERT_REPORT",
            certReport,
        });
        expect(sendSpy).toHaveBeenNthCalledWith(
            3,
            "/api/cyber-game/stage/6/command",
            {
                command: "SEND_CERT_REPORT",
                certReport,
            },
            "POST",
            { [CYBER_GAME_ACCESS_HEADER]: "tok-stage456" }
        );
    });
});
