import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import LandingPage from '../../../src/pages/landing-page/landing-page';
import { renderWithProviders } from '../../test-utils';
import type { IUser } from '../../../src/types/user';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

describe('LandingPage Page', () => {
    const loggedInState = {
        user: {
            currentUser: { _id: 'u1', email: 'test@example.com', firstName: 'Jan' } as IUser,
            isFetching: false,
            signInEmail: '',
            userError: '',
        },
    };

    beforeEach(() => {
        mockNavigate.mockReset();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should render main hero header and login button when user is not logged in', () => {
        renderWithProviders(<LandingPage />);
        expect(screen.getByText('landing-page.header1')).toBeInTheDocument();
        expect(screen.getByText('landing-page.buttons.login')).toBeInTheDocument();
        expect(screen.getByText('landing-page.header3')).toBeInTheDocument();
    });

    it('should navigate GO TO THE TEACHER GUIDES to /signin when logged out and /materials when logged in', () => {
        const { unmount } = renderWithProviders(<LandingPage />);
        fireEvent.click(screen.getByRole('button', { name: 'landing-page.buttons.teachers-guides' }));
        expect(mockNavigate).toHaveBeenCalledWith('/signin');
        unmount();

        mockNavigate.mockReset();
        renderWithProviders(<LandingPage />, { preloadedState: loggedInState });
        fireEvent.click(screen.getByRole('button', { name: 'landing-page.buttons.teachers-guides' }));
        expect(mockNavigate).toHaveBeenCalledWith('/materials');
    });

    it('should navigate GO TO SIMULATION to /signin when logged out and open SimulationModal when logged in', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        const { unmount } = renderWithProviders(<LandingPage />);

        fireEvent.click(screen.getByRole('button', { name: 'landing-page.buttons.simulation' }));
        expect(mockNavigate).toHaveBeenCalledWith('/signin');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        unmount();

        mockNavigate.mockReset();
        renderWithProviders(<LandingPage />, { preloadedState: loggedInState });
        fireEvent.click(screen.getByRole('button', { name: 'landing-page.buttons.simulation' }));

        expect(mockNavigate).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Ready to explore the simulation?' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Start simulation' }));
        expect(openSpy).toHaveBeenCalledWith('/simulation', '_blank', 'noopener,noreferrer');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should open blog URL in a new tab on GO TO BLOG click', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        renderWithProviders(<LandingPage />);

        fireEvent.click(screen.getByRole('button', { name: 'landing-page.blog-btn' }));
        expect(openSpy).toHaveBeenCalledWith('https://safeweb.um.si/', '_blank', 'noopener,noreferrer');
    });

    it('should advance instruction slide when clicking the instruction image', () => {
        renderWithProviders(<LandingPage />);

        const instructionImg = screen.getByAltText('instruction') as HTMLImageElement;
        const initialSrc = instructionImg.getAttribute('src');
        expect(screen.getByText('landing-page.instruction1')).toBeInTheDocument();

        fireEvent.click(instructionImg);

        expect(screen.getByText('landing-page.instruction2')).toBeInTheDocument();
        expect(instructionImg.getAttribute('src')).not.toBe(initialSrc);
    });
});
