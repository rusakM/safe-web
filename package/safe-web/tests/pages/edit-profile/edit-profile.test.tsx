import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import EditProfile from "../../../src/pages/edit-profile/edit-profile";
import { renderWithProviders, setupTestStore } from "../../test-utils";
import type { IUser } from "../../../src/types/user";
import { UserActionTypes } from "../../../src/redux/user/user.types";

const mockUser: IUser = {
    _id: "u1",
    cookiesAgreement: true,
    countryCode: "PL",
    email: "jan@example.com",
    failedLoginAttempts: 0,
    firstName: "Jan",
    isEnabled: true,
    lastName: "Kowalski",
    lastSeenAt: "2026-01-01T00:00:00.000Z",
    role: "TEACHER",
    rodoAgreement: true,
    userInterfaceLanguage: "pl",
};

const createPreloadedState = () => ({
    user: {
        currentUser: mockUser,
        isFetching: false,
        signInEmail: "",
        userError: "",
    },
});

const toggleEditMode = () => {
    const switchLabel = screen.getByText("profil.tab.EditProfile");
    const toggleControl = switchLabel.previousSibling as HTMLElement;
    fireEvent.click(toggleControl);
};

describe("EditProfile Page", () => {
    it("should render profile form in read-only mode with remove account button and hidden save button", () => {
        renderWithProviders(<EditProfile />, { preloadedState: createPreloadedState() });

        expect(screen.getByText("profil.tab.header")).toBeInTheDocument();
        expect(screen.getByText("profile.tab.RemoveAccount.button")).toBeInTheDocument();
        expect(screen.queryByText("profile.tab.edit.save.button")).not.toBeInTheDocument();

        const emailInput = screen.getByDisplayValue("jan@example.com");
        const firstNameInput = screen.getByDisplayValue("Jan");
        const lastNameInput = screen.getByDisplayValue("Kowalski");

        expect(emailInput).toBeDisabled();
        expect(firstNameInput).toBeDisabled();
        expect(lastNameInput).toBeDisabled();
    });

    it("should enable editing when toggle switch is activated, show Save button, and dispatch userEditStart on valid save", () => {
        const store = setupTestStore(createPreloadedState());
        const dispatchSpy = vi.spyOn(store, "dispatch");

        renderWithProviders(<EditProfile />, { store });

        toggleEditMode();

        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("profil.tab.EditProfile");
        const saveButton = screen.getByText("profile.tab.edit.save.button");
        expect(saveButton).toBeInTheDocument();

        const firstNameInput = screen.getByDisplayValue("Jan");
        const lastNameInput = screen.getByDisplayValue("Kowalski");
        const emailInput = screen.getByDisplayValue("jan@example.com");

        expect(firstNameInput).not.toBeDisabled();
        expect(lastNameInput).not.toBeDisabled();
        expect(emailInput).toBeDisabled();

        fireEvent.change(firstNameInput, { target: { name: "firstName", value: "Adam" } });
        fireEvent.click(saveButton);

        expect(dispatchSpy).toHaveBeenCalledWith({
            type: UserActionTypes.USER_EDIT_START,
            payload: {
                countryCode: "PL",
                firstName: "Adam",
                lastName: "Kowalski",
            },
        });
        expect(screen.queryByText("profile.tab.edit.save.button")).not.toBeInTheDocument();
    });

    it("should not dispatch userEditStart when validation fails for empty firstName or lastName", () => {
        const store = setupTestStore(createPreloadedState());
        const dispatchSpy = vi.spyOn(store, "dispatch");

        renderWithProviders(<EditProfile />, { store });

        toggleEditMode();

        const firstNameInput = screen.getByDisplayValue("Jan");
        fireEvent.change(firstNameInput, { target: { name: "firstName", value: "" } });

        const saveButton = screen.getByText("profile.tab.edit.save.button");
        fireEvent.click(saveButton);

        expect(dispatchSpy).not.toHaveBeenCalled();
        expect(firstNameInput.className).toContain("errorInput");
        expect(screen.getByText("profile.tab.edit.save.button")).toBeInTheDocument();
    });

    it("should open delete account modal, close on Cancel or Escape or backdrop click, and dispatch disableUserStart on Confirm", () => {
        const store = setupTestStore(createPreloadedState());
        const dispatchSpy = vi.spyOn(store, "dispatch");

        renderWithProviders(<EditProfile />, { store });

        const dialog = screen
            .getAllByRole("dialog", { hidden: true })
            .find((el) => el.getAttribute("aria-labelledby") === "delete-account-modal-title");
        expect(dialog).toBeDefined();
        const dialogWrapper = dialog!.closest("aside");
        expect(dialogWrapper).not.toBeNull();
        expect(dialogWrapper).toHaveAttribute("aria-hidden", "true");

        fireEvent.click(screen.getByText("profile.tab.RemoveAccount.button"));
        expect(dialogWrapper).not.toHaveAttribute("aria-hidden");

        expect(dialog!.className).toContain("deletePopup");
        expect(screen.getByText("profile.tab.widget.info")).toBeInTheDocument();
        expect(screen.getByText("profile.tab.RemoveAccountInfo")).toBeInTheDocument();

        fireEvent.click(screen.getByText("main.cancel"));
        expect(dialogWrapper).toHaveAttribute("aria-hidden", "true");

        fireEvent.click(screen.getByText("profile.tab.RemoveAccount.button"));
        expect(dialogWrapper).not.toHaveAttribute("aria-hidden");
        fireEvent.keyDown(document, { key: "Escape" });
        expect(dialogWrapper).toHaveAttribute("aria-hidden", "true");

        fireEvent.click(screen.getByText("profile.tab.RemoveAccount.button"));
        expect(dialogWrapper).not.toHaveAttribute("aria-hidden");
        if (dialogWrapper) {
            fireEvent.click(dialogWrapper);
        }
        expect(dialogWrapper).toHaveAttribute("aria-hidden", "true");

        fireEvent.click(screen.getByText("profile.tab.RemoveAccount.button"));
        fireEvent.click(screen.getByText("main.confirm"));
        expect(dispatchSpy).toHaveBeenCalledWith({
            type: UserActionTypes.DISABLE_USER_START,
        });
    });
});
