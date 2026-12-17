import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import Confirm from '../../../src/pages/confirm/confirm';
import { renderWithProviders } from '../../test-utils';

describe('Confirm Page', () => {
    it('should render verification code input and confirm button', () => {
        renderWithProviders(<Confirm />);
        expect(screen.getByText('signin.confirm.header.enter-code')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('signin.confirm.input-placeholder')).toBeInTheDocument();
        expect(screen.getByText('main.confirm')).toBeInTheDocument();
    });

    it('should render imgCode, violet Confirm button and grey gradient Back button', () => {
        renderWithProviders(<Confirm />);
        const img = screen.getByAltText('Login confirm');
        const confirmButton = screen.getByRole('button', { name: 'main.confirm' });
        const backButton = screen.getByRole('button', { name: 'main.back' });

        expect(img.className).toMatch(/imgCode/);
        expect(confirmButton.className).toMatch(/violet/);
        expect(confirmButton.className).toMatch(/authButton/);

        expect(backButton.className).toMatch(/grey/);
        expect(backButton.className).toMatch(/gradient/);
        expect(backButton.className).toMatch(/authButton/);
    });

    it('should render error message without nested p tags', () => {
        renderWithProviders(<Confirm />, {
            preloadedState: {
                user: {
                    currentUser: null,
                    isFetching: false,
                    signInEmail: 'test@example.com',
                    userError: 'INCORRECT_VERIFICATION_CODE',
                },
            },
        });
        const errorText = screen.getByText('errors.incorrect_verification_code');
        expect(errorText.tagName).toBe('P');
        expect(errorText.parentElement?.tagName).not.toBe('P');
    });
});
