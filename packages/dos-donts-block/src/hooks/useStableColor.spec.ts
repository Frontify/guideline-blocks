/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Color } from '@frontify/guideline-blocks-shared';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStableColor } from './useStableColor';

const renderStableColor = (color: Color | null) =>
    renderHook((props: { color: Color | null }) => useStableColor(props.color), { initialProps: { color } });

describe('useStableColor', () => {
    it('should keep the identity of a colour whose RGBA values did not change', () => {
        const first = { red: 1, green: 2, blue: 3, alpha: 1 };
        const { result, rerender } = renderStableColor(first);

        rerender({ color: { ...first } });

        expect(result.current).toBe(first);
    });

    it('should return the new colour when an RGBA value changed', () => {
        const { result, rerender } = renderStableColor({ red: 1, green: 2, blue: 3, alpha: 1 });
        const next = { red: 1, green: 2, blue: 3, alpha: 0.5 };

        rerender({ color: next });

        expect(result.current).toBe(next);
    });

    it('should return null after a colour was removed', () => {
        const { result, rerender } = renderStableColor({ red: 1, green: 2, blue: 3, alpha: 1 });

        rerender({ color: null });

        expect(result.current).toBeNull();
    });
});
