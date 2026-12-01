/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    defineSettings,
    getBackgroundSettings,
    getBorderRadiusSettings,
    getBorderSettings,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import { type Settings } from './types';

export const ASSET_SETTINGS_ID = 'images';
const COUNT_COLOR_ID = 'assetCountColor';
export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const settingsStructure = defineSettings({
    layout: [
        {
            id: 'showThumbnails',
            type: 'switch',
            label: 'Thumbnails',
        },
        {
            id: 'showCount',
            type: 'switch',
            label: 'Asset count',
        },
    ],
    style: [
        {
            id: 'blockSection',
            type: 'sectionHeading',
            label: 'Block',
            blocks: [
                getBackgroundSettings({ id: 'Blocks' }),
                getBorderSettings({ id: 'blocks' }),
                getBorderRadiusSettings({ id: 'blocks' }),
            ],
        },
        {
            id: 'thumbnailsSection',
            type: 'sectionHeading',
            label: 'Thumbnails',
            blocks: [
                getBackgroundSettings({ id: 'Thumbnails' }),
                getBorderSettings({ id: 'thumbnails' }),
                getBorderRadiusSettings({ id: 'thumbnails' }),
            ],
        },
        {
            id: 'textSection',
            type: 'sectionHeading',
            label: 'Text',
            blocks: [
                {
                    id: COUNT_COLOR_ID,
                    type: 'slider',
                    label: 'Asset count color',
                    info: 'This setting is defined in the text style and you can override it here.',
                    choices: [
                        {
                            value: 'inherit',
                            label: 'Inherit settings',
                        },
                        {
                            value: 'override',
                            label: 'Override',
                        },
                    ],
                },
                {
                    id: 'countCustomColor',
                    type: 'colorInput',
                    show: (bundle) => bundle.getBlock(COUNT_COLOR_ID)?.value === 'override',
                },
            ],
        },
    ],
    targets: [],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
