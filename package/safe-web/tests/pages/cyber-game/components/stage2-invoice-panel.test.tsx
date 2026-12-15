import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import Stage2InvoicePanel from "../../../../src/pages/cyber-game/components/stages/stage2-invoice-panel";
import type { IOsShellActions } from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage2InvoicePanel Component", () => {
    const stage2Session: ICyberGameSessionState = {
        currentStage: 2,
        completedStages: [1],
        status: "IN_PROGRESS",
        virtualTime: "10:15",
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

    it("tiles MailBox and CloudDrive archived invoice when clicking Compare Invoices Side-by-Side", () => {
        const osActions = createOsActions();

        renderWithProviders(
            <Stage2InvoicePanel
                osActions={osActions}
                onSessionUpdate={vi.fn()}
                onStageComplete={vi.fn()}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Accounting & Security Action (10:15)",
            })
        );
        fireEvent.click(
            screen.getByRole("button", {
                name: "Compare Invoices Side-by-Side",
            })
        );

        expect(osActions.openCloudDoc).toHaveBeenCalledWith(
            "finance",
            "invoice-greenleaf-2026-0419"
        );
        expect(osActions.tileApps).toHaveBeenCalledWith(
            "mailbox",
            "clouddrive"
        );
    });

    it("shows social engineering warning on PAY, warns when blocking legit domain, and advances to Stage 3 on eco-packag1ng.com", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const stage3Session: ICyberGameSessionState = {
            ...stage2Session,
            currentStage: 3,
            completedStages: [1, 2],
            virtualTime: "11:45",
        };

        const stage2Spy = vi
            .spyOn(cyberGameApi, "submitStage2Action")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage2.payWarning",
                session: { ...stage2Session, totalErrors: 1 },
            })
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage2.legitDomain",
                session: { ...stage2Session, totalErrors: 2 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage2.blocked",
                session: stage3Session,
            });

        renderWithProviders(
            <Stage2InvoicePanel
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Accounting & Security Action (10:15)",
            })
        );

        // Clicking Pay triggers social engineering educational warning
        fireEvent.click(
            screen.getByRole("button", {
                name: "Pay Overdue Invoice ($18,450.00)",
            })
        );

        await waitFor(() => {
            expect(stage2Spy).toHaveBeenNthCalledWith(1, { action: "PAY" });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Social engineering trap/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // Entering legitimate domain shows specific error
        const domainInput = screen.getByLabelText("Fraudulent Sender Domain");
        fireEvent.change(domainInput, { target: { value: "eco-packaging.com" } });
        fireEvent.click(screen.getByRole("button", { name: "Block Domain" }));

        await waitFor(() => {
            expect(stage2Spy).toHaveBeenNthCalledWith(2, {
                action: "BLOCK",
                domain: "eco-packaging.com",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /eco-packaging\.com is TrendStore's legitimate supplier domain/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // Blocking typosquatted domain completes Stage 2 and advances to Stage 3
        fireEvent.change(domainInput, { target: { value: "eco-packag1ng.com" } });
        fireEvent.keyDown(domainInput, { key: "Enter" });

        await waitFor(() => {
            expect(stage2Spy).toHaveBeenNthCalledWith(3, {
                action: "BLOCK",
                domain: "eco-packag1ng.com",
            });
            expect(onStageComplete).toHaveBeenCalledWith(
                stage3Session,
                expect.stringContaining("11:45")
            );
        });
    });
});
