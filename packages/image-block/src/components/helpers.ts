/* (c) Copyright Frontify Ltd., all rights reserved. */

import { toRgbaString } from '@frontify/guideline-blocks-settings';
import { type CSSProperties } from 'react';

import { DEFAULTS } from '../settings';
import {
    Autosizing,
    CornerRadius,
    HorizontalAlignment,
    ImageAspectRatio,
    type ImageInformation,
    type Settings,
    VerticalAlignment,
    paddingValues,
    radiusValues,
    Padding,
} from '../types';

export const getTotalImagePadding = (blockSettings: Settings): CSSProperties => {
    const border = blockSettings.hasBorder ? blockSettings.borderWidth?.replace('px', '') : undefined;
    const totalPadding = Number(border ?? 0) + Number(getPadding(blockSettings)?.replace('px', '') ?? 0);

    return {
        paddingTop: `${totalPadding}px`,
        paddingRight: `${totalPadding}px`,
    };
};

const getPadding = (blockSettings: Settings): string => {
    const padding = blockSettings.hasCustomPadding
        ? blockSettings.paddingCustom
        : paddingValues[blockSettings.paddingChoice];

    return padding ?? paddingValues[Padding.None];
};

const getBorderRadius = (blockSettings: Settings) => {
    const borderRadius = blockSettings.hasRadius_cornerRadius
        ? blockSettings.radiusValue_cornerRadius
        : radiusValues[blockSettings.radiusChoice_cornerRadius];

    return borderRadius ?? radiusValues[CornerRadius.None];
};

export const getImageWrapperStyle = (blockSettings: Settings): CSSProperties => {
    const {
        hasCustomRatio,
        ratioCustom,
        ratioChoice,
        hasBackground,
        autosizing,
        borderWidth,
        borderStyle,
        borderColor,
        hasBorder,
        backgroundColor,
    } = blockSettings;
    const ratio = hasCustomRatio ? ratioCustom : ratioChoice;

    const border = hasBorder
        ? `${borderWidth} ${borderStyle} ${toRgbaString(borderColor || DEFAULTS.borderColor)}`
        : undefined;

    const shouldNotApplyBorderRadius =
        !hasBackground && autosizing !== Autosizing.Fill && ratio !== ImageAspectRatio.RatioNone;

    return {
        padding: getPadding(blockSettings),
        border,
        borderRadius: shouldNotApplyBorderRadius ? undefined : getBorderRadius(blockSettings),
        backgroundColor: hasBackground ? toRgbaString(backgroundColor || DEFAULTS.backgroundColor) : undefined,
    };
};

export const getImageStyle = (blockSettings: Settings, imageInformation: ImageInformation): CSSProperties => {
    const { height, focalPointX, focalPointY, extension } = imageInformation;
    return {
        aspectRatio: getImageRatioValue(blockSettings),
        objectFit: getImageObjectFitValue(blockSettings, extension),
        objectPosition: getImageObjectPositionValue(blockSettings, { focalPointX, focalPointY }),
        maxHeight: getMaxHeightValue(blockSettings, height),
    };
};

export const getMaxHeightValue = (blockSettings: Settings, height: number | null): CSSProperties['maxHeight'] => {
    const aspectRatio = getImageRatioValue(blockSettings);
    const objectFit = getImageObjectFitValue(blockSettings);

    if (aspectRatio === 'auto' && objectFit === 'scale-down') {
        return height ?? undefined;
    }
    return undefined;
};

export const getImageRatioValue = (blockSettings: Settings): CSSProperties['aspectRatio'] => {
    let aspectRatioValue: CSSProperties['aspectRatio'] = 'auto';

    const { hasCustomRatio, ratioCustom, ratioChoice } = blockSettings;
    const ratio = hasCustomRatio ? ratioCustom : ratioChoice;

    if (ratio && ratio !== 'none') {
        aspectRatioValue = ratio.replace(':', '/');
    }

    return aspectRatioValue;
};

export const getImageObjectFitValue = (
    { autosizing = Autosizing.None }: Settings,
    extension?: string
): CSSProperties['objectFit'] => {
    const map: Record<Autosizing, CSSProperties['objectFit']> = {
        [Autosizing.None]: 'scale-down',
        [Autosizing.Fit]: 'contain',
        [Autosizing.Fill]: 'cover',
    };

    const objectFit = map[autosizing];

    // 'scale-down' relies on an intrinsic size, which SVGs without width/height attributes lack;
    // Safari then paints them at the spec's default object size (300x150) instead of filling the
    // box. Vectors upscale losslessly, so 'contain' is equivalent and renders consistently.
    if (objectFit === 'scale-down' && extension === 'svg') {
        return 'contain';
    }

    return objectFit;
};

export const getImageObjectPositionValue = (
    {
        alignment: verticalAlignment = VerticalAlignment.Center,
        horizontalAlignment = HorizontalAlignment.Center,
        useFocalPoint,
        autosizing = Autosizing.None,
    }: Settings,
    { focalPointX, focalPointY }: Pick<ImageInformation, 'focalPointX' | 'focalPointY'>
) => {
    if (useFocalPoint && autosizing === Autosizing.Fill) {
        return `${(focalPointX ?? 0.5) * 100}% ${(focalPointY ?? 0.5) * 100}%`;
    }
    return `${verticalAlignment.toLowerCase()} ${horizontalAlignment.toLowerCase()}`;
};
