import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CourseCard from '../../../src/components/course-card/course-card';

describe('CourseCard Component', () => {
    it('should render header and description and trigger start', () => {
        const handleStart = vi.fn();
        render(
            <CourseCard
                header="Module 1: Safe Browsing"
                description="Learn how to spot phishing"
                start={handleStart}
            />
        );
        expect(screen.getByText('Module 1: Safe Browsing')).toBeInTheDocument();
        expect(screen.getByText('Learn how to spot phishing')).toBeInTheDocument();

        fireEvent.click(screen.getByText('course.buttons.start'));
        expect(handleStart).toHaveBeenCalledTimes(1);
    });

    it('should show restart button when status is completed', () => {
        render(
            <CourseCard
                header="Completed Course"
                status="completed"
            />
        );
        expect(screen.getByText(/Rozpocznij ponownie|course\.buttons\.restart/)).toBeInTheDocument();
    });

    it('should show and handle results button when status is pending or completed and showResults is provided', () => {
        const handleResults = vi.fn();
        render(
            <CourseCard
                header="Pending Course"
                status="pending"
                showResults={handleResults}
            />
        );
        const resultsBtn = screen.getByText(/Pokaż wyniki|course\.buttons\.show\.results/);
        expect(resultsBtn).toBeInTheDocument();

        fireEvent.click(resultsBtn);
        expect(handleResults).toHaveBeenCalledTimes(1);
    });

    it('should not show results button when status is not-started even if showResults is provided', () => {
        const handleResults = vi.fn();
        render(
            <CourseCard
                header="Not Started Course"
                status="not-started"
                showResults={handleResults}
            />
        );
        expect(screen.queryByText('course.buttons.show.results')).not.toBeInTheDocument();
    });
});
