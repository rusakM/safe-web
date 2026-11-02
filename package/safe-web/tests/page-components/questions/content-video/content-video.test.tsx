import React, { act } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ContentVideo from "../../../../src/page-components/questions/content-video/content-video";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("ContentVideo Component", () => {
    it("should render video and play button with video source and texts", async () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.CONTENT_VIDEO,
            items: [
                {
                    questionIndex: 0,
                    question: "Wideo edukacyjne",
                    description: "Krótkie wprowadzenie do cyberprzemocy.",
                    media: [
                        {
                            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.VIDEO,
                            url: "https://www.youtube.com/watch?v=demo_cyberbullying_intro",
                        },
                    ],
                },
            ],
        };

        const playMock = vi.fn().mockImplementation(() => Promise.resolve());
        const pauseMock = vi.fn();
        window.HTMLMediaElement.prototype.play = playMock;
        window.HTMLMediaElement.prototype.pause = pauseMock;

        render(<ContentVideo group={group} />);

        expect(screen.getByText("Wideo edukacyjne")).toBeInTheDocument();
        expect(screen.getByText("Krótkie wprowadzenie do cyberprzemocy.")).toBeInTheDocument();

        const playButton = screen.getByRole("button", { name: "Odtwórz wideo" });
        expect(playButton).toBeInTheDocument();

        await act(async () => {
            fireEvent.click(playButton);
        });
        expect(playMock).toHaveBeenCalled();
    });

    it("should return null when no item is provided", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.CONTENT_VIDEO,
            items: [],
        };
        const { container } = render(<ContentVideo group={group} />);
        expect(container).toBeEmptyDOMElement();
    });
});
