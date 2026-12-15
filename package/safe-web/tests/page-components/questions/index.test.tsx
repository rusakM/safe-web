import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import QuestionRenderer from "../../../src/page-components/questions/index";
import { TYPES_ENUM } from "../../../src/helpers/constants/course";

describe("QuestionRenderer Component", () => {
    it("should render SingleChoose when type is SINGLE_CHOOSE", () => {
        render(
            <QuestionRenderer
                question={{
                    type: TYPES_ENUM.SINGLE_CHOOSE,
                    question: "Rate your security level",
                }}
                showAnswer={false}
            />
        );
        expect(screen.getByText("Rate your security level")).toBeInTheDocument();
        expect(screen.getByText("1")).toBeInTheDocument();
    });

    it("should render TrueFalse when type is TRUE_FALSE", () => {
        render(
            <QuestionRenderer
                question={{
                    type: TYPES_ENUM.TRUE_FALSE,
                    question: "Passwords should be shared",
                    answers: ["True", "False"],
                }}
                showAnswer={false}
            />
        );
        expect(screen.getByText("Passwords should be shared")).toBeInTheDocument();
        expect(screen.getByText("True")).toBeInTheDocument();
        expect(screen.getByText("False")).toBeInTheDocument();
    });

    it("should render ContentText and ContentVideo from group", () => {
        const { rerender } = render(
            <QuestionRenderer
                group={{
                    type: TYPES_ENUM.CONTENT_TEXT,
                    items: [
                        {
                            questionIndex: 0,
                            question: "Wstęp do teorii",
                            description: "Opis teoretyczny",
                        },
                    ],
                }}
                showAnswer={false}
            />
        );
        expect(screen.getByText("Wstęp do teorii")).toBeInTheDocument();

        rerender(
            <QuestionRenderer
                group={{
                    type: TYPES_ENUM.CONTENT_VIDEO,
                    items: [
                        {
                            questionIndex: 1,
                            question: "Wideo demonstracyjne",
                            media: [{ type: "VIDEO", url: "/media/courses/course2/demo_video.mp4" }],
                        },
                    ],
                }}
                showAnswer={false}
            />
        );
        expect(screen.getByText("Wideo demonstracyjne")).toBeInTheDocument();
    });
});
