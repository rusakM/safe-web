import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import Materials from '../../../src/pages/materials/materials';
import { renderWithProviders } from '../../test-utils';
import { LocalesEnum } from '../../../src/helpers/constants/translations';
import type { IMaterial } from '../../../src/types/material';

vi.mock('react-pdf', () => ({
    Document: ({ children }: any) => <div>{children}</div>,
    Page: () => <div>PDF Page Mock</div>,
    pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
}));

const createMockMaterial = (materialNumber: number): IMaterial => ({
    _id: `mat-${materialNumber}`,
    materialNumber,
    names: {
        [LocalesEnum.en]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.pl]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.el]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.fr]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.it]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.pt]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.sl]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
        [LocalesEnum.sv]: { name: `guide-${materialNumber}.pdf`, pages: materialNumber === 1 ? 3 : 10 + materialNumber },
    },
    translation: `guide-${materialNumber}`,
});

const mockMaterial: IMaterial = createMockMaterial(1);
const allMockMaterials: IMaterial[] = [1, 2, 3, 4, 5, 6, 7].map(createMockMaterial);

describe('Materials Page', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn().mockResolvedValue({
            ok: true,
            blob: () => Promise.resolve(new Blob(['pdf content'])),
        } as any);
        globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
        globalThis.URL.revokeObjectURL = vi.fn();
    });

    it('should render header and materials list', () => {
        renderWithProviders(<Materials />, {
            preloadedState: {
                materials: {
                    materials: [mockMaterial],
                    isLoading: false,
                    error: null,
                } as any,
            },
        });

        expect(screen.getByText('manuals.header')).toBeInTheDocument();
        expect(screen.getByText('landing-page.carousel.fake-news')).toBeInTheDocument();
    });

    it('should open and close Flipbook viewer when resize action is clicked', () => {
        renderWithProviders(<Materials />, {
            preloadedState: {
                materials: {
                    materials: [mockMaterial],
                    isLoading: false,
                    error: null,
                } as any,
            },
        });

        // Click on the resize/open button of the first card
        const resizeBtns = screen.getAllByTitle('manuals.placeholder.open');
        expect(resizeBtns.length).toBeGreaterThan(0);
        fireEvent.click(resizeBtns[0]);

        // Flipbook should be open now with pagination
        expect(screen.getByText('1/3')).toBeInTheDocument();

        // Close flipbook
        const closeBtn = screen.getByLabelText('Close');
        fireEvent.click(closeBtn);

        // Flipbook should be closed
        expect(screen.queryByText('1/3')).not.toBeInTheDocument();
    });

    it('should render all 7 handbook cards including history-cybersecurity', () => {
        renderWithProviders(<Materials />, {
            preloadedState: {
                materials: {
                    materials: allMockMaterials,
                    isLoading: false,
                    error: null,
                } as any,
            },
        });

        const expectedKeys = [
            'landing-page.carousel.fake-news',
            'landing-page.carousel.cyberbullying',
            'landing-page.carousel.internet-scam',
            'landing-page.carousel.online-threats1',
            'landing-page.carousel.online-threats2',
            'landing-page.carousel.web-securely',
            'landing-page.carousel.history-cybersecurity',
        ];

        expectedKeys.forEach((key) => {
            expect(screen.getByText(key)).toBeInTheDocument();
        });
        expect(screen.getAllByTitle('manuals.placeholder.open')).toHaveLength(7);
    });

    it('should open the matching materialNumber for 4th and 7th cards', () => {
        renderWithProviders(<Materials />, {
            preloadedState: {
                materials: {
                    materials: allMockMaterials,
                    isLoading: false,
                    error: null,
                } as any,
            },
        });

        const openBtns = screen.getAllByTitle('manuals.placeholder.open');
        expect(openBtns).toHaveLength(7);

        // 4th card -> materialNumber 4 (pages: 14)
        fireEvent.click(openBtns[3]);
        expect(screen.getByText('1/14')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Close'));

        // 7th card -> materialNumber 7 (pages: 17)
        fireEvent.click(openBtns[6]);
        expect(screen.getByText('1/17')).toBeInTheDocument();
    });
});
