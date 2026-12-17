import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import FillRegisterData from '../../../src/pages/fill-register-data/fill-register-data';
import { renderWithProviders } from '../../test-utils';

describe('FillRegisterData Page', () => {
    it('should render first name, last name, and country inputs', () => {
        renderWithProviders(<FillRegisterData />);
        expect(screen.getByText('sign-up.fill-register-data')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('sign-up.register-form.first-name')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('sign-up.register-form.last-name')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('sign-up.register-form.country')).toBeInTheDocument();
    });

    it('should render violet Confirm button and grey gradient Back button (not white)', () => {
        renderWithProviders(<FillRegisterData />);
        const confirmButton = screen.getByRole('button', { name: 'main.confirm' });
        const backButton = screen.getByRole('button', { name: 'main.back' });

        expect(confirmButton.className).toMatch(/violet/);
        expect(confirmButton.className).toMatch(/authButton/);

        expect(backButton.className).toMatch(/grey/);
        expect(backButton.className).toMatch(/gradient/);
        expect(backButton.className).not.toMatch(/white/);
        expect(backButton.className).toMatch(/authButton/);
    });
});
