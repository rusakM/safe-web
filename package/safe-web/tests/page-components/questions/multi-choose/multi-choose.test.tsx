import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MultiChoose from "../../../../src/page-components/questions/multi-choose/multi-choose";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("MultiChoose Component", () => {
    it("should render question title and all answer options with question prop", () => {
        render(
            <MultiChoose
                question={{
                    question: "Select safe practices",
                    answers: ["2FA", "Strong password", "Public Wi-Fi"],
                }}
                showAnswer={false}
                playerResponse="2FA"
            />
        );

        expect(screen.getByText("Select safe practices")).toBeInTheDocument();
        expect(screen.getByText("2FA")).toBeInTheDocument();
        expect(screen.getByText("Strong password")).toBeInTheDocument();
        expect(screen.getByText("Public Wi-Fi")).toBeInTheDocument();
    });

    it("should immediately submit answer when required count is selected", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.MULTI_CHOOSE,
            items: [
                {
                    questionIndex: 3,
                    question: "Wybierz 2 poprawne metody",
                    answers: ["Hasło", "Klucz U2F", "Data urodzenia", "Imię psa"],
                    correctAnswer: JSON.stringify([0, 1]),
                },
            ],
        };

        render(
            <MultiChoose
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        const btn1 = screen.getByText("Hasło");
        const btn2 = screen.getByText("Klucz U2F");

        fireEvent.click(btn1);
        expect(handleSelect).not.toHaveBeenCalled();

        fireEvent.click(btn2);
        expect(handleSelect).toHaveBeenCalledWith(3, JSON.stringify([0, 1]));
    });

    it("should allow deselecting option", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.MULTI_CHOOSE,
            items: [
                {
                    questionIndex: 0,
                    question: "Wybierz opcje",
                    answers: ["A", "B", "C"],
                    correctAnswer: JSON.stringify([0, 1]),
                },
            ],
        };

        render(
            <MultiChoose
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        const btnA = screen.getByText("A");
        fireEvent.click(btnA); // select A
        fireEvent.click(btnA); // deselect A

        const btnB = screen.getByText("B");
        fireEvent.click(btnB);
        expect(handleSelect).not.toHaveBeenCalled();
    });

    it("should highlight correct answers when showAnswer is true", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.MULTI_CHOOSE,
            items: [
                {
                    questionIndex: 0,
                    question: "Summary multi question",
                    answers: ["Choice 1", "Choice 2", "Choice 3", "Choice 4"],
                    correctAnswer: JSON.stringify([0, 2]),
                },
            ],
        };

        render(
            <MultiChoose
                group={group}
                showAnswer={true}
            />
        );

        const btn1 = screen.getByRole("button", { name: "Choice 1" });
        const btn2 = screen.getByRole("button", { name: "Choice 2" });
        const btn3 = screen.getByRole("button", { name: "Choice 3" });

        expect(btn1.className).toContain("violet");
        expect(btn2.className).toContain("glass");
        expect(btn3.className).toContain("violet");
    });
});
