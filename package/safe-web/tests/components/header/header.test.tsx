import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import Header from '../../../src/components/header/header';
import { renderWithProviders } from '../../test-utils';
import type { IUser } from '../../../src/types/user';

describe('Header Component', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should render logo and language selector button', () => {
        renderWithProviders(<Header />);
        expect(screen.getByAltText('Safe-Web Logo')).toBeInTheDocument();
        expect(screen.getByAltText('Select language')).toBeInTheDocument();
    });

    it('should render user controls when user is logged in', () => {
        const preloadedState = {
            user: {
                currentUser: { _id: 'u1', email: 'test@example.com', firstName: 'Jan' } as IUser,
                isFetching: false,
                signInEmail: '',
                userError: '',
            },
        };
        renderWithProviders(<Header />, { preloadedState });
        expect(screen.getByAltText('Profile')).toBeInTheDocument();
    });

    it('should open SimulationModal on SIMULATOR click, close on Cancel, and open new tab on Start simulation', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        const preloadedState = {
            user: {
                currentUser: { _id: 'u1', email: 'test@example.com', firstName: 'Jan' } as IUser,
                isFetching: false,
                signInEmail: '',
                userError: '',
            },
        };

        renderWithProviders(<Header />, { preloadedState });

        fireEvent.click(screen.getByRole('button', { name: 'header.menu.simulator' }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { name: 'Ready to explore the simulation?' })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(openSpy).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'header.menu.simulator' }));
        fireEvent.click(screen.getByRole('button', { name: 'Start simulation' }));

        expect(openSpy).toHaveBeenCalledWith(
            '/simulation',
            '_blank',
            'noopener,noreferrer'
        );
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
