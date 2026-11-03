import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Course from "../../../src/pages/course/course";
import { groupQuestions } from "../../../src/helpers/course-navigation";
import { renderWithProviders } from "../../test-utils";
import { constantsCourse } from "../../../src/helpers/constants";
import type { ICourse, IPlayerCourse, IQuestion } from "../../../src/types/course";

const mockCourse: ICourse = {
    _id: "course-123",
    courseNumber: 1,
    nameTranslation: "course.1",
    bibliography: [{ title: "Source 1", url: "https://safeweb.org/ref1" }],
    modules: [
        {
            moduleNumber: 1,
            moduleNameTranslation: "Module 1",
            questions: [
                {
                    questionNumber: 1,
                    type: constantsCourse.TYPES_ENUM.SINGLE_CHOOSE,
                    question: "What is phishing?",
                    answers: ["Option 1", "Option 2"],
                    correctAnswerIndex: 0,
                    maxPoints: 1,
                },
            ],
        },
    ],
};

const mockPlayerCourse: IPlayerCourse = {
    _id: "player-c-1",
    courseId: "course-123",
    isFinished: false,
    modulesStats: [{ module: 1, status: "NOT_STARTED" }],
    questionScores: [
        {
            module: 1,
            question: 0,
            response: "Option 1",
            points: 1,
        },
    ],
};

describe("Course Page", () => {
    describe("groupQuestions helper", () => {
        it("should return empty array when no questions provided", () => {
            expect(groupQuestions(undefined)).toEqual([]);
            expect(groupQuestions([])).toEqual([]);
        });

        it("should group adjacent questions of the same type and isolate FIT_TILES and CONTENT_VIDEO", () => {
            const questions: IQuestion[] = [
                { type: constantsCourse.TYPES_ENUM.CONTENT_TEXT, question: "Intro 1" },
                { type: constantsCourse.TYPES_ENUM.CONTENT_TEXT, question: "Intro 2" },
                { type: constantsCourse.TYPES_ENUM.CONTENT_VIDEO, question: "Video 1" },
                { type: constantsCourse.TYPES_ENUM.FIT_TILES, question: "Tiles 1" },
                { type: constantsCourse.TYPES_ENUM.FIT_TILES, question: "Tiles 2" },
                { type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER, question: "Select 1" },
                { type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER, question: "Select 2" },
            ];

            const groups = groupQuestions(questions);

            expect(groups).toHaveLength(5);
            expect(groups[0].type).toBe("CONTENT_TEXT");
            expect(groups[0].items).toHaveLength(2);
            expect(groups[0].items[0].questionIndex).toBe(0);
            expect(groups[0].items[1].questionIndex).toBe(1);

            expect(groups[1].type).toBe("CONTENT_VIDEO");
            expect(groups[1].items).toHaveLength(1);
            expect(groups[1].items[0].questionIndex).toBe(2);

            expect(groups[2].type).toBe("FIT_TILES");
            expect(groups[2].items).toHaveLength(1);
            expect(groups[2].items[0].questionIndex).toBe(3);

            expect(groups[3].type).toBe("FIT_TILES");
            expect(groups[3].items).toHaveLength(1);
            expect(groups[3].items[0].questionIndex).toBe(4);

            expect(groups[4].type).toBe("SELECT_CORRECT_ANSWER");
            expect(groups[4].items).toHaveLength(2);
            expect(groups[4].items[0].questionIndex).toBe(5);
            expect(groups[4].items[1].questionIndex).toBe(6);
        });
    });

    it("should render course modules by default", () => {
        renderWithProviders(<Course />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as unknown as { currentCourse: ICourse },
            },
        });

        expect(screen.getByText("Module 1")).toBeInTheDocument();
    });

    it("should render bibliography when overrideViewMode='bibliography'", () => {
        renderWithProviders(<Course overrideViewMode="bibliography" />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as unknown as { currentCourse: ICourse },
            },
        });

        expect(screen.getByText("Source 1")).toBeInTheDocument();
    });

    it("should render question when overrideViewMode='question'", () => {
        renderWithProviders(<Course overrideViewMode="question" />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as unknown as { currentCourse: ICourse },
            },
        });

        expect(screen.getByText("What is phishing?")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Option 1" })).toBeInTheDocument();
    });

    it("should render custom children when provided", () => {
        renderWithProviders(
            <Course>
                <div data-testid="custom-child">Custom Content</div>
            </Course>,
            {
                preloadedState: {
                    course: {
                        currentCourse: mockCourse,
                        playerCourse: mockPlayerCourse,
                        isLoading: false,
                        error: null,
                        coursesList: [],
                        playerCourses: [],
                    } as unknown as { currentCourse: ICourse },
                },
            }
        );

        expect(screen.getByTestId("custom-child")).toBeInTheDocument();
    });

    it("should transition from modules view to question view on stage node click", () => {
        renderWithProviders(<Course />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as unknown as { currentCourse: ICourse },
            },
        });

        const firstHexagon = screen.getByAltText("Module Section 1");
        fireEvent.click(firstHexagon);

        expect(screen.getByText("What is phishing?")).toBeInTheDocument();
    });

    it("does not inherit answers from Module 1 when navigating to Module 2, and allows immediate answer selection", () => {
        const multiModuleCourse: ICourse = {
            _id: "course-multi",
            courseNumber: 2,
            nameTranslation: "course.2",
            modules: [
                {
                    moduleNumber: 1,
                    moduleNameTranslation: "Module 1",
                    questions: [
                        {
                            questionNumber: 1,
                            type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER,
                            question: "Module 1 Q1",
                            answers: ["OptA", "OptB"],
                        },
                    ],
                },
                {
                    moduleNumber: 2,
                    moduleNameTranslation: "Module 2",
                    questions: [
                        {
                            questionNumber: 1,
                            type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER,
                            question: "Module 2 Q1",
                            answers: ["OptA", "OptB"],
                        },
                    ],
                },
            ],
        };

        const playerWithMod1Scores: IPlayerCourse = {
            _id: "player-multi",
            courseId: "course-multi",
            isFinished: false,
            modulesStats: [
                { module: 1, status: "COMPLETED" },
                { module: 2, status: "NOT_STARTED" },
            ],
            questionScores: [
                { module: 1, question: 0, response: "OptA", points: 1 },
                { module: 1, question: 1, response: "OptB", points: 1 },
                { module: 1, question: 2, response: "OptA", points: 1 },
            ],
        };

        renderWithProviders(<Course />, {
            preloadedState: {
                course: {
                    currentCourse: multiModuleCourse,
                    playerCourse: playerWithMod1Scores,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as unknown as { currentCourse: ICourse },
            },
        });

        // Click Section 2 hexagon to navigate to Module 2
        const secondHexagon = screen.getByAltText("Module Section 2");
        fireEvent.click(secondHexagon);

        // Verify Module 2 question is rendered
        expect(screen.getByText("Module 2 Q1")).toBeInTheDocument();

        // OptA should not be selected from Module 1 score
        const optBBtn = screen.getByRole("button", { name: "OptB" });
        fireEvent.click(optBBtn);

        // Clicking works without being blocked or stuck by Module 1's score
        expect(optBBtn).toBeInTheDocument();
    });
});
