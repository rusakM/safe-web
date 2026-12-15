import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ContentText from "../../../../src/page-components/questions/content-text/content-text";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("ContentText Component", () => {
    it("should render text-only sections when no media exists", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.CONTENT_TEXT,
            items: [
                {
                    questionIndex: 0,
                    question: "Czym jest cyberprzemoc?",
                    description: "Cyberprzemoc to forma nękania.",
                },
                {
                    questionIndex: 1,
                    question: "Rodzaje zagrożeń",
                    description: "Wyróżniamy hejt i podszywanie się.",
                },
            ],
        };

        render(<ContentText group={group} />);

        expect(screen.getByText("Czym jest cyberprzemoc?")).toBeInTheDocument();
        expect(screen.getByText("Cyberprzemoc to forma nękania.")).toBeInTheDocument();
        expect(screen.getByText("Rodzaje zagrożeń")).toBeInTheDocument();
        expect(screen.getByText("Wyróżniamy hejt i podszywanie się.")).toBeInTheDocument();
        expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("should render 2-column layout with pictures when media is present", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.CONTENT_TEXT,
            items: [
                {
                    questionIndex: 0,
                    question: "Rozpoznawanie hejtu",
                    description: "Przykłady komentarzy",
                    media: [
                        {
                            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                            url: "https://safe-web.example.com/assets/criticism_vs_hate.jpg",
                            name: "criticism_vs_hate.jpg",
                        },
                    ],
                },
            ],
        };

        render(<ContentText group={group} />);

        expect(screen.getByText("Rozpoznawanie hejtu")).toBeInTheDocument();
        const img = screen.getByRole("img");
        expect(img).toBeInTheDocument();
        expect(img).toHaveAttribute("src", "/cdn/assets/courses/2/criticism_vs_hate.jpg");
    });
});
