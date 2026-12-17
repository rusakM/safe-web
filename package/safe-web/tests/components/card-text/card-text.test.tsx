import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CardText from '../../../src/components/card-text/card-text';

describe('CardText Component', () => {
    it('should render collapsed by default and toggle expanded state on click and keyboard', () => {
        render(<CardText text="Sample long card explanation text" />);
        const card = screen.getByRole('button');
        expect(screen.getByText('Sample long card explanation text')).toBeInTheDocument();
        expect(card).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(card);
        expect(card).toHaveAttribute('aria-expanded', 'true');

        fireEvent.keyDown(card, { key: 'Enter' });
        expect(card).toHaveAttribute('aria-expanded', 'false');

        fireEvent.keyDown(card, { key: ' ' });
        expect(card).toHaveAttribute('aria-expanded', 'true');
    });

    it('should collapse when clicking outside the card', () => {
        render(
            <div>
                <CardText text="Sample long card explanation text" />
                <button type="button">Outside</button>
            </div>
        );

        const card = screen.getByRole('button', { name: 'Sample long card explanation text' });
        fireEvent.click(card);
        expect(card).toHaveAttribute('aria-expanded', 'true');

        fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));
        expect(card).toHaveAttribute('aria-expanded', 'false');
    });
});
