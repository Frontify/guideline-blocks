/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Choice,
    appendUnit,
    defineSettings,
    getBorderRadiusSettings,
    getBorderSettings,
    numericalOrPixelRule,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import { getFontWeights, getFonts } from './helpers';
import { type Settings } from './types';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const HAS_BACKGROUND_ID = 'hasBackground';
const FONT_FAMILY_ID = 'fontFamily';
const FONT_SIZE_ID = 'fontSize';

const settingsStructure = defineSettings({
    basics: [
        {
            id: FONT_FAMILY_ID,
            type: 'dropdown',
            label: 'Family',
            info: 'Select a font family from the project.',
            choices: async ({ getAppBridge }): Promise<Choice[]> => {
                const appBridge = getAppBridge();
                const fonts = await getFonts(appBridge.context('projectId').get());
                fonts.unshift({ label: 'Default', value: 'inherit' });
                return fonts;
            },
        },
        {
            id: 'chars',
            type: 'textarea',
            label: 'Characters',
            placeholder: 'e.g. A,B,C',
            info: 'Add characters with a comma between them.',
        },
    ],
    style: [
        {
            id: 'font',
            type: 'multiInput',
            label: 'Font',
            lastItemFullWidth: true,
            blocks: [
                {
                    id: 'fontWeight',
                    type: 'dropdown',
                    choices: async (bundle): Promise<Choice[]> => {
                        const appBridge = bundle.getAppBridge();
                        const selectedFont = bundle.getBlock(FONT_FAMILY_ID)?.value as string;
                        const fontWeights = await getFontWeights(appBridge.context('projectId').get(), selectedFont);
                        fontWeights.unshift({ label: 'Normal', value: 'normal' });
                        return fontWeights;
                    },
                },
                {
                    id: FONT_SIZE_ID,
                    type: 'input',
                    placeholder: 'e.g. 40px',
                    rules: [numericalOrPixelRule],
                    onChange: (bundle) => appendUnit(bundle, FONT_SIZE_ID),
                    clearable: false,
                },
                {
                    id: 'fontColor',
                    type: 'colorInput',
                },
            ],
            layout: 'columns',
        },
        {
            id: HAS_BACKGROUND_ID,
            type: 'switch',
            label: 'Background',
            on: [
                {
                    id: 'backgroundColor',
                    type: 'colorInput',
                },
            ],
        },
        getBorderSettings(),
        getBorderRadiusSettings(),
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
