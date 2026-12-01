/* (c) Copyright Frontify Ltd., all rights reserved. */

import { toRgbaString } from '@frontify/guideline-blocks-settings';
import { describe, expect, it } from 'vitest';

import { DEFAULTS } from '../settings';
import { type Settings } from '../types';

import { thumbnailStyle } from './assetKitHelpers';

describe('thumbnailStyle', () => {
    it('should fall back to the default border colour when the border colour was cleared', () => {
        const style = thumbnailStyle({
            hasBorder_thumbnails: true,
            borderStyle_thumbnails: DEFAULTS.borderStyle_thumbnails,
            borderWidth_thumbnails: DEFAULTS.borderWidth_thumbnails,
            borderColor_thumbnails: null,
        } as Settings);

        expect(style.borderColor).toBe(toRgbaString(DEFAULTS.borderColor_thumbnails));
    });
});
