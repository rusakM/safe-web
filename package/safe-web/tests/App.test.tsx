import React, { Suspense } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import App from '../src/App';
import { renderWithProviders } from './test-utils';
import { UserRoleEnum } from '../src/types/user';
import * as cyberGameApi from '../src/helpers/cyber-game.api';

describe('App Component', () => {
    it('should render LandingPage on root route "/" for unauthenticated user', () => {
        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/',
                preloadedState: {
                    user: {
                        currentUser: null,
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        // Header and hero elements should be present
        expect(screen.getByText('landing-page.header1')).toBeInTheDocument();
        expect(screen.getByText('landing-page.buttons.login')).toBeInTheDocument();
    });

    it('should redirect unauthenticated users away from protected route "/my-profile" to "/"', () => {
        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/my-profile',
                preloadedState: {
                    user: {
                        currentUser: null,
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        // Because unauthenticated users are redirected to '/', LandingPage is shown
        expect(screen.getByText('landing-page.header1')).toBeInTheDocument();
    });

    it('should allow authenticated users on protected route', async () => {
        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/courses',
                preloadedState: {
                    user: {
                        currentUser: {
                            _id: 'u1',
                            email: 'user@safeweb.org',
                            firstName: 'Anna',
                            lastName: 'Nowak',
                            role: UserRoleEnum.STUDENT,
                            isEnabled: true,
                        },
                        isLoading: false,
                        error: null,
                    } as any,
                    course: {
                        coursesList: [],
                        playerCourses: [],
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        // Courses page should load
        expect(await screen.findByText('manuals.header')).toBeInTheDocument();
    });

    it('should redirect unauthenticated users away from "/simulation" to "/"', () => {
        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/simulation',
                preloadedState: {
                    user: {
                        currentUser: null,
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        expect(screen.getByText('landing-page.header1')).toBeInTheDocument();
    });

    it('should render Simulation page on "/simulation" for authenticated users', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: false,
            status: 404,
            headers: new Headers(),
            text: async () => '',
            json: async () => ({}),
        } as unknown as Response);

        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/simulation',
                preloadedState: {
                    user: {
                        currentUser: {
                            _id: 'u1',
                            email: 'user@safeweb.org',
                            firstName: 'Anna',
                            lastName: 'Nowak',
                            role: UserRoleEnum.STUDENT,
                            isEnabled: true,
                        },
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        expect(await screen.findByAltText('SafeWeb Logo')).toBeInTheDocument();
        expect(
            screen.getAllByRole('button', { name: 'Back to SafeWeb' }).length
        ).toBeGreaterThanOrEqual(1);
        vi.restoreAllMocks();
    });

    it('should redirect unauthenticated users away from "/cyber-game" to "/"', () => {
        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/cyber-game',
                preloadedState: {
                    user: {
                        currentUser: null,
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        expect(screen.getByText('landing-page.header1')).toBeInTheDocument();
    });

    it('should render CyberGame page on "/cyber-game" for authenticated users', async () => {
        const accessSpy = vi
            .spyOn(cyberGameApi, 'fetchCyberGameAccessStatus')
            .mockResolvedValue({
                gateEnabled: true,
                menuVisible: true,
                granted: false,
            });

        renderWithProviders(
            <Suspense fallback={<div>Loading...</div>}>
                <App />
            </Suspense>,
            {
                route: '/cyber-game',
                preloadedState: {
                    user: {
                        currentUser: {
                            _id: 'u1',
                            email: 'user@safeweb.org',
                            firstName: 'Anna',
                            lastName: 'Nowak',
                            role: UserRoleEnum.STUDENT,
                            isEnabled: true,
                        },
                        isLoading: false,
                        error: null,
                    } as any,
                },
            }
        );

        expect(await screen.findByRole('heading', { name: 'Cyber Game' })).toBeInTheDocument();
        expect(accessSpy).toHaveBeenCalledTimes(1);
        vi.restoreAllMocks();
    });
});
