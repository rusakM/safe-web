import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CyberGameAccessModal from "../../../src/components/cyber-game-access-modal/cyber-game-access-modal";
import * as cyberGameApi from "../../../src/helpers/cyber-game.api";

describe("CyberGameAccessModal Component", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("should render title, message, input, and action buttons without a form element", () => {
        const { container } = render(
            <CyberGameAccessModal
                visible={true}
                onClose={vi.fn()}
                onSuccess={vi.fn()}
            />
        );

        expect(container.querySelector("form")).toBeNull();
        expect(screen.getByRole("heading", { name: "Cyber Game" })).toBeInTheDocument();
        expect(
            screen.getByText("Enter your access code to continue.")
        ).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Access code")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    });

    it("should show error when submitting an empty code and clear error on typing", () => {
        const verifySpy = vi.spyOn(cyberGameApi, "verifyCyberGameAccessCode");

        render(
            <CyberGameAccessModal
                visible={true}
                onClose={vi.fn()}
                onSuccess={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        expect(verifySpy).not.toHaveBeenCalled();
        expect(screen.getByRole("alert")).toHaveTextContent(
            "Invalid access code. Please try again."
        );

        fireEvent.change(screen.getByPlaceholderText("Access code"), {
            target: { value: "A" },
        });
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("should show error message when access code verification fails", async () => {
        const onSuccess = vi.fn();
        vi.spyOn(cyberGameApi, "verifyCyberGameAccessCode").mockRejectedValue({
            httpCode: 403,
        });

        render(
            <CyberGameAccessModal
                visible={true}
                onClose={vi.fn()}
                onSuccess={onSuccess}
            />
        );

        fireEvent.change(screen.getByPlaceholderText("Access code"), {
            target: { value: "WRONG" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        await waitFor(() => {
            expect(screen.getByRole("alert")).toHaveTextContent(
                "Invalid access code. Please try again."
            );
        });
        expect(onSuccess).not.toHaveBeenCalled();
    });

    it("should verify valid code and call onSuccess", async () => {
        const onSuccess = vi.fn();
        const verifySpy = vi
            .spyOn(cyberGameApi, "verifyCyberGameAccessCode")
            .mockResolvedValue({
                granted: true,
                accessToken: "token-ok",
            });

        render(
            <CyberGameAccessModal
                visible={true}
                onClose={vi.fn()}
                onSuccess={onSuccess}
            />
        );

        fireEvent.change(screen.getByPlaceholderText("Access code"), {
            target: { value: "VALID-CODE" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Continue" }));

        await waitFor(() => {
            expect(verifySpy).toHaveBeenCalledWith("VALID-CODE");
            expect(onSuccess).toHaveBeenCalledTimes(1);
        });
    });

    it("should submit when pressing Enter inside the access code input", async () => {
        const onSuccess = vi.fn();
        const verifySpy = vi
            .spyOn(cyberGameApi, "verifyCyberGameAccessCode")
            .mockResolvedValue({
                granted: true,
                accessToken: "token-enter",
            });

        render(
            <CyberGameAccessModal
                visible={true}
                onClose={vi.fn()}
                onSuccess={onSuccess}
            />
        );

        const input = screen.getByPlaceholderText("Access code");
        fireEvent.change(input, { target: { value: "ENTER-CODE" } });
        fireEvent.keyDown(input, { key: "Enter" });

        await waitFor(() => {
            expect(verifySpy).toHaveBeenCalledWith("ENTER-CODE");
            expect(onSuccess).toHaveBeenCalledTimes(1);
        });
    });

    it("should reset input and error state and call onClose on Cancel or Close", () => {
        const onClose = vi.fn();

        render(
            <CyberGameAccessModal
                visible={true}
                onClose={onClose}
                onSuccess={vi.fn()}
            />
        );

        const input = screen.getByPlaceholderText("Access code") as HTMLInputElement;
        fireEvent.click(screen.getByRole("button", { name: "Continue" }));
        expect(screen.getByRole("alert")).toBeInTheDocument();

        fireEvent.change(input, { target: { value: "TEMP" } });
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(input.value).toBe("");
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        expect(onClose).toHaveBeenCalledTimes(2);
    });
});
