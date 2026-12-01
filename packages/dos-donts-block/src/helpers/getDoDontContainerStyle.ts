/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DEFAULTS } from '../settings';
import { type Settings } from '../types';

export const getDoDontContainerStyle = (blockSettings: Settings) => {
    const {
        borderWidth,
        backgroundColor,
        borderColor,
        borderStyle,
        hasBackground,
        hasBorder,
        hasRadius,
        radiusChoice,
        radiusValue,
    } = blockSettings;

    return {
        borderWidth,
        borderStyle,
        hasBackground,
        hasBorder,
        hasRadius,
        radiusChoice,
        radiusValue,
        resolvedBackgroundColor: backgroundColor || DEFAULTS.backgroundColor,
        resolvedBorderColor: borderColor || DEFAULTS.borderColor,
    };
};
