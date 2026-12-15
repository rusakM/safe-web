import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import Stage5FirewallPanel from "../../../../src/pages/cyber-game/components/stages/stage5-firewall-panel";
import type { IOsShellActions } from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage5FirewallPanel Component", () => {
    const stage5Session: ICyberGameSessionState = {
        currentStage: 5,
        completedStages: [1, 2, 3, 4],
        status: "IN_PROGRESS",
        virtualTime: "15:00",
        stage1PasswordSolved: true,
        stage6StartedAt: null,
        stage6RemainingSeconds: null,
        stage6CriticalErrors: 0,
        stage6StepProgress: 0,
        totalErrors: 0,
        resetCount: 0,
        startedAt: "2026-04-20T09:00:00.000Z",
        completedAt: null,
    };

    const createOsActions = (): IOsShellActions => ({
        openApp: vi.fn(),
        openCloudDoc: vi.fn(),
        tileApps: vi.fn(),
    });

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("provides quick actions for comparing TeamChat & Firewall Logs and opening Corporate IP Whitelist", () => {
        const osActions = createOsActions();

        renderWithProviders(
            <Stage5FirewallPanel
                osActions={osActions}
                onSessionUpdate={vi.fn()}
                onStageComplete={vi.fn()}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Firewall & Incident Response (15:00)",
            })
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Compare TeamChat & Firewall Logs",
            })
        );
        expect(osActions.openCloudDoc).toHaveBeenCalledWith(
            "logs",
            "firewall-auth-logs"
        );
        expect(osActions.tileApps).toHaveBeenCalledWith(
            "teamchat",
            "clouddrive"
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Firewall & Incident Response (15:00)",
            })
        );
        fireEvent.click(
            screen.getByRole("button", {
                name: "Open Corporate IP Whitelist",
            })
        );
        expect(osActions.openCloudDoc).toHaveBeenCalledWith(
            "logs",
            "corporate-whitelist-ips"
        );
    });

    it("handles wrong tags, whitelisted IP warning, and completes Stage 5 with 3 tags + 198.51.100.73", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const stage6Session: ICyberGameSessionState = {
            ...stage5Session,
            currentStage: 6,
            completedStages: [1, 2, 3, 4, 5],
            virtualTime: "16:45",
            stage6StartedAt: "2026-04-20T16:45:00.000Z",
            stage6RemainingSeconds: 300,
        };

        const stage5Spy = vi
            .spyOn(cyberGameApi, "submitStage5Incident")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage5.feedback.invalidTags",
                session: { ...stage5Session, totalErrors: 1 },
            })
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage5.feedback.whitelistedIp",
                session: { ...stage5Session, totalErrors: 2 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage5.feedback.completed",
                session: stage6Session,
            });

        renderWithProviders(
            <Stage5FirewallPanel
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Firewall & Incident Response (15:00)",
            })
        );

        const ipInput = screen.getByLabelText(/Malicious IP Address/i);
        expect(ipInput).toHaveAttribute("inputmode", "decimal");

        // 1. Incomplete tags (only Open Wi-Fi)
        fireEvent.click(screen.getByLabelText("Open Wi-Fi"));
        fireEvent.change(ipInput, { target: { value: "198.51.100.73" } });
        fireEvent.click(
            screen.getByRole("button", { name: "Block IP & Escalate Incident" })
        );

        await waitFor(() => {
            expect(stage5Spy).toHaveBeenNthCalledWith(1, {
                tags: ["open_wifi"],
                maliciousIp: "198.51.100.73",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Incomplete incident classification/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // 2. All 3 required tags + whitelisted corporate IP
        fireEvent.click(screen.getByLabelText("MITM (Man-in-the-Middle)"));
        fireEvent.click(screen.getByLabelText("Credential Stuffing"));
        fireEvent.change(ipInput, { target: { value: "192.0.2.10" } });
        fireEvent.click(
            screen.getByRole("button", { name: "Block IP & Escalate Incident" })
        );

        await waitFor(() => {
            expect(stage5Spy).toHaveBeenNthCalledWith(2, {
                tags: ["open_wifi", "mitm", "credential_stuffing"],
                maliciousIp: "192.0.2.10",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /authorized corporate allowlist/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // 3. Correct 3 tags + malicious IP 198.51.100.73 submitted via Enter
        fireEvent.change(ipInput, { target: { value: "198.51.100.73" } });
        fireEvent.keyDown(ipInput, { key: "Enter" });

        await waitFor(() => {
            expect(stage5Spy).toHaveBeenNthCalledWith(3, {
                tags: ["open_wifi", "mitm", "credential_stuffing"],
                maliciousIp: "198.51.100.73",
            });
            expect(onStageComplete).toHaveBeenCalledWith(
                stage6Session,
                expect.stringContaining("16:45")
            );
        });
    });
});
