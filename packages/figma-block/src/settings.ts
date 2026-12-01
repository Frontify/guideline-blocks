/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    AssetChooserObjectType,
    AssetChooserProjectType,
    AssetInputMode,
    type Bundle,
    appendUnit,
    defineSettings,
    getBorderRadiusSettings,
    minimumNumericalOrPixelOrAutoRule,
    numericalOrPixelRule,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import { BlockPreview, HeightChoices, type Settings } from './types';

export const ASSET_ID = 'asset';
export const DEFAULT_HEIGHT = '500px';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const PREVIEW_MODE = 'figmaPreviewId';
const HAS_BORDER_ID = 'hasBorder';
const SHOW_FIGMA_LINK_ID = 'showFigmaLink';
const HAS_BACKGROUND_ID = 'hasBackground';
const HEIGHT_VALUE_ID = 'heightValue';
const HEIGHT_CHOICE_ID = 'heightChoice';
const HAS_LIMITED_OPTIONS = 'hasLimitedOptions';

export const heights: Record<HeightChoices, string> = {
    [HeightChoices.Small]: '400px',
    [HeightChoices.Medium]: '600px',
    [HeightChoices.Large]: '800px',
};

const settingsStructure = defineSettings({
    main: [
        {
            id: PREVIEW_MODE,
            type: 'dropdown',
            size: 'large',
            choices: [
                {
                    value: BlockPreview.Image,
                    icon: 'Image',
                    label: 'Image',
                },
                {
                    value: BlockPreview.Live,
                    icon: 'CursorClick',
                    label: 'Live',
                },
            ],
        },
    ],
    basics: [
        {
            id: ASSET_ID,
            type: 'assetInput',
            projectTypes: [AssetChooserProjectType.Workspace],
            objectTypes: [AssetChooserObjectType.Url],
            mode: AssetInputMode.BrowseOnly,
        },
    ],
    layout: [
        {
            id: HAS_LIMITED_OPTIONS,
            type: 'switch',
            label: 'Image fixed height',
            info: 'The image uploaded will have the same height as in your Figma file.',
            show: (bundle) => bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image,
        },
        {
            id: 'isCustomHeight',
            type: 'switch',
            label: 'Height',
            switchLabel: 'Custom',
            show: (bundle) =>
                bundle.getBlock(HAS_LIMITED_OPTIONS)?.value === false ||
                bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Live,
            on: [
                {
                    id: HEIGHT_VALUE_ID,
                    type: 'input',
                    placeholder: '50px',
                    onChange: (bundle) => {
                        appendUnit(bundle, HEIGHT_VALUE_ID);
                    },
                    rules: [minimumNumericalOrPixelOrAutoRule(50)],
                },
            ],
            off: [
                {
                    id: HEIGHT_CHOICE_ID,
                    type: 'segmentedControls',
                    choices: [
                        {
                            value: HeightChoices.Small,
                            label: 'S',
                        },
                        {
                            value: HeightChoices.Medium,
                            label: 'M',
                        },
                        {
                            value: HeightChoices.Large,
                            label: 'L',
                        },
                    ],
                },
            ],
        },
        {
            id: 'allowFullScreen',
            type: 'switch',
            label: 'Allow full screen',
            show: (bundle) =>
                bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image &&
                !bundle.getBlock(HAS_LIMITED_OPTIONS)?.value,
        },
        {
            id: 'allowZooming',
            type: 'switch',
            label: 'Allow zooming',
            show: (bundle) =>
                bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image &&
                !bundle.getBlock(HAS_LIMITED_OPTIONS)?.value,
        },
        {
            id: SHOW_FIGMA_LINK_ID,
            type: 'switch',
            label: 'Show Figma Link',
            show: (bundle) => bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image,
        },
    ],
    style: [
        {
            id: HAS_BACKGROUND_ID,
            type: 'switch',
            label: 'Show Background',
            show: (bundle: Bundle): boolean => bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image,
            on: [
                {
                    id: 'backgroundColor',
                    type: 'colorInput',
                },
            ],
        },
        {
            id: HAS_BORDER_ID,
            type: 'switch',
            label: 'Show border',
            on: [
                {
                    id: 'border',
                    type: 'multiInput',
                    lastItemFullWidth: true,
                    onChange: (bundle) => appendUnit(bundle, 'borderWidth'),
                    blocks: [
                        {
                            id: 'borderStyle',
                            type: 'dropdown',
                            size: 'small',
                            choices: [
                                {
                                    value: 'dotted',
                                    label: 'Dotted',
                                },
                                {
                                    value: 'dashed',
                                    label: 'Dashed',
                                },
                                {
                                    value: 'solid',
                                    label: 'Solid',
                                },
                            ],
                        },
                        {
                            id: 'borderWidth',
                            type: 'input',
                            placeholder: 'e.g. 2px',
                            rules: [numericalOrPixelRule],
                            clearable: false,
                        },
                        {
                            id: 'borderColor',
                            type: 'colorInput',
                        },
                    ],
                    layout: 'columns',
                },
            ],
        },
        {
            ...getBorderRadiusSettings(),
            show: (bundle: Bundle): boolean => bundle.getBlock(PREVIEW_MODE)?.value === BlockPreview.Image,
        },
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
