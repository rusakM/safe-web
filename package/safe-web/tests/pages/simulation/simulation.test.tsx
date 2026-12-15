import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import Simulation from "../../../src/pages/simulation/simulation";
import { renderWithProviders } from "../../test-utils";
import * as simulationFunctions from "../../../src/helpers/simulation.functions";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
    const actual = await vi.importActual<typeof import("react-router-dom")>(
        "react-router-dom"
    );
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

describe("Simulation Page", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should render minimalist top bar and navigate on Back to SafeWeb and logo clicks", async () => {
        vi.spyOn(simulationFunctions, "resolveAndVerifySimulation").mockResolvedValue({
            available: true,
            resolvedUrl: "/simulation/Elena_ILE.html?v=1",
            isCrossOrigin: false,
        });

        renderWithProviders(<Simulation />);

        const logo = screen.getByAltText("SafeWeb Logo");
        const backButton = screen.getByRole("button", { name: "Back to SafeWeb" });

        expect(logo).toBeInTheDocument();
        expect(backButton).toBeInTheDocument();

        fireEvent.click(backButton);
        expect(mockNavigate).toHaveBeenCalledWith("/courses");

        fireEvent.click(screen.getByRole("button", { name: "SafeWeb Home" }));
        expect(mockNavigate).toHaveBeenCalledWith("/");

        await waitFor(() => {
            expect(
                screen.getByTitle("Interactive Simulation")
            ).toBeInTheDocument();
        });
    });

    it("should render sandboxed iframe without allow-same-origin and with no-referrer when available", async () => {
        vi.spyOn(simulationFunctions, "resolveAndVerifySimulation").mockResolvedValue({
            available: true,
            resolvedUrl: "/simulation/Elena_ILE.html?v=etag-1",
            isCrossOrigin: false,
        });

        renderWithProviders(<Simulation />);

        const iframe = await screen.findByTitle("Interactive Simulation");
        expect(iframe).toHaveAttribute("src", "/simulation/Elena_ILE.html?v=etag-1");
        expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
        expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");
        expect(iframe).toHaveAttribute("referrerpolicy", "no-referrer");
    });

    it("should show error message, retry verification on Try again, and navigate back on Back to SafeWeb", async () => {
        const resolveSpy = vi
            .spyOn(simulationFunctions, "resolveAndVerifySimulation")
            .mockResolvedValueOnce({
                available: false,
                resolvedUrl: "",
                isCrossOrigin: false,
            })
            .mockResolvedValueOnce({
                available: true,
                resolvedUrl: "/simulation/Elena_ILE.html?v=2",
                isCrossOrigin: false,
            });

        renderWithProviders(<Simulation />);

        expect(
            await screen.findByText(
                /The simulation is temporarily unavailable\. Please try again later or return to the SafeWeb platform\./i
            )
        ).toBeInTheDocument();

        const errorButtons = screen.getAllByRole("button", {
            name: "Back to SafeWeb",
        });
        fireEvent.click(errorButtons[errorButtons.length - 1]);
        expect(mockNavigate).toHaveBeenCalledWith("/courses");

        fireEvent.click(screen.getByRole("button", { name: "Try again" }));

        await waitFor(() => {
            expect(resolveSpy).toHaveBeenCalledTimes(2);
            expect(
                screen.getByTitle("Interactive Simulation")
            ).toBeInTheDocument();
        });
    });
});
