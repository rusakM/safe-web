import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SimulationModal from "../../../src/components/simulation-modal/simulation-modal";

describe("SimulationModal Component", () => {
    it("should render title, descriptions, and action buttons when visible", () => {
        render(
            <SimulationModal
                visible={true}
                onClose={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(
            screen.getByRole("heading", { name: "Ready to explore the simulation?" })
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                "You're about to enter an interactive simulation where you can explore real-life cybersecurity challenges and discover how your decisions influence their outcomes."
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                "The simulation will open in a new browser tab. You can return to the SafeWeb platform at any time."
            )
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Start simulation" })
        ).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    });

    it("should call onClose when Cancel button is clicked", () => {
        const onClose = vi.fn();
        render(
            <SimulationModal
                visible={true}
                onClose={onClose}
                onConfirm={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("should call onClose when close (X) button is clicked", () => {
        const onClose = vi.fn();
        render(
            <SimulationModal
                visible={true}
                onClose={onClose}
                onConfirm={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("should call onClose when Escape key is pressed", () => {
        const onClose = vi.fn();
        render(
            <SimulationModal
                visible={true}
                onClose={onClose}
                onConfirm={vi.fn()}
            />
        );

        fireEvent.keyDown(document, { key: "Escape" });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("should call onConfirm when Start simulation button is clicked", () => {
        const onConfirm = vi.fn();
        render(
            <SimulationModal
                visible={true}
                onClose={vi.fn()}
                onConfirm={onConfirm}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: "Start simulation" }));
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });
});
