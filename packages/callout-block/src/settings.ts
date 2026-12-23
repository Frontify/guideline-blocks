/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    AssetChooserObjectType,
    FileExtension,
    NotificationStyleType,
    appendUnit,
    createFooter,
    defineSettings,
    getExtendedBorderRadiusSettings,
    numericalOrPixelRule,
    presetCustomValue,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import {
    Alignment,
    Appearance,
    type BlockSettings,
    Icon,
    Padding,
    Type,
    Width,
    leftRightPaddingMap,
    topBottomPaddingMap,
} from './types';

const TYPE_ID = 'type';
const PADDING_CHOICE_ID = 'paddingChoice';
const PADDING_TOP_ID = 'paddingTop';
const PADDING_LEFT_ID = 'paddingLeft';
const PADDING_RIGHT_ID = 'paddingRight';
const PADDING_BOTTOM_ID = 'paddingBottom';
export const ICON_ASSET_ID = 'icon';
const LABEL_INFO =
    'Not shown on the page. Screen readers announce it in front of the callout\'s text, and it is translated with the page. Include the punctuation, like the colon in "Warning:".';

export const DEFAULTS = getSettingsDefaults<BlockSettings, typeof manifest>(manifest);

const settingsStructure = defineSettings({
    main: [
        {
            id: TYPE_ID,
            type: 'dropdown',
            size: 'large',
            choices: [
                {
                    value: Type.Info,
                    icon: 'Info',
                    label: 'Information',
                },
                {
                    value: Type.Note,
                    icon: 'DocumentText',
                    label: 'Note',
                },
                {
                    value: Type.Tip,
                    icon: 'CheckMark',
                    label: 'Tip',
                },
                {
                    value: Type.Warning,
                    icon: 'ExclamationMarkTriangle',
                    label: 'Warning',
                },
            ],
        },
    ],
    basics: [
        {
            id: 'appearance',
            type: 'segmentedControls',
            label: 'Appearance',
            info: 'Defines how the accent color is shown on this block. Select between a subtle and more prominent style.',
            choices: [
                {
                    label: 'Light',
                    value: Appearance.Light,
                },
                {
                    label: 'Strong',
                    value: Appearance.Strong,
                },
            ],
        },

        {
            id: 'iconSwitch',
            type: 'switch',
            switchLabel: 'Custom',
            info: 'Custom icons will always display the same way, they were created. To tweak icon colors, apply the changes in the icon, then upload it again.',
            label: 'Icon',
            on: [
                {
                    id: ICON_ASSET_ID,
                    type: 'assetInput',
                    size: 'small',
                    extensions: [FileExtension.Svg],
                    objectTypes: [AssetChooserObjectType.ImageVideo],
                },
            ],
            off: [
                {
                    id: 'iconType',
                    type: 'segmentedControls',
                    choices: [
                        {
                            label: 'None',
                            value: Icon.None,
                        },
                        {
                            icon: 'Info',
                            value: Icon.Info,
                        },
                        {
                            icon: 'Lightbulb',
                            value: Icon.Lightbulb,
                        },
                        {
                            icon: 'Megaphone',
                            value: Icon.Megaphone,
                        },
                    ],
                },
            ],
        },
        {
            id: 'labelsSection',
            type: 'sectionHeading',
            label: 'Labels',
            showForTranslations: true,
            blocks: [
                {
                    id: 'infoLabel',
                    type: 'input',
                    label: 'Information label',
                    info: LABEL_INFO,
                    show: (bundle) => bundle.getBlock(TYPE_ID)?.value === Type.Info,
                },
                {
                    id: 'noteLabel',
                    type: 'input',
                    label: 'Note label',
                    info: LABEL_INFO,
                    show: (bundle) => bundle.getBlock(TYPE_ID)?.value === Type.Note,
                },
                {
                    id: 'tipLabel',
                    type: 'input',
                    label: 'Tip label',
                    info: LABEL_INFO,
                    show: (bundle) => bundle.getBlock(TYPE_ID)?.value === Type.Tip,
                },
                {
                    id: 'warningLabel',
                    type: 'input',
                    label: 'Warning label',
                    info: LABEL_INFO,
                    show: (bundle) => bundle.getBlock(TYPE_ID)?.value === Type.Warning,
                },
            ],
        },
    ],
    layout: [
        {
            id: 'backgroundSection',
            type: 'sectionHeading',
            label: 'Background',
            blocks: [
                {
                    id: 'width',
                    type: 'segmentedControls',
                    label: 'Width',
                    info: "Determines the width of the content. Some settings won't apply if the container is too narrow.",
                    choices: [
                        {
                            label: 'Full Width',
                            value: Width.FullWidth,
                        },
                        {
                            label: 'Hug Contents',
                            value: Width.HugContents,
                        },
                    ],
                },
                {
                    id: 'alignment',
                    type: 'segmentedControls',
                    label: 'Alignment',
                    info: "Some settings won't apply if the container is too narrow.",
                    show: (bundle) => bundle.getBlock('width')?.value === Width.HugContents,
                    choices: [
                        {
                            value: Alignment.Left,
                            icon: 'ArrowAlignLeft',
                            label: 'Left',
                        },
                        {
                            value: Alignment.Center,
                            icon: 'ArrowAlignVerticalCentre',
                            label: 'Center',
                        },
                        {
                            value: Alignment.Right,
                            icon: 'ArrowAlignRight',
                            label: 'Right',
                        },
                    ],
                },
                {
                    id: 'hasCustomPadding',
                    type: 'switch',
                    switchLabel: 'Custom',
                    label: 'Padding',
                    info: 'The spacing around UI elements to create more negative space',
                    onChange: (bundle) => {
                        presetCustomValue(bundle, PADDING_CHOICE_ID, PADDING_TOP_ID, topBottomPaddingMap);
                        presetCustomValue(bundle, PADDING_CHOICE_ID, PADDING_BOTTOM_ID, topBottomPaddingMap);
                        presetCustomValue(bundle, PADDING_CHOICE_ID, PADDING_LEFT_ID, leftRightPaddingMap);
                        presetCustomValue(bundle, PADDING_CHOICE_ID, PADDING_RIGHT_ID, leftRightPaddingMap);
                    },
                    on: [
                        {
                            id: 'customPadding',
                            type: 'multiInput',
                            layout: 'spider',
                            blocks: [
                                {
                                    id: PADDING_TOP_ID,
                                    type: 'input',
                                    icon: 'ArrowAlignUp16',
                                    onChange: (bundle) => appendUnit(bundle, PADDING_TOP_ID),
                                    rules: [numericalOrPixelRule],
                                },
                                {
                                    id: PADDING_LEFT_ID,
                                    type: 'input',
                                    icon: 'ArrowAlignLeft16',
                                    onChange: (bundle) => appendUnit(bundle, PADDING_LEFT_ID),
                                    rules: [numericalOrPixelRule],
                                },
                                {
                                    id: PADDING_RIGHT_ID,
                                    type: 'input',
                                    icon: 'ArrowAlignRight16',
                                    onChange: (bundle) => appendUnit(bundle, PADDING_RIGHT_ID),
                                    rules: [numericalOrPixelRule],
                                },
                                {
                                    id: PADDING_BOTTOM_ID,
                                    type: 'input',
                                    icon: 'ArrowAlignDown16',
                                    onChange: (bundle) => appendUnit(bundle, PADDING_BOTTOM_ID),
                                    rules: [numericalOrPixelRule],
                                },
                            ],
                        },
                    ],
                    off: [
                        {
                            id: PADDING_CHOICE_ID,
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: Padding.S,
                                    label: 'S',
                                },
                                {
                                    value: Padding.M,
                                    label: 'M',
                                },
                                {
                                    value: Padding.L,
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
        getExtendedBorderRadiusSettings(),
        {
            id: 'colorInGlobalSettingsInfo',
            type: 'notification',
            title: 'Color',
            footer: createFooter({
                label: 'This has been defined in the Global Settings. View or change it [here].',
                replace: { here: { event: 'design-settings.open' } },
            }),
            styles: {
                type: NotificationStyleType.Info,
                icon: true,
            },
        },
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
