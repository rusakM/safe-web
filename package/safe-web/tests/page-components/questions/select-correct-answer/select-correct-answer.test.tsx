import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SelectCorrectAnswer from "../../../../src/page-components/questions/select-correct-answer/select-correct-answer";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("SelectCorrectAnswer Component", () => {
    it("should render question title and choices with question prop", () => {
        render(
            <SelectCorrectAnswer
                question={{
                    question: "Select the odd one out",
                    answers: ["Option 1", "Option 2"],
                }}
                showAnswer={false}
            />
        );

        expect(screen.getByText("Select the odd one out")).toBeInTheDocument();
        expect(screen.getByText("Option 1")).toBeInTheDocument();
        expect(screen.getByText("Option 2")).toBeInTheDocument();
    });

    it("should render grouped items, illustration and handle click", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER,
            items: [
                {
                    questionIndex: 1,
                    question: "Czy to jest hejt?",
                    answers: ["Tak", "Nie"],
                    media: [
                        {
                            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                            url: "https://safe-web.example.com/assets/report_fake_profile.jpg",
                        },
                    ],
                },
            ],
        };

        render(
            <SelectCorrectAnswer
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.getByText("Czy to jest hejt?")).toBeInTheDocument();
        const img = screen.getByRole("img");
        expect(img).toHaveAttribute("src", "/cdn/assets/courses/2/report_fake_profile.jpg");

        const yesBtn = screen.getByText("Tak");
        fireEvent.click(yesBtn);
        expect(handleSelect).toHaveBeenCalledWith(1, "Tak");
    });

    it("should prioritize local selection on click over existingScore", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER,
            items: [
                {
                    questionIndex: 0,
                    question: "Do you agree?",
                    description: "Technical instructions that should not be visible",
                    answers: ["Yes", "No"],
                },
            ],
        };

        render(
            <SelectCorrectAnswer
                group={group}
                playerScores={[{ module: 2, question: 0, response: "No", points: 0 }]}
                onSelectAnswer={handleSelect}
            />
        );

        // Technical description should NOT be rendered
        expect(screen.queryByText("Technical instructions that should not be visible")).not.toBeInTheDocument();

        // Initially "No" is selected
        const yesBtn = screen.getByRole("button", { name: "Yes" });
        fireEvent.click(yesBtn);

        expect(handleSelect).toHaveBeenCalledWith(0, "Yes");
    });

    it("should hide media when isSummary is true and highlight correct answer on showAnswer", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER,
            items: [
                {
                    questionIndex: 0,
                    question: "Summary question",
                    answers: ["Yes", "No"],
                    correctAnswer: "Yes",
                    media: [
                        {
                            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                            url: "https://safe-web.example.com/assets/img.jpg",
                        },
                    ],
                },
            ],
        };

        const { rerender } = render(
            <SelectCorrectAnswer
                group={group}
                isSummary={true}
                showAnswer={false}
            />
        );

        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        rerender(
            <SelectCorrectAnswer
                group={group}
                isSummary={true}
                showAnswer={true}
            />
        );

        const yesBtn = screen.getByRole("button", { name: "Yes" });
        expect(yesBtn.className).toContain("violet");
    });
});
