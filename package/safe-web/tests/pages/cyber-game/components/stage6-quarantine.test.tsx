import { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor, act, within } from "@testing-library/react";

import Stage6Quarantine from "../../../../src/pages/cyber-game/components/stages/stage6-quarantine";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage6Quarantine Component", () => {
    const baseStage6Session: ICyberGameSessionState = {
        currentStage: 6,
        completedStages: [1, 2, 3, 4, 5],
        status: "IN_PROGRESS",
        virtualTime: "16:45",
        stage1PasswordSolved: true,
        stage6StartedAt: "2026-04-20T16:45:00.000Z",
        stage6RemainingSeconds: 300,
        stage6CriticalErrors: 0,
        stage6StepProgress: 0,
        totalErrors: 0,
        resetCount: 0,
        startedAt: "2026-04-20T09:00:00.000Z",
        completedAt: null,
    };

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("renders 16-button Virtual Voltage Grid, ransom note keywords, scareware popup, and 2-page Emergency Legend modal", () => {
        renderWithProviders(
            <Stage6Quarantine
                session={baseStage6Session}
                onSessionUpdate={vi.fn()}
                onStageComplete={vi.fn()}
                onBackToSafeWeb={vi.fn()}
            />
        );

        expect(screen.getByText("16:45 — SYSTEM QUARANTINE")).toBeInTheDocument();
        expect(screen.getByTestId("stage6-countdown")).toHaveTextContent("05:00");
        expect(screen.getByTestId("stage6-critical-errors")).toHaveTextContent(
            "Critical Errors: 0 / 2"
        );
        expect(
            screen.getByText(/CRITICAL SYSTEM DESTRUCTION DETECTED/i)
        ).toBeInTheDocument();
        expect(screen.getByText("bridge")).toBeInTheDocument();
        expect(screen.getByText("phantom")).toBeInTheDocument();
        expect(screen.getByText("archive")).toBeInTheDocument();
        expect(screen.getByText("beacon")).toBeInTheDocument();

        const grid = screen.getByTestId("stage6-voltage-grid");
        expect(within(grid).getAllByRole("button")).toHaveLength(16);

        // Open Emergency Legend modal and paginate between Page 1 and Page 2
        fireEvent.click(
            screen.getByRole("button", {
                name: "View Emergency Legend (CloudDrive)",
            })
        );
        const legendModal = screen.getByTestId("stage6-emergency-legend-modal");
        expect(legendModal).toHaveTextContent(
            "Emergency_Incident_Response_Legend.pdf"
        );
        expect(legendModal).toHaveTextContent("Page 1 of 2");
        expect(legendModal).toHaveTextContent("DISCONNECT_NETWORK");

        fireEvent.click(within(legendModal).getByRole("button", { name: "Next" }));
        expect(legendModal).toHaveTextContent("Page 2 of 2");
        expect(legendModal).toHaveTextContent(
            "Golden Rules — Never Violate Execution Order"
        );
    });

    it("shows warning on 1st critical error, triggers BSOD on 2nd critical error, and reboots to Stage 1", async () => {
        const onSessionUpdate = vi.fn();
        const resetStage1Session: ICyberGameSessionState = {
            ...baseStage6Session,
            currentStage: 1,
            completedStages: [],
            virtualTime: "09:00",
            stage1PasswordSolved: false,
            stage6StartedAt: null,
            stage6RemainingSeconds: null,
            stage6CriticalErrors: 0,
            stage6StepProgress: 0,
            totalErrors: 0,
            resetCount: 1,
        };

        const commandSpy = vi
            .spyOn(cyberGameApi, "submitStage6Command")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage6.feedback.scarewareError",
                criticalError: true,
                triggeredBsod: false,
                session: {
                    ...baseStage6Session,
                    stage6CriticalErrors: 1,
                    totalErrors: 1,
                },
            })
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage6.feedback.ransomPaymentError",
                criticalError: true,
                triggeredBsod: true,
                session: resetStage1Session,
            });

        const ControlledWrapper = () => {
            const [sess, setSess] =
                useState<ICyberGameSessionState>(baseStage6Session);
            return (
                <Stage6Quarantine
                    session={sess}
                    onSessionUpdate={(next) => {
                        setSess(next);
                        onSessionUpdate(next);
                    }}
                    onStageComplete={vi.fn()}
                    onBackToSafeWeb={vi.fn()}
                />
            );
        };

        renderWithProviders(<ControlledWrapper />);

        // 1st critical error: click SCAN AND FIX NOW trap
        fireEvent.click(
            screen.getByRole("button", { name: "SCAN AND FIX NOW" })
        );

        await waitFor(() => {
            expect(commandSpy).toHaveBeenNthCalledWith(1, {
                command: "SCAN_AND_FIX",
            });
            expect(screen.getByRole("alert")).toHaveTextContent(
                /disguised malware dropper/i
            );
            expect(screen.getByTestId("stage6-critical-errors")).toHaveTextContent(
                "Critical Errors: 1 / 2"
            );
        });
        expect(screen.queryByTestId("stage6-bsod-screen")).not.toBeInTheDocument();

        // 2nd critical error: click PAY_RANSOM -> triggers BSOD
        fireEvent.click(
            screen.getByRole("button", { name: /Pay Ransom/i })
        );

        const bsod = await screen.findByTestId("stage6-bsod-screen");
        expect(bsod).toHaveTextContent("CRITICAL_SYSTEM_FAILURE");
        expect(bsod).toHaveTextContent(/Paying ransom never guarantees/i);

        fireEvent.click(
            screen.getByRole("button", {
                name: "Reboot TrendStore OS (Return to 09:00)",
            })
        );
        expect(onSessionUpdate).toHaveBeenLastCalledWith(resetStage1Session);
    });

    it("executes the 4-step containment sequence and submits CERT/CSIRT report to complete game at 17:00", async () => {
        const onStageComplete = vi.fn();
        const completedSession: ICyberGameSessionState = {
            ...baseStage6Session,
            completedStages: [1, 2, 3, 4, 5, 6],
            status: "COMPLETED",
            virtualTime: "17:00",
            stage6StepProgress: 4,
            completedAt: "2026-04-20T17:00:00.000Z",
        };

        const commandSpy = vi
            .spyOn(cyberGameApi, "submitStage6Command")
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage6.feedback.stepAccepted",
                session: { ...baseStage6Session, stage6StepProgress: 1 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage6.feedback.stepAccepted",
                session: { ...baseStage6Session, stage6StepProgress: 2 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage6.feedback.stepAccepted",
                session: { ...baseStage6Session, stage6StepProgress: 3 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage6.feedback.completed",
                session: completedSession,
            });

        const ControlledWrapper = () => {
            const [sess, setSess] =
                useState<ICyberGameSessionState>(baseStage6Session);
            return (
                <Stage6Quarantine
                    session={sess}
                    onSessionUpdate={setSess}
                    onStageComplete={onStageComplete}
                    onBackToSafeWeb={vi.fn()}
                />
            );
        };

        renderWithProviders(<ControlledWrapper />);

        // Step 1: DISCONNECT_NETWORK
        fireEvent.click(
            screen.getByRole("button", { name: /Disconnect Network/i })
        );
        await waitFor(() => {
            expect(screen.getByTestId("stage6-step-progress")).toHaveTextContent(
                "Step 1 / 4"
            );
        });

        // Step 2: FORCE_QUIT
        fireEvent.click(
            screen.getByRole("button", { name: /Force Quit Process/i })
        );
        await waitFor(() => {
            expect(screen.getByTestId("stage6-step-progress")).toHaveTextContent(
                "Step 2 / 4"
            );
        });

        // Step 3: RESTORE_BACKUPS
        fireEvent.click(
            screen.getByRole("button", { name: /Restore Backups/i })
        );
        await waitFor(() => {
            expect(screen.getByTestId("stage6-step-progress")).toHaveTextContent(
                "Step 3 / 4"
            );
        });

        // Step 4: SEND_CERT_REPORT opens CERT/CSIRT modal
        fireEvent.click(
            screen.getByRole("button", { name: /Send CERT Report/i })
        );
        const certModal = screen.getByTestId("stage6-cert-report-modal");
        expect(certModal).toHaveTextContent("CERT/CSIRT Final Incident Report");

        // Incomplete submit shows error without calling API
        fireEvent.click(
            within(certModal).getByRole("button", {
                name: "Transmit CERT/CSIRT Report",
            })
        );
        expect(within(certModal).getByRole("alert")).toHaveTextContent(
            /Incomplete CERT\/CSIRT report/i
        );
        expect(commandSpy).toHaveBeenCalledTimes(3);

        // Fill CERT/CSIRT report completely
        fireEvent.change(
            within(certModal).getByLabelText(/Affected Asset/i),
            { target: { value: "TrendStore Customer DB & Workstations" } }
        );
        fireEvent.click(
            within(certModal).getByLabelText("Disconnected network")
        );
        fireEvent.click(
            within(certModal).getByLabelText("Force-quit malware")
        );
        fireEvent.click(
            within(certModal).getByLabelText("Restored clean backups")
        );
        fireEvent.change(
            within(certModal).getByLabelText(/Incident Summary/i),
            {
                target: {
                    value: "Isolated workstation, terminated ransomware, and restored verified clean backups.",
                },
            }
        );

        fireEvent.click(
            within(certModal).getByRole("button", {
                name: "Transmit CERT/CSIRT Report",
            })
        );

        await waitFor(() => {
            expect(commandSpy).toHaveBeenNthCalledWith(4, {
                command: "SEND_CERT_REPORT",
                certReport: {
                    affectedAsset: "TrendStore Customer DB & Workstations",
                    actionsTaken: [
                        "Disconnected network",
                        "Force-quit malware",
                        "Restored clean backups",
                    ],
                    summary:
                        "Isolated workstation, terminated ransomware, and restored verified clean backups.",
                },
            });
            expect(onStageComplete).toHaveBeenCalledWith(
                completedSession,
                expect.stringContaining("17:00")
            );
        });
    });

    it("triggers BSOD timeout when the 5-minute countdown reaches 00:00 and calls reset on reboot", async () => {
        vi.useFakeTimers();
        const onSessionUpdate = vi.fn();
        const resetStage1Session: ICyberGameSessionState = {
            ...baseStage6Session,
            currentStage: 1,
            completedStages: [],
            virtualTime: "09:00",
            stage1PasswordSolved: false,
            stage6StartedAt: null,
            stage6RemainingSeconds: null,
            resetCount: 1,
        };
        const resetSpy = vi
            .spyOn(cyberGameApi, "resetCyberGameSession")
            .mockResolvedValue(resetStage1Session);

        renderWithProviders(
            <Stage6Quarantine
                session={{ ...baseStage6Session, stage6RemainingSeconds: 2 }}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={vi.fn()}
                onBackToSafeWeb={vi.fn()}
            />
        );

        expect(screen.getByTestId("stage6-countdown")).toHaveTextContent(
            "00:02"
        );

        await act(async () => {
            vi.advanceTimersByTime(2000);
        });

        expect(screen.getByTestId("stage6-bsod-screen")).toBeInTheDocument();
        expect(screen.getByTestId("stage6-bsod-screen")).toHaveTextContent(
            /Time expired \(00:00\)/i
        );

        vi.useRealTimers();
        fireEvent.click(
            screen.getByRole("button", {
                name: "Reboot TrendStore OS (Return to 09:00)",
            })
        );

        await waitFor(() => {
            expect(resetSpy).toHaveBeenCalledTimes(1);
            expect(onSessionUpdate).toHaveBeenCalledWith(resetStage1Session);
        });
    });
});
