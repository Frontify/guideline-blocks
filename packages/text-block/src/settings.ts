/* (c) Copyright Frontify Ltd., all rights reserved. */

import { defineSettings, getGutterSettings } from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import { type Settings } from './types';

export const PLACEHOLDER = 'Your text here';
const CUSTOM_GUTTER_ID = 'columnGutterCustom';
const SIMPLE_GUTTER_ID = 'columnGutterSimple';
const COLUMN_NR_ID = 'columnNumber';

const settingsStructure = defineSettings({
    layout: [
        {
            id: COLUMN_NR_ID,
            type: 'segmentedControls',
            label: 'Columns',
            choices: [
                {
                    value: '1',
                    label: '1',
                },
                {
                    value: '2',
                    label: '2',
                },
                {
                    value: '3',
                    label: '3',
                },
                {
                    value: '4',
                    label: '4',
                },
            ],
        },
        getGutterSettings({
            id: 'isColumnGutterCustom',
            dependentSettingId: COLUMN_NR_ID,
            spacingChoiceId: SIMPLE_GUTTER_ID,
            spacingCustomId: CUSTOM_GUTTER_ID,
        }),
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);
