import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

import CloudDriveApp from "../../../../src/pages/cyber-game/components/apps/clouddrive-app";
import { renderWithProviders } from "../../../test-utils";

describe("CloudDriveApp Component", () => {
    it("navigates across all 4 pages of Security Policy 2026 and displays the 5x5 cipher grid on Page 3", () => {
        renderWithProviders(<CloudDriveApp currentStage={1} />);

        expect(screen.getByText("Page 1 of 4")).toBeInTheDocument();
        expect(
            screen.getByText("1. Authentication & High-Entropy Passphrases")
        ).toBeInTheDocument();

        const prevButton = screen.getByRole("button", { name: "Prev" });
        const nextButton = screen.getByRole("button", { name: "Next" });
        expect(prevButton).toBeDisabled();

        // Go to Page 2
        fireEvent.click(nextButton);
        expect(screen.getByText("Page 2 of 4")).toBeInTheDocument();
        expect(
            screen.getByText("2. Supplier Invoices & Typosquatting Defense")
        ).toBeInTheDocument();

        // Go to Page 3 -> 5x5 cipher grid
        fireEvent.click(nextButton);
        expect(screen.getByText("Page 3 of 4")).toBeInTheDocument();
        const cipherTable = screen.getByRole("table", {
            name: "TrendStore Values Table (5x5 Letter Grid)",
        });
        expect(cipherTable).toBeInTheDocument();

        // Verify a few exact grid cells
        expect(cipherTable).toHaveTextContent("S");
        expect(cipherTable).toHaveTextContent("Z");

        // Go to Page 4 -> CRAP Test
        fireEvent.click(nextButton);
        expect(screen.getByText("Page 4 of 4")).toBeInTheDocument();
        expect(
            screen.getByText("4. Information Verification (CRAP Test)")
        ).toBeInTheDocument();
        expect(nextButton).toBeDisabled();

        // Step back to Page 3
        fireEvent.click(prevButton);
        expect(screen.getByText("Page 3 of 4")).toBeInTheDocument();
    });

    it("displays the Emergency Incident Response Legend decoding table in the Emergency folder", () => {
        renderWithProviders(<CloudDriveApp currentStage={6} />);

        fireEvent.click(screen.getByRole("button", { name: /Emergency/i }));

        expect(
            screen.getByRole("heading", { name: "Emergency Incident Response Legend" })
        ).toBeInTheDocument();
        expect(screen.getByText('"bridge"')).toBeInTheDocument();
        expect(screen.getByText(/DISCONNECT_NETWORK/)).toBeInTheDocument();
        expect(screen.getByText('"beacon"')).toBeInTheDocument();
        expect(screen.getByText(/SEND_CERT_REPORT/)).toBeInTheDocument();
    });

    it("filters Stage 5 firewall authentication logs by status and IP search", () => {
        renderWithProviders(<CloudDriveApp currentStage={5} />);

        fireEvent.click(
            screen.getByRole("button", { name: /IT Security Logs/i })
        );
        fireEvent.click(
            screen.getByRole("button", { name: /Firewall Auth Logs/i })
        );

        expect(screen.getByTestId("firewall-logs-table")).toBeInTheDocument();
        expect(screen.getByText("Showing 200 / 200 entries")).toBeInTheDocument();

        // Filter to SUCCESS only (24 corporate + 1 breach = 25)
        fireEvent.click(screen.getByRole("button", { name: "SUCCESS" }));
        expect(screen.getByText("Showing 25 / 200 entries")).toBeInTheDocument();

        // Search for the malicious non-whitelisted IP
        const searchInput = screen.getByLabelText("Filter firewall logs");
        fireEvent.change(searchInput, { target: { value: "198.51.100.73" } });

        expect(screen.getByText("Showing 1 / 200 entries")).toBeInTheDocument();
        expect(screen.getByText("198.51.100.73")).toBeInTheDocument();
        expect(
            screen.getByText("DB_EXPORT_START (customers_table)")
        ).toBeInTheDocument();
    });
});
