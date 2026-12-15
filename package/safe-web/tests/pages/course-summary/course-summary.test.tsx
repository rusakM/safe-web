import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import CourseSummary from '../../../src/pages/course-summary/course-summary';
import { renderWithProviders } from '../../test-utils';
import { constantsCourse } from '../../../src/helpers/constants';
import type { ICourse, IPlayerCourse } from '../../../src/types/course';

const mockCourse: ICourse = {
    _id: 'c-summary-1',
    courseNumber: 1,
    nameTranslation: 'Course Summary',
    modules: [
        {
            moduleNumber: 1,
            moduleNameTranslation: 'Summary Module 1',
            questions: [
                {
                    questionNumber: 1,
                    type: constantsCourse.TYPES_ENUM.SINGLE_CHOOSE,
                    question: 'Summary Question 1?',
                    answers: ['Answer A', 'Answer B'],
                    correctAnswerIndex: 0,
                    maxPoints: 1,
                },
                {
                    questionNumber: 2,
                    type: constantsCourse.TYPES_ENUM.SINGLE_CHOOSE,
                    question: 'Info content without score',
                    answers: [],
                    maxPoints: 0, // should be skipped
                },
                {
                    questionNumber: 3,
                    type: constantsCourse.TYPES_ENUM.FIT_TILES,
                    question: 'Summary Fit Tiles Question',
                    answers: ['Pair 1A', 'Pair 1B', 'Pair 2A', 'Pair 2B'],
                    correctAnswer: '[[0,1],[2,3]]',
                    maxPoints: 2,
                }
            ]
        }
    ]
};

const mockPlayerCourse: IPlayerCourse = {
    _id: 'player-summary-1',
    courseId: 'c-summary-1',
    isFinished: true,
    questionScores: [
        {
            module: 1,
            question: 1,
            response: 'Answer A',
            points: 1,
        },
        {
            module: 1,
            question: 3,
            response: '[[0,1],[2,3]]',
            points: 2,
        }
    ]
};

describe('CourseSummary Page', () => {
    it('should render grouped section titles and question items with show answer toggle', () => {
        renderWithProviders(<CourseSummary />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as any,
            },
        });

        // Grouped section title for 2-choice questions
        expect(screen.getByText(/Prawda fałsz|course\.results\.section\.true-false/)).toBeInTheDocument();
        expect(screen.getByText('Summary Question 1?')).toBeInTheDocument();
        expect(screen.queryByText('Info content without score')).not.toBeInTheDocument();

        // Fit tiles section
        expect(screen.getByText(/Dopasowanie|course\.results\.section\.match-tiles/)).toBeInTheDocument();

        // Show answers toggle should be present
        const toggles = screen.getAllByText(/Pokaż odpowiedzi|course\.results\.show\.answers\.button/);
        expect(toggles.length).toBeGreaterThanOrEqual(1);

        // Feedback icon should be visible for scored questions in true-false section
        expect(screen.getByAltText('Correct')).toBeInTheDocument();
    });

    it('should toggle answer state when toggle is clicked', () => {
        renderWithProviders(<CourseSummary />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as any,
            },
        });

        const toggle = screen.getAllByText(/Pokaż odpowiedzi|course\.results\.show\.answers\.button/)[0];
        fireEvent.click(toggle.previousSibling as HTMLElement);
    });

    it('should handle close button click', () => {
        renderWithProviders(<CourseSummary />, {
            preloadedState: {
                course: {
                    currentCourse: mockCourse,
                    playerCourse: mockPlayerCourse,
                    isLoading: false,
                    error: null,
                    coursesList: [],
                    playerCourses: [],
                } as any,
            },
        });

        const closeBtn = screen.getByRole('button', { name: /close/i });
        expect(closeBtn).toBeInTheDocument();
        fireEvent.click(closeBtn);
    });
});
