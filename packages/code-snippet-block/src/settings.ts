/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    defineSettings,
    getBorderSettings,
    getExtendedBorderRadiusSettings,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import { type Settings, languageNameMap, themeNameMap } from './types';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const settingsStructure = defineSettings({
    main: [
        {
            id: 'language',
            type: 'dropdown',
            size: 'large',
            choices: Object.entries(languageNameMap).map(([value, label]) => ({ value, icon: 'Code', label })),
        },
    ],
    basics: [],
    layout: [
        {
            id: 'withHeading',
            type: 'switch',
            label: 'Snippet heading',
        },
        {
            id: 'withRowNumbers',
            type: 'switch',
            label: 'Row numbers',
        },
    ],
    style: [
        {
            id: 'theme',
            type: 'dropdown',
            label: 'Color scheme',
            size: 'small',
            choices: Object.entries(themeNameMap).map(([value, label]) => ({ value, label })),
        },
        getBorderSettings(),
        getExtendedBorderRadiusSettings(),
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
