import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import * as responsive from 'react-responsive';
import Header from '../../../src/components/header/header';
import { renderWithProviders } from '../../test-utils';
import type { IUser } from '../../../src/types/user';
import { CYBER_GAME_SESSION_STORAGE_KEY } from '../../../src/types/cyber-game';
import * as cyberGameApi from '../../../src/helpers/cyber-game.api';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

describe('Header Component', () => {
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
        sessionStorage.clear();
    });

    afterEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it('should render logo and language selector button', () => {
        renderWithProviders(<Header />);
        expect(screen.getByAltText('Safe-Web Logo')).toBeInTheDocument();
        expect(screen.getByAltText('Select language')).toBeInTheDocument();
    });

    it('should render user controls and Cyber Game button immediately after SIMULATOR when logged in', () => {
        renderWithProviders(<Header />, { preloadedState: loggedInState });
        expect(screen.getByAltText('Profile')).toBeInTheDocument();

        const buttons = screen.getAllByRole('button').map((button) => button.textContent);
        const simulatorIndex = buttons.indexOf('header.menu.simulator');
        const cyberGameIndex = buttons.indexOf('Cyber Game');

        expect(simulatorIndex).toBeGreaterThan(-1);
        expect(cyberGameIndex).toBe(simulatorIndex + 1);
    });

    it('should open SimulationModal on SIMULATOR click, close on Cancel, and open new tab on Start simulation', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

        renderWithProviders(<Header />, { preloadedState: loggedInState });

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

    it('should navigate directly to /cyber-game when access status is granted', async () => {
        const accessSpy = vi
            .spyOn(cyberGameApi, 'fetchCyberGameAccessStatus')
            .mockResolvedValue({
                gateEnabled: false,
                menuVisible: true,
                granted: true,
            });

        renderWithProviders(<Header />, { preloadedState: loggedInState });

        fireEvent.click(screen.getByRole('button', { name: 'Cyber Game' }));

        await waitFor(() => {
            expect(accessSpy).toHaveBeenCalledTimes(1);
            expect(mockNavigate).toHaveBeenCalledWith('/cyber-game');
        });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should open CyberGameAccessModal when access is not granted and navigate after code verification', async () => {
        vi.spyOn(cyberGameApi, 'fetchCyberGameAccessStatus').mockResolvedValue({
            gateEnabled: true,
            menuVisible: true,
            granted: false,
        });
        vi.spyOn(cyberGameApi, 'verifyCyberGameAccessCode').mockResolvedValue({
            granted: true,
            accessToken: 'header-token',
        });

        renderWithProviders(<Header />, { preloadedState: loggedInState });

        fireEvent.click(screen.getByRole('button', { name: 'Cyber Game' }));

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Cyber Game' })).toBeInTheDocument();
        });

        fireEvent.change(screen.getByPlaceholderText('Access code'), {
            target: { value: 'SECRET-CODE' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/cyber-game');
        });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should clear stored cyber game token on logout', () => {
        sessionStorage.setItem(CYBER_GAME_SESSION_STORAGE_KEY, 'stored-token');

        renderWithProviders(<Header />, { preloadedState: loggedInState });

        fireEvent.click(screen.getByAltText('Profile'));
        fireEvent.click(screen.getByText('Header.menu.logout'));

        expect(sessionStorage.getItem(CYBER_GAME_SESSION_STORAGE_KEY)).toBeNull();
    });

    it('should hide Profile icon on mobile and include user profile and logout inside hamburger menu', () => {
        vi.spyOn(responsive, 'useMediaQuery').mockReturnValue(true);
        sessionStorage.setItem(CYBER_GAME_SESSION_STORAGE_KEY, 'mobile-token');

        renderWithProviders(<Header />, { preloadedState: loggedInState });

        expect(screen.queryByAltText('Profile')).not.toBeInTheDocument();
        expect(screen.getByAltText('Select language')).toBeInTheDocument();

        const menuIcon = screen.getByAltText('Menu');
        fireEvent.click(menuIcon);

        expect(screen.getByText('Header.menu.user-profile')).toBeInTheDocument();
        expect(screen.getByText('Header.menu.logout')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Header.menu.user-profile'));
        expect(mockNavigate).toHaveBeenCalledWith('/my-profile');
        expect(screen.queryByText('Header.menu.user-profile')).not.toBeInTheDocument();

        fireEvent.click(screen.getByAltText('Menu'));
        fireEvent.click(screen.getByText('Header.menu.logout'));
        expect(sessionStorage.getItem(CYBER_GAME_SESSION_STORAGE_KEY)).toBeNull();
        expect(screen.queryByText('Header.menu.logout')).not.toBeInTheDocument();
    });
});
