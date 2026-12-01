/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getBackgroundColorStyles, getBorderStyles, getRadiusStyles } from '@frontify/guideline-blocks-settings';
import { type CSSProperties } from 'react';

import { DEFAULTS } from '../settings';
import { type Settings } from '../types';

export const thumbnailStyle = (blockSetting: Settings): CSSProperties => {
    const {
        hasBackgroundThumbnails,
        backgroundColorThumbnails = DEFAULTS.backgroundColorThumbnails,
        hasBorder_thumbnails,
        borderStyle_thumbnails,
        borderWidth_thumbnails,
        borderColor_thumbnails = DEFAULTS.borderColor_thumbnails,
        hasRadius_thumbnails,
        radiusChoice_thumbnails,
        radiusValue_thumbnails,
    } = blockSetting;

    return {
        ...(hasBackgroundThumbnails &&
            getBackgroundColorStyles(backgroundColorThumbnails || DEFAULTS.backgroundColorThumbnails)),
        ...(hasBorder_thumbnails &&
            getBorderStyles(
                borderStyle_thumbnails,
                borderWidth_thumbnails,
                borderColor_thumbnails || DEFAULTS.backgroundColorThumbnails
            )),
        ...getRadiusStyles(radiusChoice_thumbnails, hasRadius_thumbnails, radiusValue_thumbnails),
    };
};

export const blockStyle = (blockSetting: Settings): CSSProperties => {
    const {
        hasBackgroundBlocks,
        backgroundColorBlocks = DEFAULTS.backgroundColorBlocks,
        hasBorder_blocks,
        borderStyle_blocks,
        borderWidth_blocks,
        borderColor_blocks = DEFAULTS.borderColor_blocks,
        hasRadius_blocks,
        radiusChoice_blocks,
        radiusValue_blocks,
    } = blockSetting;
    return {
        ...(hasBackgroundBlocks && getBackgroundColorStyles(backgroundColorBlocks || DEFAULTS.backgroundColorBlocks)),
        ...(hasBorder_blocks &&
            getBorderStyles(borderStyle_blocks, borderWidth_blocks, borderColor_blocks || DEFAULTS.borderColor_blocks)),
        ...getRadiusStyles(radiusChoice_blocks, hasRadius_blocks, radiusValue_blocks),
    };
};

export const getSmallPreviewUrl = (url: string) => {
    return url.replace('{width}', '218');
};
