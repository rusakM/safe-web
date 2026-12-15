import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SingleChoose from "../../../../src/page-components/questions/single-choose/single-choose";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("SingleChoose Component", () => {
    it("should render 1-10 scale buttons and handle click with question fallback", () => {
        const handleSelect = vi.fn();
        render(
            <SingleChoose
                question={{ question: "Confidence scale" }}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.getByText("Confidence scale")).toBeInTheDocument();
        const button7 = screen.getByText("7");
        fireEvent.click(button7);
        expect(handleSelect).toHaveBeenCalledWith("7");
    });

    it("should render grouped items and handle click with questionIndex", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.SINGLE_CHOOSE,
            items: [
                {
                    questionIndex: 2,
                    question: "Oceń poziom bezpieczeństwa",
                    answers: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
                },
            ],
        };

        render(
            <SingleChoose
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.getByText("Oceń poziom bezpieczeństwa")).toBeInTheDocument();
        const button5 = screen.getByText("5");
        fireEvent.click(button5);
        expect(handleSelect).toHaveBeenCalledWith(2, "5");
    });

    it("should prioritize local response on click over existingScore and not render technical description", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.SINGLE_CHOOSE,
            items: [
                {
                    questionIndex: 0,
                    question: "Rate your skills",
                    description: "Scale from 1 to 10 technical instruction",
                    answers: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
                },
            ],
        };

        render(
            <SingleChoose
                group={group}
                playerScores={[{ module: 1, question: 0, response: "3", points: 1 }]}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.queryByText("Scale from 1 to 10 technical instruction")).not.toBeInTheDocument();

        const button9 = screen.getByRole("button", { name: "9" });
        fireEvent.click(button9);

        expect(handleSelect).toHaveBeenCalledWith(0, "9");
    });

    it("should render text options for non-scale questions and highlight correct answer on showAnswer", () => {
        const handleSelect = vi.fn();
        const { rerender } = render(
            <SingleChoose
                question={{
                    question: "Text single choice?",
                    answers: ["Choice A", "Choice B", "Choice C", "Choice D"],
                    correctAnswer: "Choice B",
                }}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        expect(screen.getByText("Text single choice?")).toBeInTheDocument();
        const choiceA = screen.getByRole("button", { name: "Choice A" });
        fireEvent.click(choiceA);
        expect(handleSelect).toHaveBeenCalledWith("Choice A");

        rerender(
            <SingleChoose
                question={{
                    question: "Text single choice?",
                    answers: ["Choice A", "Choice B", "Choice C", "Choice D"],
                    correctAnswer: "Choice B",
                }}
                showAnswer={true}
                onSelectAnswer={handleSelect}
            />
        );

        const choiceB = screen.getByRole("button", { name: "Choice B" });
        expect(choiceB.className).toContain("violet");
    });
});
