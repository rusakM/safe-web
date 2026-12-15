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

    it("renders desktop taskbar, virtual clock, stage indicator, Reset, and Back to SafeWeb", () => {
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

    it("opens multiple windows simultaneously via desktop shortcut icons and taskbar", () => {
        mockDeviceType(true);

        renderWithProviders(
            <OsShell
                session={{ ...baseSession, currentStage: 3, virtualTime: "11:45" }}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        const desktopIcons = screen.getByTestId("desktop-icons");
        const taskbarNav = screen.getByRole("navigation", {
            name: "TrendStore OS Applications",
        });

        // MailBox opens by default on desktop
        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();
        expect(screen.getByTestId("mailbox-app")).toBeInTheDocument();

        // Open TeamChat from desktop shortcut icon while keeping MailBox open
        fireEvent.click(
            within(desktopIcons).getByRole("button", { name: /TeamChat/i })
        );
        expect(screen.getByTestId("os-window-teamchat")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "#general-team" })).toBeInTheDocument();

        // Open SocialDash and CloudDrive from taskbar
        fireEvent.click(
            within(taskbarNav).getByRole("button", { name: /SocialDash/i })
        );
        expect(screen.getByTestId("os-window-socialdash")).toBeInTheDocument();
        expect(screen.getByText("@GreenTruthNow_Official")).toBeInTheDocument();

        fireEvent.click(
            within(taskbarNav).getByRole("button", { name: /CloudDrive/i })
        );
        expect(screen.getByTestId("os-window-clouddrive")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();
    });

    it("supports minimizing, maximizing, restoring, closing, dragging, and resizing windows", () => {
        mockDeviceType(true);

        renderWithProviders(
            <OsShell
                session={baseSession}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        const taskbarNav = screen.getByRole("navigation", {
            name: "TrendStore OS Applications",
        });
        const mailboxWin = screen.getByTestId("os-window-mailbox");

        // Drag window by title bar
        const titleBar = screen.getByTestId("os-window-titlebar-mailbox");
        fireEvent.pointerDown(titleBar, { button: 0, clientX: 200, clientY: 50 });
        fireEvent.pointerMove(window, { clientX: 250, clientY: 90 });
        fireEvent.pointerUp(window);
        expect(mailboxWin).toHaveStyle({ left: "182px", top: "60px" });

        // Resize window via handle
        const resizeHandle = screen.getByTestId("os-window-resize-mailbox");
        fireEvent.pointerDown(resizeHandle, {
            button: 0,
            clientX: 500,
            clientY: 500,
        });
        fireEvent.pointerMove(window, { clientX: 540, clientY: 530 });
        fireEvent.pointerUp(window);
        expect(mailboxWin).toHaveStyle({ width: "860px", height: "570px" });

        // Maximize and restore via title bar button
        fireEvent.click(
            within(mailboxWin).getByRole("button", { name: "Maximize" })
        );
        expect(
            within(mailboxWin).getByRole("button", { name: "Restore" })
        ).toBeInTheDocument();

        fireEvent.doubleClick(titleBar);
        expect(
            within(mailboxWin).getByRole("button", { name: "Maximize" })
        ).toBeInTheDocument();

        // Minimize window and restore from taskbar
        fireEvent.click(
            within(mailboxWin).getByRole("button", { name: "Minimize" })
        );
        expect(screen.queryByTestId("os-window-mailbox")).not.toBeInTheDocument();

        fireEvent.click(
            within(taskbarNav).getByRole("button", { name: /MailBox/i })
        );
        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();

        // Clicking active top-most app on taskbar minimizes it
        fireEvent.click(
            within(taskbarNav).getByRole("button", { name: /MailBox/i })
        );
        expect(screen.queryByTestId("os-window-mailbox")).not.toBeInTheDocument();

        // Reopen and close window
        fireEvent.click(
            within(taskbarNav).getByRole("button", { name: /MailBox/i })
        );
        fireEvent.click(
            within(screen.getByTestId("os-window-mailbox")).getByRole("button", {
                name: "Close",
            })
        );
        expect(screen.queryByTestId("os-window-mailbox")).not.toBeInTheDocument();
    });

    it("supports Show Desktop, Tile Side-by-Side, and tiling MailBox + CloudDrive on attachment click", () => {
        mockDeviceType(true);

        renderWithProviders(
            <OsShell
                session={baseSession}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
            />
        );

        // Tile Side-by-Side opens MailBox + CloudDrive side by side
        fireEvent.click(
            screen.getByRole("button", { name: /Tile Side-by-Side/i })
        );
        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-clouddrive")).toBeInTheDocument();

        // Show Desktop minimizes all windows
        fireEvent.click(screen.getByRole("button", { name: /Show Desktop/i }));
        expect(screen.queryByTestId("os-window-mailbox")).not.toBeInTheDocument();
        expect(
            screen.queryByTestId("os-window-clouddrive")
        ).not.toBeInTheDocument();

        // Reopen MailBox and click an attachment to tile MailBox + CloudDrive with target doc
        fireEvent.click(
            within(screen.getByTestId("desktop-icons")).getByRole("button", {
                name: /MailBox/i,
            })
        );
        fireEvent.click(
            screen.getByRole("button", {
                name: /Compare Archived GreenLeaf Invoices/i,
            })
        );

        expect(screen.getByTestId("os-window-mailbox")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-clouddrive")).toBeInTheDocument();
        expect(screen.getByText("HDFCINBBXXX")).toBeInTheDocument();
        expect(screen.getByText("IN22-4501-7782-1090")).toBeInTheDocument();
    });

    it("supports Start Menu actions and collapsible Mission Bar on desktop", () => {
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

        // Collapse and expand Mission Bar
        fireEvent.click(screen.getByRole("button", { name: "Collapse" }));
        expect(
            screen.queryByText(/Inspect Vikram Mehta's urgent invoice email/i)
        ).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Expand" }));
        expect(
            screen.getByText(/Inspect Vikram Mehta's urgent invoice email/i)
        ).toBeInTheDocument();

        // Open Start Menu and launch TeamChat
        fireEvent.click(screen.getByRole("button", { name: "TrendStore OS" }));
        const startMenu = screen.getByTestId("start-menu");
        fireEvent.click(
            within(startMenu).getByRole("menuitem", { name: /TeamChat/i })
        );
        expect(screen.getByTestId("os-window-teamchat")).toBeInTheDocument();
        expect(screen.queryByTestId("start-menu")).not.toBeInTheDocument();

        // Reopen Start Menu and trigger Reset and Back to SafeWeb
        fireEvent.click(screen.getByRole("button", { name: "TrendStore OS" }));
        fireEvent.click(
            within(screen.getByTestId("start-menu")).getByRole("menuitem", {
                name: "Reset",
            })
        );
        expect(onReset).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "TrendStore OS" }));
        fireEvent.click(
            within(screen.getByTestId("start-menu")).getByRole("menuitem", {
                name: /Back to SafeWeb/i,
            })
        );
        expect(onBack).toHaveBeenCalledTimes(1);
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

        expect(
            screen.queryByRole("button", { name: /Tile Side-by-Side/i })
        ).not.toBeInTheDocument();
        expect(screen.queryByTestId("desktop-icons")).not.toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: /IT Security Onboarding/i })
        );
        fireEvent.click(
            screen.getByRole("button", {
                name: /TrendStore_Security_Policy_2026\.pdf/i,
            })
        );

        expect(screen.getByTestId("clouddrive-app")).toBeInTheDocument();
        expect(screen.getByTestId("os-window-clouddrive")).toBeInTheDocument();
        expect(
            screen.queryByTestId("os-window-mailbox")
        ).not.toBeInTheDocument();
    });

    it("marks locked apps with aria-disabled, blocks opening them, and displays stageBannerMessage", () => {
        mockDeviceType(true);
        const onDismissBanner = vi.fn();

        renderWithProviders(
            <OsShell
                session={{ ...baseSession, currentStage: 1, virtualTime: "09:00" }}
                onReset={vi.fn()}
                isResetting={false}
                onBackToSafeWeb={vi.fn()}
                lockedAppIds={["teamchat", "socialdash"]}
                stageBannerMessage="Account unlocked!"
                onDismissStageBanner={onDismissBanner}
                renderStageActionPanel={(actions) => (
                    <button
                        type="button"
                        onClick={() => actions.openApp("clouddrive")}
                    >
                        Quick CloudDrive
                    </button>
                )}
            />
        );

        const desktopIcons = screen.getByTestId("desktop-icons");
        const taskbarNav = screen.getByRole("navigation", {
            name: "TrendStore OS Applications",
        });

        const teamChatDesktopBtn = within(desktopIcons).getByRole("button", {
            name: /TeamChat/i,
        });
        const socialDashTaskbarBtn = within(taskbarNav).getByRole("button", {
            name: /SocialDash/i,
        });

        expect(teamChatDesktopBtn).toHaveAttribute("aria-disabled", "true");
        expect(socialDashTaskbarBtn).toHaveAttribute("aria-disabled", "true");

        fireEvent.click(teamChatDesktopBtn);
        fireEvent.click(socialDashTaskbarBtn);
        expect(screen.queryByTestId("os-window-teamchat")).not.toBeInTheDocument();
        expect(
            screen.queryByTestId("os-window-socialdash")
        ).not.toBeInTheDocument();

        // renderStageActionPanel actions work for unlocked apps
        fireEvent.click(screen.getByRole("button", { name: "Quick CloudDrive" }));
        expect(screen.getByTestId("os-window-clouddrive")).toBeInTheDocument();

        // Stage banner renders and can be dismissed
        expect(screen.getByTestId("os-stage-banner")).toHaveTextContent(
            "Account unlocked!"
        );
        fireEvent.click(
            screen.getByRole("button", { name: "Dismiss notification" })
        );
        expect(onDismissBanner).toHaveBeenCalledTimes(1);
    });
});
