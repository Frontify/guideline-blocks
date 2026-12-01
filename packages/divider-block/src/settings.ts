/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Bundle,
    appendUnit,
    betweenPercentRule,
    defineSettings,
    minimumNumericalOrPixelOrAutoRule,
    numericalOrPercentRule,
    numericalOrPixelRule,
    presetCustomValue,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import {
    DividerAlignment,
    DividerHeight,
    DividerStyle,
    DividerWidth,
    type Settings,
    dividerHeightValues,
} from './types';

const IS_LINE_ID = 'isLine';
const WIDTH_SIMPLE_ID = 'widthSimple';
const WIDTH_CUSTOM_ID = 'widthCustom';
const HEIGHT_SIMPLE_ID = 'heightSimple';
const HEIGHT_CUSTOM_ID = 'heightCustom';
const IS_CUSTOM_WIDTH_ID = 'isWidthCustom';
const THICKNESS_ID = 'thickness';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const lineIsSelected = (bundle: Bundle): boolean => bundle.getBlock(IS_LINE_ID)?.value === DividerStyle.Solid;
const limitedWidthIsSelected = (bundle: Bundle): boolean =>
    bundle.getBlock(IS_CUSTOM_WIDTH_ID)?.value
        ? bundle.getBlock(WIDTH_CUSTOM_ID)?.value !== DividerWidth['100%']
        : bundle.getBlock(WIDTH_SIMPLE_ID)?.value !== DividerWidth['100%'];

const settingsStructure = defineSettings({
    main: [
        {
            id: IS_LINE_ID,
            type: 'dropdown',
            size: 'large',
            choices: [
                {
                    value: DividerStyle.NoLine,
                    icon: 'DividerBlank',
                    label: 'Spacer (no line)',
                },
                {
                    value: DividerStyle.Solid,
                    icon: 'DividerSolid',
                    label: 'Line',
                },
            ],
        },
    ],
    layout: [
        {
            id: 'lineLayoutSection',
            type: 'sectionHeading',
            label: 'Line',
            show: lineIsSelected,
            blocks: [
                {
                    id: IS_CUSTOM_WIDTH_ID,
                    type: 'switch',
                    label: 'Width',
                    switchLabel: 'Custom',
                    onChange: (bundle) => presetCustomValue(bundle, WIDTH_SIMPLE_ID, WIDTH_CUSTOM_ID, DividerWidth),
                    on: [
                        {
                            id: WIDTH_CUSTOM_ID,
                            type: 'input',
                            placeholder: 'e.g. 60%',
                            clearable: true,
                            rules: [numericalOrPercentRule, betweenPercentRule(0, 100)],
                            onChange: (bundle) => appendUnit(bundle, WIDTH_CUSTOM_ID, '%'),
                        },
                    ],
                    off: [
                        {
                            id: WIDTH_SIMPLE_ID,
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: DividerWidth['10%'],
                                    label: DividerWidth['10%'],
                                },
                                {
                                    value: DividerWidth['25%'],
                                    label: DividerWidth['25%'],
                                },
                                {
                                    value: DividerWidth['50%'],
                                    label: DividerWidth['50%'],
                                },
                                {
                                    value: DividerWidth['100%'],
                                    label: DividerWidth['100%'],
                                },
                            ],
                        },
                    ],
                },
                {
                    id: 'alignment',
                    type: 'segmentedControls',
                    label: 'Alignment',
                    info: 'Anchors the dividing line to the left, centre, or right of the page.',
                    choices: [
                        {
                            value: DividerAlignment.Left,
                            icon: 'ArrowAlignLeft',
                        },
                        {
                            value: DividerAlignment.Center,
                            icon: 'ArrowAlignVerticalCentre',
                        },
                        {
                            value: DividerAlignment.Right,
                            icon: 'ArrowAlignRight',
                        },
                    ],
                    show: limitedWidthIsSelected,
                },
            ],
        },
        {
            id: 'blockHeightSection',
            type: 'sectionHeading',
            label: 'Block',
            blocks: [
                {
                    id: 'isHeightCustom',
                    type: 'switch',
                    label: 'Height',
                    switchLabel: 'Custom',
                    info: (bundle) => {
                        return bundle.getBlock(IS_LINE_ID)?.value === DividerStyle.Solid
                            ? 'Determines the block height. This will not affect the dividing line in any way.'
                            : 'Determines the block height.';
                    },
                    onChange: (bundle) =>
                        presetCustomValue(bundle, HEIGHT_SIMPLE_ID, HEIGHT_CUSTOM_ID, dividerHeightValues),
                    on: [
                        {
                            id: HEIGHT_CUSTOM_ID,
                            type: 'input',
                            placeholder: 'e.g. 50px',
                            clearable: true,
                            rules: [numericalOrPixelRule, minimumNumericalOrPixelOrAutoRule(10)],
                            onChange: (bundle) => appendUnit(bundle, HEIGHT_CUSTOM_ID),
                        },
                    ],
                    off: [
                        {
                            id: HEIGHT_SIMPLE_ID,
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: DividerHeight.Small,
                                    label: 'S',
                                },
                                {
                                    value: DividerHeight.Medium,
                                    label: 'M',
                                },
                                {
                                    value: DividerHeight.Large,
                                    label: 'L',
                                },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
    style: [
        {
            id: 'lineStyle',
            type: 'multiInput',
            label: 'Line Styling',
            show: lineIsSelected,
            onChange: (bundle) => {
                appendUnit(bundle, THICKNESS_ID);
            },
            layout: 'columns',
            lastItemFullWidth: true,
            blocks: [
                {
                    id: 'style',
                    type: 'dropdown',
                    choices: [
                        {
                            value: DividerStyle.Solid,
                            label: 'Solid',
                        },
                        {
                            value: DividerStyle.Dotted,
                            label: 'Dotted',
                        },
                        {
                            value: DividerStyle.Dashed,
                            label: 'Dashed',
                        },
                    ],
                },
                {
                    id: THICKNESS_ID,
                    type: 'input',
                    placeholder: 'e.g. 3px',
                    clearable: false,
                    rules: [numericalOrPixelRule, minimumNumericalOrPixelOrAutoRule(1)],
                    onChange: (bundle) => appendUnit(bundle, THICKNESS_ID),
                },
                {
                    id: 'color',
                    type: 'colorInput',
                },
            ],
        },
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
