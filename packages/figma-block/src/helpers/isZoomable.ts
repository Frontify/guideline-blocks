/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DEFAULTS } from '../settings';
import { type ImageStageProps } from '../types';

export const isZoomable = ({
    hasLimitedOptions = DEFAULTS.hasLimitedOptions,
    allowZooming,
    allowFullScreen,
}: Pick<ImageStageProps, 'hasLimitedOptions' | 'allowZooming' | 'allowFullScreen'>) =>
    !hasLimitedOptions && (allowZooming || allowFullScreen);
