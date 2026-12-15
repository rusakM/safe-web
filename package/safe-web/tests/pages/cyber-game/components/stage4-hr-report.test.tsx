import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import Stage4HrReport from "../../../../src/pages/cyber-game/components/stages/stage4-hr-report";
import type { IOsShellActions } from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage4HrReport Component", () => {
    const stage4Session: ICyberGameSessionState = {
        currentStage: 4,
        completedStages: [1, 2, 3],
        status: "IN_PROGRESS",
        virtualTime: "13:30",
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

    it("provides quick button to open TeamChat HR log", () => {
        const osActions = createOsActions();

        renderWithProviders(
            <Stage4HrReport
                osActions={osActions}
                onSessionUpdate={vi.fn()}
                onStageComplete={vi.fn()}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "HR Investigation Report (13:30)",
            })
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Open HR Chat Log" })
        );
        expect(osActions.openApp).toHaveBeenCalledWith("teamchat");
    });

    it("handles wrong category, real @Art_Director handle warning, and completes Stage 4 with Exclusion + @Art_Dirrector", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const stage5Session: ICyberGameSessionState = {
            ...stage4Session,
            currentStage: 5,
            completedStages: [1, 2, 3, 4],
            virtualTime: "15:00",
        };

        const stage4Spy = vi
            .spyOn(cyberGameApi, "submitStage4Report")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage4.feedback.invalidCategory",
                session: { ...stage4Session, totalErrors: 1 },
            })
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage4.feedback.realDirectorHandle",
                session: { ...stage4Session, totalErrors: 2 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage4.feedback.completed",
                session: stage5Session,
            });

        renderWithProviders(
            <Stage4HrReport
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "HR Investigation Report (13:30)",
            })
        );

        // 1. Wrong category (Flaming) + @Art_Dirrector
        fireEvent.click(screen.getByRole("radio", { name: /Flaming/i }));
        const handleInput = screen.getByLabelText(
            /Impersonating \/ Fake Handle/i
        );
        fireEvent.change(handleInput, {
            target: { value: "@Art_Dirrector" },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Send Confidential HR Report" })
        );

        await waitFor(() => {
            expect(stage4Spy).toHaveBeenNthCalledWith(1, {
                category: "flaming",
                fakeHandle: "@Art_Dirrector",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Incorrect cyberbullying category/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // 2. Correct category (Exclusion) + real @Art_Director handle
        fireEvent.click(screen.getByRole("radio", { name: /Exclusion/i }));
        fireEvent.change(handleInput, {
            target: { value: "@Art_Director" },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Send Confidential HR Report" })
        );

        await waitFor(() => {
            expect(stage4Spy).toHaveBeenNthCalledWith(2, {
                category: "exclusion",
                fakeHandle: "@Art_Director",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /real Art Director who was offline on PTO/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // 3. Correct category (Exclusion) + spoofed @Art_Dirrector via Enter key
        fireEvent.change(handleInput, {
            target: { value: "@Art_Dirrector" },
        });
        fireEvent.keyDown(handleInput, { key: "Enter" });

        await waitFor(() => {
            expect(stage4Spy).toHaveBeenNthCalledWith(3, {
                category: "exclusion",
                fakeHandle: "@Art_Dirrector",
            });
            expect(onStageComplete).toHaveBeenCalledWith(
                stage5Session,
                expect.stringContaining("15:00")
            );
        });
    });
});
