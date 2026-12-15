import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import CyberGame from "../../../src/pages/cyber-game/cyber-game";
import { renderWithProviders } from "../../test-utils";
import * as cyberGameApi from "../../../src/helpers/cyber-game.api";
import {
    CYBER_GAME_SESSION_STORAGE_KEY,
    type ICyberGameSessionState,
} from "../../../src/types/cyber-game";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
    const actual = await vi.importActual<typeof import("react-router-dom")>(
        "react-router-dom"
    );
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

describe("CyberGame Page", () => {
    const mockSession: ICyberGameSessionState = {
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

    beforeEach(() => {
        mockNavigate.mockReset();
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it("should block direct URL access without granted status, show access modal, and redirect to /courses on close", async () => {
        vi.spyOn(cyberGameApi, "fetchCyberGameAccessStatus").mockResolvedValue({
            gateEnabled: true,
            menuVisible: true,
            granted: false,
        });
        const sessionSpy = vi.spyOn(cyberGameApi, "fetchCyberGameSession");

        renderWithProviders(<CyberGame />);

        expect(await screen.findByRole("heading", { name: "Cyber Game" })).toBeInTheDocument();
        expect(sessionSpy).not.toHaveBeenCalled();
        expect(screen.queryByTestId("trendstore-os-shell")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(mockNavigate).toHaveBeenCalledWith("/courses");
    });

    it("should unlock and render TrendStore OS shell after entering a valid access code in the modal", async () => {
        vi.spyOn(cyberGameApi, "fetchCyberGameAccessStatus").mockResolvedValue({
            gateEnabled: true,
            menuVisible: true,
            granted: false,
        });
        vi.spyOn(cyberGameApi, "verifyCyberGameAccessCode").mockResolvedValue({
            granted: true,
            accessToken: "unlocked-token",
        });
        const sessionSpy = vi
            .spyOn(cyberGameApi, "fetchCyberGameSession")
            .mockResolvedValue(mockSession);

        renderWithProviders(<CyberGame />);

        expect(await screen.findByRole("heading", { name: "Cyber Game" })).toBeInTheDocument();

        fireEvent.change(screen.getByPlaceholderText("Access code"), {
            target: { value: "VALID-CODE" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        await waitFor(() => {
            expect(sessionSpy).toHaveBeenCalledTimes(1);
            expect(screen.getByTestId("trendstore-os-shell")).toBeInTheDocument();
            expect(screen.getByText("TrendStore OS")).toBeInTheDocument();
            expect(screen.getByLabelText("Virtual clock")).toHaveTextContent("09:00");
            expect(screen.getByText(/1 \/ 6/)).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: "Unlock Account (09:00)" })
            ).toBeInTheDocument();
            const launcher = screen.getByRole("navigation", {
                name: "TrendStore OS Applications",
            });
            expect(
                launcher.querySelector('[aria-disabled="true"]')
            ).toBeInTheDocument();
        });
    });

    it("should allow immediate access and render OsShell apps when feature flag access status is granted", async () => {
        vi.spyOn(cyberGameApi, "fetchCyberGameAccessStatus").mockResolvedValue({
            gateEnabled: false,
            menuVisible: true,
            granted: true,
        });
        const sessionSpy = vi
            .spyOn(cyberGameApi, "fetchCyberGameSession")
            .mockResolvedValue({
                ...mockSession,
                currentStage: 3,
                virtualTime: "11:45",
            });

        renderWithProviders(<CyberGame />);

        await waitFor(() => {
            expect(sessionSpy).toHaveBeenCalledTimes(1);
            expect(screen.getByTestId("trendstore-os-shell")).toBeInTheDocument();
            expect(screen.getByLabelText("Virtual clock")).toHaveTextContent("11:45");
            expect(screen.getByText(/3 \/ 6/)).toBeInTheDocument();
        });
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        const launcher = screen.getByRole("navigation", {
            name: "TrendStore OS Applications",
        });
        expect(launcher).toHaveTextContent("MailBox");
        expect(launcher).toHaveTextContent("TeamChat");
        expect(launcher).toHaveTextContent("SocialDash");
        expect(launcher).toHaveTextContent("CloudDrive");

        fireEvent.click(screen.getByRole("button", { name: /Back to SafeWeb/i }));
        expect(mockNavigate).toHaveBeenCalledWith("/courses");
    });

    it("should reset session when Reset button is clicked inside OsShell", async () => {
        vi.spyOn(cyberGameApi, "fetchCyberGameAccessStatus").mockResolvedValue({
            gateEnabled: false,
            menuVisible: true,
            granted: true,
        });
        vi.spyOn(cyberGameApi, "fetchCyberGameSession").mockResolvedValue({
            ...mockSession,
            currentStage: 4,
            virtualTime: "13:30",
        });
        const resetSpy = vi
            .spyOn(cyberGameApi, "resetCyberGameSession")
            .mockResolvedValue({
                ...mockSession,
                currentStage: 1,
                virtualTime: "09:00",
                resetCount: 1,
            });

        renderWithProviders(<CyberGame />);

        expect(await screen.findByLabelText("Virtual clock")).toHaveTextContent("13:30");

        fireEvent.click(screen.getByRole("button", { name: "Reset" }));

        await waitFor(() => {
            expect(resetSpy).toHaveBeenCalledTimes(1);
            expect(screen.getByLabelText("Virtual clock")).toHaveTextContent("09:00");
            expect(screen.getByText(/1 \/ 6/)).toBeInTheDocument();
        });
    });

    it("should clear token and show access modal when fetchCyberGameSession throws 403", async () => {
        sessionStorage.setItem(CYBER_GAME_SESSION_STORAGE_KEY, "expired-token");
        vi.spyOn(cyberGameApi, "fetchCyberGameAccessStatus").mockResolvedValue({
            gateEnabled: true,
            menuVisible: true,
            granted: true,
        });
        vi.spyOn(cyberGameApi, "fetchCyberGameSession").mockRejectedValue({
            httpCode: 403,
        });

        renderWithProviders(<CyberGame />);

        expect(await screen.findByRole("heading", { name: "Cyber Game" })).toBeInTheDocument();
        expect(sessionStorage.getItem(CYBER_GAME_SESSION_STORAGE_KEY)).toBeNull();
    });
});
