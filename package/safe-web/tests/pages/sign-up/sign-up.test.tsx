import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import SignUp from '../../../src/pages/sign-up/sign-up';
import { renderWithProviders } from '../../test-utils';

describe('SignUp Page', () => {
    it('should render registration form with terms checkbox', () => {
        renderWithProviders(<SignUp />);
        expect(screen.getByPlaceholderText('E-mail')).toBeInTheDocument();
        expect(screen.getByRole('checkbox')).toBeInTheDocument();
        expect(screen.getByText('main.login-question')).toBeInTheDocument();
    });

    it('should render violet Sign up button and grey gradient Back button with authButton sizing', () => {
        renderWithProviders(<SignUp />);
        const signUpButton = screen.getByRole('button', { name: 'main.signup' });
        const backButton = screen.getByRole('button', { name: 'main.back' });

        expect(signUpButton.className).toMatch(/violet/);
        expect(signUpButton.className).toMatch(/authButton/);

        expect(backButton.className).toMatch(/grey/);
        expect(backButton.className).toMatch(/gradient/);
        expect(backButton.className).toMatch(/authButton/);
    });
});
