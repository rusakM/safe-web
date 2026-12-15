import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

import CompletionSummary from "../../../../src/pages/cyber-game/components/completion-summary/completion-summary";
import type { ICyberGameSessionState } from "../../../../src/types/cyber-game";
import { renderWithProviders } from "../../../test-utils";

describe("CompletionSummary Component", () => {
    const completedSession: ICyberGameSessionState = {
        currentStage: 6,
        completedStages: [1, 2, 3, 4, 5, 6],
        status: "COMPLETED",
        virtualTime: "17:00",
        stage1PasswordSolved: true,
        stage6StartedAt: "2026-04-20T09:10:00.000Z",
        stage6RemainingSeconds: 185,
        stage6CriticalErrors: 1,
        stage6StepProgress: 4,
        totalErrors: 3,
        resetCount: 1,
        startedAt: "2026-04-20T09:00:00.000Z",
        completedAt: "2026-04-20T09:12:34.000Z",
    };

    it("renders 17:00 title, shift statistics (6/6, duration, errors, resets), 6 takeaways, and triggers actions", () => {
        const onPlayAgain = vi.fn();
        const onExploreDesktop = vi.fn();
        const onBackToSafeWeb = vi.fn();

        renderWithProviders(
            <CompletionSummary
                session={completedSession}
                isResetting={false}
                onPlayAgain={onPlayAgain}
                onExploreDesktop={onExploreDesktop}
                onBackToSafeWeb={onBackToSafeWeb}
            />
        );

        expect(
            screen.getByRole("heading", {
                name: "17:00 — Cyber-Champion Shift Complete!",
            })
        ).toBeInTheDocument();
        expect(screen.getByTestId("summary-stat-stages")).toHaveTextContent(
            "6 / 6"
        );
        expect(screen.getByTestId("summary-stat-duration")).toHaveTextContent(
            "12m 34s"
        );
        expect(screen.getByTestId("summary-stat-errors")).toHaveTextContent(
            "3"
        );
        expect(screen.getByTestId("summary-stat-resets")).toHaveTextContent(
            "1"
        );

        expect(screen.getByText("Stage 1")).toBeInTheDocument();
        expect(screen.getByText("Stage 6")).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole("button", { name: "Play Again (Reset)" })
        );
        expect(onPlayAgain).toHaveBeenCalledTimes(1);

        fireEvent.click(
            screen.getByRole("button", { name: "Explore Desktop" })
        );
        expect(onExploreDesktop).toHaveBeenCalledTimes(1);

        fireEvent.click(
            screen.getByRole("button", { name: "Back to SafeWeb" })
        );
        expect(onBackToSafeWeb).toHaveBeenCalledTimes(1);
    });
});
