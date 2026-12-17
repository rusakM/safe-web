import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import SignIn from '../../../src/pages/sign-in/sign-in';
import { renderWithProviders } from '../../test-utils';

describe('SignIn Page', () => {
    it('should render email input and signin buttons', () => {
        renderWithProviders(<SignIn />);
        expect(screen.getByPlaceholderText('E-mail')).toBeInTheDocument();
        expect(screen.getByText('main.register-question')).toBeInTheDocument();
        expect(screen.getByText('main.back')).toBeInTheDocument();
    });

    it('should render violet Sign in button and grey gradient Back button with authButton sizing', () => {
        renderWithProviders(<SignIn />);
        const signInButton = screen.getByRole('button', { name: 'main.signin' });
        const backButton = screen.getByRole('button', { name: 'main.back' });

        expect(signInButton.className).toMatch(/violet/);
        expect(signInButton.className).toMatch(/authButton/);
        expect(signInButton.className).not.toMatch(/action/);

        expect(backButton.className).toMatch(/grey/);
        expect(backButton.className).toMatch(/gradient/);
        expect(backButton.className).toMatch(/authButton/);
    });
});
