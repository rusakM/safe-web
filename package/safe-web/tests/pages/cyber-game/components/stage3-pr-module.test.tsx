import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import Stage3PrModule from "../../../../src/pages/cyber-game/components/stages/stage3-pr-module";
import type { IOsShellActions } from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage3PrModule Component", () => {
    const stage3Session: ICyberGameSessionState = {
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

    it("provides quick actions for SocialDash and evidence photo download", () => {
        const osActions = createOsActions();

        renderWithProviders(
            <Stage3PrModule
                osActions={osActions}
                onSessionUpdate={vi.fn()}
                onStageComplete={vi.fn()}
            />
        );

        fireEvent.click(
            screen.getByRole("button", { name: "PR Crisis Correction (11:45)" })
        );

        const downloadLink = screen.getByRole("link", {
            name: "Download Evidence Photo",
        });
        expect(downloadLink).toHaveAttribute(
            "href",
            "/cdn/assets/cyber_game/river-incident.jpg"
        );
        expect(downloadLink).toHaveAttribute("download", "river-incident.jpg");

        fireEvent.click(
            screen.getByRole("button", { name: "Open SocialDash" })
        );
        expect(osActions.openApp).toHaveBeenCalledWith("socialdash");
    });

    it("shows feedback for incomplete CRAP or wrong year and completes Stage 3 with valid CRAP + 2015 + factual_correction_2015", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const stage4Session: ICyberGameSessionState = {
            ...stage3Session,
            currentStage: 4,
            completedStages: [1, 2, 3],
            virtualTime: "13:30",
        };

        const stage3Spy = vi
            .spyOn(cyberGameApi, "submitStage3Correction")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage3.invalidCrap",
                session: { ...stage3Session, totalErrors: 1 },
            })
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage3.invalidYear",
                session: { ...stage3Session, totalErrors: 2 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage3.valid",
                session: stage4Session,
            });

        renderWithProviders(
            <Stage3PrModule
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", { name: "PR Crisis Correction (11:45)" })
        );

        // Select only Currency and wrong year 2026
        fireEvent.click(screen.getByLabelText(/Currency/i));
        const yearInput = screen.getByLabelText(/Original Photo Year/i);
        expect(yearInput).toHaveAttribute("inputmode", "numeric");
        expect(yearInput).toHaveAttribute("pattern", "[0-9]*");
        fireEvent.change(yearInput, { target: { value: "2026" } });
        fireEvent.click(
            screen.getByRole("button", { name: "Publish Official Correction" })
        );

        await waitFor(() => {
            expect(stage3Spy).toHaveBeenNthCalledWith(1, {
                crapViolations: ["currency"],
                originalYear: 2026,
                statementId: "deny_without_proof",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Incomplete CRAP analysis/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // Check remaining CRAP criteria but keep wrong year 2026
        fireEvent.click(screen.getByLabelText(/Reliability/i));
        fireEvent.click(screen.getByLabelText(/Authority/i));
        fireEvent.click(screen.getByLabelText(/Purpose/i));
        fireEvent.click(
            screen.getByRole("radio", {
                name: /Publish factual correction proving the photo originates from an unrelated chemical disaster/i,
            })
        );
        fireEvent.click(
            screen.getByRole("button", { name: "Publish Official Correction" })
        );

        await waitFor(() => {
            expect(stage3Spy).toHaveBeenNthCalledWith(2, {
                crapViolations: [
                    "currency",
                    "reliability",
                    "authority",
                    "purpose",
                ],
                originalYear: 2026,
                statementId: "factual_correction_2015",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Incorrect original photo year/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // Enter correct year 2015 and submit via Enter
        fireEvent.change(yearInput, { target: { value: "2015" } });
        fireEvent.keyDown(yearInput, { key: "Enter" });

        await waitFor(() => {
            expect(stage3Spy).toHaveBeenNthCalledWith(3, {
                crapViolations: [
                    "currency",
                    "reliability",
                    "authority",
                    "purpose",
                ],
                originalYear: 2015,
                statementId: "factual_correction_2015",
            });
            expect(onStageComplete).toHaveBeenCalledWith(
                stage4Session,
                expect.stringContaining("13:30")
            );
        });
    });
});
