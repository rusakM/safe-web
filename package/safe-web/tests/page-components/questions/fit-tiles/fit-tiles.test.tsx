import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FitTiles from "../../../../src/page-components/questions/fit-tiles/fit-tiles";
import { constantsCourse } from "../../../../src/helpers/constants";
import type { IQuestionScreenGroup } from "../../../../src/types/course";

describe("FitTiles Component", () => {
    it("should render question title and all tiles", () => {
        render(
            <FitTiles
                question={{
                    question: "Match terms to definitions",
                    answers: ["Phishing", "Malware"],
                }}
                showAnswer={false}
            />
        );

        expect(screen.getByText("Match terms to definitions")).toBeInTheDocument();
        expect(screen.getByText("Phishing")).toBeInTheDocument();
        expect(screen.getByText("Malware")).toBeInTheDocument();
    });

    it("should pair two tiles, show pair number, and submit answer when all tiles paired", () => {
        const handleSelect = vi.fn();
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.FIT_TILES,
            items: [
                {
                    questionIndex: 4,
                    question: "Dopasuj pary",
                    answers: ["Pojęcie 1", "Definicja 1", "Pojęcie 2", "Definicja 2"],
                },
            ],
        };

        render(
            <FitTiles
                group={group}
                showAnswer={false}
                onSelectAnswer={handleSelect}
            />
        );

        const tile0 = screen.getByText("Pojęcie 1");
        const tile1 = screen.getByText("Definicja 1");
        const tile2 = screen.getByText("Pojęcie 2");
        const tile3 = screen.getByText("Definicja 2");

        // Pair 1: tile 0 and tile 1
        fireEvent.click(tile0);
        fireEvent.click(tile1);

        const pairOnes = screen.getAllByText("1");
        expect(pairOnes.length).toBeGreaterThanOrEqual(2);
        expect(handleSelect).not.toHaveBeenCalled();

        // Pair 2: tile 2 and tile 3
        fireEvent.click(tile2);
        fireEvent.click(tile3);

        expect(handleSelect).toHaveBeenCalledWith(
            4,
            JSON.stringify([
                [0, 1],
                [2, 3],
            ])
        );
    });

    it("should unpair when clicking an already paired tile", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.FIT_TILES,
            items: [
                {
                    questionIndex: 0,
                    question: "Dopasuj pary",
                    answers: ["A", "B"],
                },
            ],
        };

        render(<FitTiles group={group} showAnswer={false} />);

        const tileA = screen.getByText("A");
        const tileB = screen.getByText("B");

        fireEvent.click(tileA);
        fireEvent.click(tileB);
        expect(screen.getAllByText("1")).toHaveLength(2);

        // Click tileA to unpair
        fireEvent.click(tileA);
        expect(screen.queryByText("1")).not.toBeInTheDocument();
    });

    it("should hide question title in summary mode and load correct pairs when showAnswer is true", () => {
        const group: IQuestionScreenGroup = {
            type: constantsCourse.TYPES_ENUM.FIT_TILES,
            items: [
                {
                    questionIndex: 0,
                    question: "Summary fit tiles question",
                    answers: ["A", "B", "C", "D"],
                    correctAnswer: JSON.stringify([[0, 1], [2, 3]]),
                },
            ],
        };

        render(
            <FitTiles
                group={group}
                isSummary={true}
                showAnswer={true}
            />
        );

        // Title should be hidden in summary mode
        expect(screen.queryByText("Summary fit tiles question")).not.toBeInTheDocument();

        // Pairs 1 and 2 should be displayed from correctAnswer
        const pairOnes = screen.getAllByText("1");
        const pairTwos = screen.getAllByText("2");
        expect(pairOnes).toHaveLength(2);
        expect(pairTwos).toHaveLength(2);
    });
});
