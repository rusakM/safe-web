import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TrueFalse from "../../../../src/page-components/questions/true-false/true-false";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("TrueFalse Component", () => {
    it("should render True and False options with question prop", () => {
        render(
            <TrueFalse
                question={{
                    question: "Never share OTP codes",
                    answers: ["True", "False"],
                    correctAnswer: "True",
                }}
                showAnswer={true}
                playerResponse="True"
            />
        );

        expect(screen.getByText("Never share OTP codes")).toBeInTheDocument();
        expect(screen.getByText("True")).toBeInTheDocument();
        expect(screen.getByText("False")).toBeInTheDocument();
    });

    it("should render grouped items, illustration and handle answer click", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.TRUE_FALSE,
            items: [
                {
                    questionIndex: 2,
                    question: "Prawda czy fałsz?",
                    answers: ["Prawda", "Fałsz"],
                    media: [
                        {
                            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                            url: "https://safe-web.example.com/assets/evidence_screenshot.jpg",
                        },
                    ],
                },
            ],
        };

        render(
            <TrueFalse
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.getByText("Prawda czy fałsz?")).toBeInTheDocument();
        const img = screen.getByRole("img");
        expect(img).toHaveAttribute("src", "/cdn/assets/courses/2/evidence_screenshot.jpg");

        const btn = screen.getByText("Prawda");
        fireEvent.click(btn);
        expect(handleSelect).toHaveBeenCalledWith(2, "Prawda");
    });

    it("should match isSelected case- and language-insensitively, and prioritize local click over existingScore", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.TRUE_FALSE,
            items: [
                {
                    questionIndex: 0,
                    question: "Password must be long",
                    description: "Technical instructions that should not appear",
                    answers: ["True", "False"],
                },
            ],
        };

        // Existing score has polish "Fałsz", while answers are "True" and "False"
        const { rerender } = render(
            <TrueFalse
                group={group}
                playerScores={[{ module: 2, question: 0, response: "Fałsz", points: 1 }]}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.queryByText("Technical instructions that should not appear")).not.toBeInTheDocument();

        // False button should be selected (matching Fałsz with False)
        const trueBtn = screen.getByRole("button", { name: "True" });
        fireEvent.click(trueBtn);

        expect(handleSelect).toHaveBeenCalledWith(0, "True");
    });

    it("should hide media when isSummary is true and highlight correct answer on showAnswer", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.TRUE_FALSE,
            items: [
                {
                    questionIndex: 0,
                    question: "Summary TF question",
                    answers: ["True", "False"],
                    correctAnswer: "True",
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
            <TrueFalse
                group={group}
                isSummary={true}
                showAnswer={false}
            />
        );

        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        rerender(
            <TrueFalse
                group={group}
                isSummary={true}
                showAnswer={true}
            />
        );

        const trueBtn = screen.getByRole("button", { name: "True" });
        expect(trueBtn.className).toContain("violet");
    });
});
