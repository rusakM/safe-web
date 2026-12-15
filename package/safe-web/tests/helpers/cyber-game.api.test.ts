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
});
