import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Popup from '../../../src/components/popup/popup';

describe('Popup Component', () => {
    it('should render children content inside popup', () => {
        render(
            <Popup visible={true}>
                <div>Modal dialog body</div>
            </Popup>
        );
        expect(screen.getByText('Modal dialog body')).toBeInTheDocument();
    });

    it('should render close button when showCloseButton and onClose are provided and call onClose on click', () => {
        const onClose = vi.fn();
        render(
            <Popup visible={true} onClose={onClose} showCloseButton={true}>
                <div>Closable body</div>
            </Popup>
        );

        const closeButton = screen.getByRole('button', { name: 'Close' });
        fireEvent.click(closeButton);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when Escape is pressed while visible', () => {
        const onClose = vi.fn();
        const { rerender } = render(
            <Popup visible={false} onClose={onClose}>
                <div>Hidden body</div>
            </Popup>
        );

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).not.toHaveBeenCalled();

        rerender(
            <Popup visible={true} onClose={onClose}>
                <div>Visible body</div>
            </Popup>
        );

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when clicking backdrop directly, but not when clicking dialog content', () => {
        const onClose = vi.fn();
        const { container } = render(
            <Popup visible={true} onClose={onClose}>
                <div>Dialog body</div>
            </Popup>
        );

        fireEvent.click(screen.getByText('Dialog body'));
        expect(onClose).not.toHaveBeenCalled();

        const backdrop = container.querySelector('aside');
        expect(backdrop).not.toBeNull();
        if (backdrop) {
            fireEvent.click(backdrop);
        }
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
