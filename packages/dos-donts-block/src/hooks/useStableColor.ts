/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Color } from '@frontify/guideline-blocks-shared';
import { useMemo } from 'react';

/**
 * Keeps the identity of a colour while its RGBA values stay the same. Settings arrive as a new object on every
 * update, so without this every colour prop changes and memoised children render again.
 */
export const useStableColor = <T extends Color | null | undefined>(color: T): T => {
    const isNull = color === null;
    const isUndefined = color === undefined;
    const red = color?.red;
    const green = color?.green;
    const blue = color?.blue;
    const alpha = color?.alpha;

    // oxlint-disable-next-line @eslint-react/exhaustive-deps
    return useMemo(() => color, [isNull, isUndefined, red, green, blue, alpha]);
};
