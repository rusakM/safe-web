import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";

import OsShell from "../../../../src/pages/cyber-game/components/os-shell/os-shell";
import * as responsiveContainers from "../../../../src/helpers/responsiveContainers";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("OsShell Component", () => {
    const baseSession: ICyberGameSessionState = {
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

    const mockDeviceType = (isDesktop: boolean) => {
        vi.spyOn(responsiveContainers, "useDeviceType").mockReturnValue({
            isDesktop,
            isTablet: false,
            isMobile: !isDesktop,
            isNotMobile: isDesktop,
            isMobileSmall: false,
        });
    };

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("renders TrendStore OS bar, virtual clock, stage indicator, Reset, and Back to SafeWeb", () => {
        mockDeviceType(true);
        const onReset = vi.fn();
        const onBack = vi.fn();

        renderWithProviders(
            <OsShell
                session={baseSession}
                onReset={onReset}
                isResetting={false}
                onBackToSafeWeb={onBack}
            />
        );

        expect(screen.getByText("TrendStore OS")).toBeInTheDocument();
        expect(screen.getByLabelText("Virtual clock")).toHaveTextContent("10:15");
        expect(screen.getByText(/Stage 2 \/ 6/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Reset" }));
        expect(onReset).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: /Back to SafeWeb/i }));
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it("switches between all 4 applications (MailBox, TeamChat, SocialDash, CloudDrive)", () => {
        mockDeviceType(true);

        renderWithProviders(
            <OsShell
                session={{ ...baseSession, currentStage: 3, virtualTime: "11:45" }}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        const launcher = screen.getByRole("navigation", {
            name: "TrendStore OS Applications",
        });

        expect(screen.getByTestId("mailbox-app")).toBeInTheDocument();

        fireEvent.click(within(launcher).getByRole("button", { name: /TeamChat/i }));
        expect(screen.getByTestId("teamchat-app")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "#general-team" })).toBeInTheDocument();

        fireEvent.click(within(launcher).getByRole("button", { name: /SocialDash/i }));
        expect(screen.getByTestId("socialdash-app")).toBeInTheDocument();
        expect(screen.getByText("@GreenTruthNow_Official")).toBeInTheDocument();

        fireEvent.click(within(launcher).getByRole("button", { name: /CloudDrive/i }));
        expect(screen.getByTestId("clouddrive-app")).toBeInTheDocument();
    });

    it("supports Desktop Split View with 2 windows side by side and opens MailBox attachment directly in CloudDrive", () => {
        mockDeviceType(true);

        renderWithProviders(
            <OsShell
                session={baseSession}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        expect(screen.getByTestId("os-window-primary")).toBeInTheDocument();
        expect(screen.queryByTestId("os-window-secondary")).not.toBeInTheDocument();

        // Toggle Split View manually
        fireEvent.click(screen.getByRole("button", { name: "Split View" }));
        expect(screen.getByTestId("os-window-primary")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-secondary")).toBeInTheDocument();
        expect(screen.getByTestId("mailbox-app")).toBeInTheDocument();
        expect(screen.getByTestId("clouddrive-app")).toBeInTheDocument();

        // Toggle back to Single View
        fireEvent.click(screen.getByRole("button", { name: "Single View" }));
        expect(screen.queryByTestId("os-window-secondary")).not.toBeInTheDocument();

        // Clicking an attachment in MailBox opens CloudDrive in Split View on desktop
        fireEvent.click(
            screen.getByRole("button", {
                name: /Compare Archived GreenLeaf Invoices/i,
            })
        );

        expect(screen.getByTestId("os-window-primary")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-secondary")).toBeInTheDocument();
        expect(screen.getByTestId("mailbox-app")).toBeInTheDocument();
        expect(screen.getByTestId("clouddrive-app")).toBeInTheDocument();
        expect(screen.getByText("HDFCINBBXXX")).toBeInTheDocument();
        expect(screen.getByText("IN22-4501-7782-1090")).toBeInTheDocument();
    });

    it("switches primary window to CloudDrive on mobile when clicking a MailBox attachment", () => {
        mockDeviceType(false);

        renderWithProviders(
            <OsShell
                session={{ ...baseSession, currentStage: 1, virtualTime: "09:00" }}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        expect(screen.queryByRole("button", { name: "Split View" })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /IT Security Onboarding/i }));
        fireEvent.click(
            screen.getByRole("button", { name: /TrendStore_Security_Policy_2026\.pdf/i })
        );

        expect(screen.getByTestId("clouddrive-app")).toBeInTheDocument();
        expect(screen.queryByTestId("os-window-secondary")).not.toBeInTheDocument();
    });
});
