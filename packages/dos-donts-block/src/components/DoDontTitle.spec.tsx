/* (c) Copyright Frontify Ltd., all rights reserved. */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DoDontType, type DoDontTitleProps } from '../types';

import DoDontTitle from './DoDontTitle';

const defaultProps: DoDontTitleProps = {
    id: 'item-1',
    type: DoDontType.Do,
    typeLabel: 'Do:',
    title: 'Title',
    editing: true,
    headingColor: '#000',
    onChangeItem: vi.fn(),
};

describe('DoDontTitle', () => {
    it('should announce the type label in front of the title in view mode', () => {
        render(<DoDontTitle {...defaultProps} editing={false} typeLabel="Richtig:" />);

        expect(screen.getByRole('heading', { name: 'Richtig: Title' })).toBeInTheDocument();
    });

    it('should announce the type label of an item without a title in view mode', () => {
        render(<DoDontTitle {...defaultProps} editing={false} typeLabel="Richtig:" title="" />);

        expect(screen.getByText('Richtig:')).toBeInTheDocument();
    });

    it('should name the title field by the type, not by the type label, in edit mode', () => {
        render(<DoDontTitle {...defaultProps} type={DoDontType.Dont} typeLabel="Falsch:" />);

        expect(screen.getByRole('textbox', { name: "Title of don't item" })).toBeInTheDocument();
    });

    it('should keep the same focused textarea after a blur saves a changed title', () => {
        const onChangeItem = vi.fn();
        const { rerender } = render(<DoDontTitle {...defaultProps} onChangeItem={onChangeItem} />);
        const textarea = screen.getByDisplayValue('Title');

        textarea.focus();
        fireEvent.change(textarea, { target: { value: 'Typed title' } });
        fireEvent.blur(textarea);
        rerender(<DoDontTitle {...defaultProps} onChangeItem={onChangeItem} title="Typed title" />);

        expect(onChangeItem).toHaveBeenCalledExactlyOnceWith('item-1', { title: 'Typed title' });
        expect(screen.getByDisplayValue('Typed title')).toBe(textarea);
        expect(textarea).toHaveFocus();
    });

    it('should not save while typing when onChangeItem changes identity', () => {
        const onChangeItem = vi.fn();
        const { rerender } = render(<DoDontTitle {...defaultProps} onChangeItem={onChangeItem} />);

        fireEvent.change(screen.getByDisplayValue('Title'), { target: { value: 'Typed title' } });
        rerender(<DoDontTitle {...defaultProps} onChangeItem={vi.fn()} />);

        expect(onChangeItem).not.toHaveBeenCalled();
        expect(screen.getByDisplayValue('Typed title')).toBeInTheDocument();
    });

    it('should show a title that changed from outside', () => {
        const { rerender } = render(<DoDontTitle {...defaultProps} />);

        rerender(<DoDontTitle {...defaultProps} title="Updated title" />);

        expect(screen.getByDisplayValue('Updated title')).toBeInTheDocument();
    });

    it('should save a typed title shortly after typing stops, without a blur', () => {
        vi.useFakeTimers();
        try {
            const onChangeItem = vi.fn();
            render(<DoDontTitle {...defaultProps} onChangeItem={onChangeItem} />);

            fireEvent.change(screen.getByDisplayValue('Title'), { target: { value: 'Typed' } });
            vi.advanceTimersByTime(499);
            fireEvent.change(screen.getByDisplayValue('Typed'), { target: { value: 'Typed title' } });
            vi.advanceTimersByTime(499);

            expect(onChangeItem).not.toHaveBeenCalled();

            vi.advanceTimersByTime(1);

            expect(onChangeItem).toHaveBeenCalledExactlyOnceWith('item-1', { title: 'Typed title' });
        } finally {
            vi.useRealTimers();
        }
    });

    it('should not postpone the debounced save when onChangeItem changes identity while typing', () => {
        vi.useFakeTimers();
        try {
            const onChangeItem = vi.fn();
            const { rerender } = render(<DoDontTitle {...defaultProps} onChangeItem={vi.fn()} />);

            fireEvent.change(screen.getByDisplayValue('Title'), { target: { value: 'Typed title' } });
            vi.advanceTimersByTime(300);
            rerender(<DoDontTitle {...defaultProps} onChangeItem={onChangeItem} />);
            vi.advanceTimersByTime(200);

            expect(onChangeItem).toHaveBeenCalledExactlyOnceWith('item-1', { title: 'Typed title' });
        } finally {
            vi.useRealTimers();
        }
    });
});
