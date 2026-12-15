import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import Stage1AccountSecurity from "../../../../src/pages/cyber-game/components/stages/stage1-account-security";
import type { IOsShellActions } from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as cyberGameApi from "../../../../src/helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("Stage1AccountSecurity Component", () => {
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

    it("opens CloudDrive 5x5 policy grid beside MailBox and handles invalid passphrase alert", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const passphraseSpy = vi
            .spyOn(cyberGameApi, "submitStage1Passphrase")
            .mockResolvedValue({
                valid: false,
                feedbackKey: "cyberGame.stage1.passphrase.invalid",
                session: { ...baseSession, totalErrors: 1 },
            });

        renderWithProviders(
            <Stage1AccountSecurity
                session={baseSession}
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Unlock Account (09:00)" })
        );
        expect(
            screen.getByTestId("stage1-account-security-panel")
        ).toBeInTheDocument();

        // Quick action opens Policy Page 3 side by side with MailBox
        fireEvent.click(
            screen.getByRole("button", { name: "Open Policy 5x5 Grid" })
        );
        expect(osActions.openCloudDoc).toHaveBeenCalledWith(
            "security",
            "security-policy-2026",
            2
        );
        expect(osActions.tileApps).toHaveBeenCalledWith(
            "mailbox",
            "clouddrive"
        );

        // Reopen modal and submit invalid passphrase via Enter
        fireEvent.click(
            screen.getByRole("button", { name: "Unlock Account (09:00)" })
        );
        const input = screen.getByLabelText("4-Word Passphrase");
        fireEvent.change(input, { target: { value: "wrong words here now" } });
        fireEvent.keyDown(input, { key: "Enter" });

        await waitFor(() => {
            expect(passphraseSpy).toHaveBeenCalledWith("wrong words here now");
            expect(onSessionUpdate).toHaveBeenCalledWith(
                expect.objectContaining({ totalErrors: 1 })
            );
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Incorrect 4-word passphrase/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();
    });

    it("shows QR code & manual key after valid passphrase, rejects bad MFA, and unlocks Stage 2 on valid MFA", async () => {
        const osActions = createOsActions();
        const onSessionUpdate = vi.fn();
        const onStageComplete = vi.fn();

        const mfaSetup = {
            otpauthUrl: "otpauth://totp/TrendStore:analyst?secret=JBSWY3DPEHPK3PXP",
            qrDataUrl: "data:image/png;base64,MOCKQRDATA",
            manualSecret: "JBSWY3DPEHPK3PXP",
        };

        const solvedPassSession: ICyberGameSessionState = {
            ...baseSession,
            stage1PasswordSolved: true,
            mfaSetup,
        };

        const stage2Session: ICyberGameSessionState = {
            ...solvedPassSession,
            currentStage: 2,
            completedStages: [1],
            virtualTime: "10:15",
        };

        vi.spyOn(cyberGameApi, "submitStage1Passphrase").mockResolvedValue({
            valid: true,
            feedbackKey: "cyberGame.stage1.passphrase.valid",
            mfaSetup,
            session: solvedPassSession,
        });

        const mfaSpy = vi
            .spyOn(cyberGameApi, "submitStage1Mfa")
            .mockResolvedValueOnce({
                valid: false,
                feedbackKey: "cyberGame.stage1.mfa.invalid",
                session: { ...solvedPassSession, totalErrors: 1 },
            })
            .mockResolvedValueOnce({
                valid: true,
                feedbackKey: "cyberGame.stage1.mfa.valid",
                session: stage2Session,
            });

        const { rerender } = renderWithProviders(
            <Stage1AccountSecurity
                session={baseSession}
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Unlock Account (09:00)" })
        );
        fireEvent.change(screen.getByLabelText("4-Word Passphrase"), {
            target: { value: "safe guard cloud vault" },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Verify Passphrase" })
        );

        await waitFor(() => {
            expect(onSessionUpdate).toHaveBeenCalledWith(solvedPassSession);
        });

        // Rerender with updated session prop as parent state would do
        rerender(
            <Stage1AccountSecurity
                session={solvedPassSession}
                osActions={osActions}
                onSessionUpdate={onSessionUpdate}
                onStageComplete={onStageComplete}
            />
        );

        const qrImage = screen.getByAltText("MFA QR code for TrendStore account");
        expect(qrImage).toHaveAttribute("src", "data:image/png;base64,MOCKQRDATA");
        expect(screen.getByText("JBSWY3DPEHPK3PXP")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Copy Key" })
        ).toBeInTheDocument();

        // Invalid MFA token shows alert
        const mfaInput = screen.getByLabelText("6-Digit Authenticator Code");
        fireEvent.change(mfaInput, { target: { value: "000000" } });
        fireEvent.click(
            screen.getByRole("button", { name: "Verify MFA & Unlock Desktop" })
        );

        await waitFor(() => {
            expect(mfaSpy).toHaveBeenNthCalledWith(1, "000000");
            expect(screen.getByRole("alert")).toHaveTextContent(
                /Invalid 6-digit authenticator code/i
            );
        });
        expect(onStageComplete).not.toHaveBeenCalled();

        // Valid MFA token completes Stage 1 and unlocks Stage 2
        fireEvent.change(mfaInput, { target: { value: "654321" } });
        fireEvent.keyDown(mfaInput, { key: "Enter" });

        await waitFor(() => {
            expect(mfaSpy).toHaveBeenNthCalledWith(2, "654321");
            expect(onStageComplete).toHaveBeenCalledWith(
                stage2Session,
                expect.stringContaining("10:15")
            );
        });
    });
});
