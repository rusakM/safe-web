import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CourseModulesPath from '../../../../src/page-components/course/course-modules-path/course-modules-path';
import type { IModuleStats } from '../../../../src/types/course';

describe('CourseModulesPath Component', () => {
    it('should render 7 module nodes and handle section select via click', () => {
        const handleSelect = vi.fn();
        render(<CourseModulesPath onSelectSection={handleSelect} />);

        for (let i = 1; i <= 7; i++) {
            expect(screen.getByAltText(`Module Section ${i}`)).toBeInTheDocument();
        }

        const firstNode = screen.getByAltText('Module Section 1');
        fireEvent.click(firstNode);
        expect(handleSelect).toHaveBeenCalledWith(0);
    });

    it('should handle keyboard enter activation', () => {
        const handleSelect = vi.fn();
        render(<CourseModulesPath onSelectSection={handleSelect} />);

        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(7);

        fireEvent.keyDown(buttons[1], { key: 'Enter', code: 'Enter' });
        expect(handleSelect).toHaveBeenCalledWith(1);
    });

    it('should reflect module statuses (NOT_STARTED, PENDING, COMPLETED)', () => {
        const modulesStats: IModuleStats[] = [
            { module: 1, status: 'COMPLETED' },
            { module: 2, status: 'PENDING' },
            { module: 3, status: 'NOT_STARTED' },
        ];

        render(<CourseModulesPath modulesStats={modulesStats} />);

        const buttons = screen.getAllByRole('button');
        expect(buttons[0]).toHaveAttribute('data-status', 'COMPLETED');
        expect(buttons[1]).toHaveAttribute('data-status', 'PENDING');
        expect(buttons[2]).toHaveAttribute('data-status', 'NOT_STARTED');

        const completedIcon = screen.getByAltText('Module Section 1');
        expect(completedIcon.className).toContain('iconCompleted');

        const pendingIcon = screen.getByAltText('Module Section 2');
        expect(pendingIcon.className).not.toContain('iconCompleted');
    });
});
