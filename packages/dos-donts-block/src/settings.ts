/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Bundle,
    type Radius,
    appendUnit,
    defineSettings,
    getBorderRadiusSettings,
    getBorderSettings,
    numericalOrPixelRule,
    presetCustomValue,
    radiusStyleMap,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import {
    BlockMode,
    DoDontImageHeight,
    DoDontSpacing,
    DoDontStyle,
    GUTTER_VALUES,
    GroupArrangement,
    IMAGE_HEIGHT_VALUES,
    ImageFitChoice,
    ItemIconChoice,
    type Settings,
} from './types';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

// Side by side gives each type one column, so the column count does not apply while it is on.
const isGroupedSideBySide = (bundle: Bundle): boolean =>
    !!bundle.getBlock('isGroupedByType')?.value &&
    bundle.getBlock('groupArrangement')?.value === GroupArrangement.SideBySide;

const LABEL_INFO =
    'Not shown on the page. Screen readers announce it in front of an item\'s title, and it is translated with the page. Include the punctuation, like the colon in "Do:".';

const settingsStructure = defineSettings({
    main: [
        {
            id: 'mode',
            type: 'dropdown',
            size: 'large',
            choices: [
                {
                    value: BlockMode.TEXT,
                    icon: 'TextAlignmentLeft20',
                    label: 'Text',
                },
                {
                    value: BlockMode.TEXT_AND_IMAGE,
                    icon: 'MediaObjectTextBottom20',
                    label: 'Text and Image',
                },
            ],
        },
    ],
    basics: [
        {
            id: 'styleSection',
            type: 'sectionHeading',
            label: '',
            blocks: [
                {
                    id: 'style',
                    label: 'Indicator',
                    type: 'segmentedControls',
                    choices: [
                        {
                            value: DoDontStyle.Icons,
                            icon: 'DoAndDont20',
                        },
                        {
                            value: DoDontStyle.Underline,
                            icon: 'TextFormatUnderline20',
                        },
                        {
                            value: DoDontStyle.Text,
                            icon: 'TextAlignmentLeft20',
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
                    id: 'doLabel',
                    type: 'input',
                    label: 'Do label',
                    showForTranslations: true,
                    info: LABEL_INFO,
                },
                {
                    id: 'dontLabel',
                    type: 'input',
                    label: "Don't label",
                    showForTranslations: true,
                    info: LABEL_INFO,
                },
            ],
        },
        {
            id: 'imageSection',
            type: 'sectionHeading',
            label: 'Image',
            show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,
            blocks: [
                {
                    id: 'hasStrikethrough',
                    type: 'switch',
                    label: 'Strikethrough line',
                },
            ],
        },
        {
            id: 'iconsSection',
            type: 'sectionHeading',
            label: 'Icons',

            show: (bundle) => bundle.getBlock('style')?.value === DoDontStyle.Icons,
            blocks: [
                {
                    id: 'doIconChoice',
                    type: 'segmentedControls',
                    label: 'Do icon',
                    choices: [
                        {
                            value: ItemIconChoice.CHECKMARK_CIRCLE,
                            icon: 'CheckMarkCircle20',
                        },
                        {
                            value: ItemIconChoice.CHECKMARK,
                            icon: 'CheckMark20',
                        },
                    ],
                },
                {
                    id: 'dontIconChoice',
                    type: 'segmentedControls',
                    label: "Don't icon",
                    choices: [
                        {
                            value: ItemIconChoice.CROSS_CIRCLE,
                            icon: 'CrossCircle20',
                        },
                        {
                            value: ItemIconChoice.CROSS,
                            icon: 'Cross20',
                        },
                    ],
                },
            ],
        },
    ],
    layout: [
        {
            id: 'itemsSection',
            type: 'sectionHeading',
            label: 'Items',
            blocks: [
                {
                    id: 'isGroupedByType',
                    label: "Group Dos and Don'ts",
                    type: 'switch',
                    on: [
                        {
                            id: 'groupArrangement',
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: GroupArrangement.Stacked,
                                    label: 'Stacked',
                                },
                                {
                                    value: GroupArrangement.SideBySide,
                                    label: 'Side by side',
                                },
                            ],
                        },
                    ],
                },
                {
                    id: 'columns',
                    label: 'Columns',
                    type: 'segmentedControls',
                    info: "The number of columns for Dos and Don'ts. Some settings won't apply if the container is too narrow.",
                    show: (bundle) => !isGroupedSideBySide(bundle),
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
                {
                    id: 'keepSideBySide',
                    label: 'Always show side by side',
                    type: 'switch',
                    show: (bundle) =>
                        // oxlint-disable-next-line typescript/no-base-to-string
                        bundle.getBlock('columns')?.value?.toString() === '2' && !isGroupedSideBySide(bundle),
                },
                {
                    id: 'isCustomColumnGutter',
                    label: 'Column gutter',
                    type: 'switch',
                    switchLabel: 'Custom',
                    info: "An official nerd's term for 'column gap'",
                    show: (bundle) => bundle.getBlock('columns')?.value !== '1' || isGroupedSideBySide(bundle),
                    onChange: (bundle) =>
                        presetCustomValue(bundle, 'columnGutterChoice', 'customColumnGutterValue', GUTTER_VALUES),
                    on: [
                        {
                            id: 'customColumnGutterValue',
                            type: 'input',
                            rules: [numericalOrPixelRule],
                            placeholder: '20px',
                            onChange: (bundle) => appendUnit(bundle, 'customColumnGutterValue'),
                        },
                    ],
                    off: [
                        {
                            id: 'columnGutterChoice',
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: DoDontSpacing.Auto,
                                    label: 'Auto',
                                },
                                {
                                    value: DoDontSpacing.Small,
                                    label: 'S',
                                },
                                {
                                    value: DoDontSpacing.Medium,
                                    label: 'M',
                                },
                                {
                                    value: DoDontSpacing.Large,
                                    label: 'L',
                                },
                            ],
                            onChange: (bundle) =>
                                bundle.setBlockValue(
                                    'customColumnGutterValue',
                                    GUTTER_VALUES[bundle.getBlock('columnGutterChoice')?.value as DoDontSpacing]
                                ),
                        },
                    ],
                },
                {
                    id: 'isCustomRowGutter',
                    label: 'Row gutter',
                    type: 'switch',
                    switchLabel: 'Custom',
                    info: "An official nerd's term for 'row gap'",
                    onChange: (bundle) =>
                        presetCustomValue(bundle, 'rowGutterChoice', 'customRowGutterValue', GUTTER_VALUES),
                    on: [
                        {
                            id: 'customRowGutterValue',
                            type: 'input',
                            rules: [numericalOrPixelRule],
                            placeholder: '20px',
                            onChange: (bundle) => appendUnit(bundle, 'customRowGutterValue'),
                        },
                    ],
                    off: [
                        {
                            id: 'rowGutterChoice',
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: DoDontSpacing.Auto,
                                    label: 'Auto',
                                },
                                {
                                    value: DoDontSpacing.Small,
                                    label: 'S',
                                },
                                {
                                    value: DoDontSpacing.Medium,
                                    label: 'M',
                                },
                                {
                                    value: DoDontSpacing.Large,
                                    label: 'L',
                                },
                            ],
                            onChange: (bundle) =>
                                bundle.setBlockValue(
                                    'customRowGutterValue',
                                    GUTTER_VALUES[bundle.getBlock('rowGutterChoice')?.value as DoDontSpacing]
                                ),
                        },
                    ],
                },
            ],
        },
        {
            id: 'imagesSection',
            type: 'sectionHeading',
            label: 'Images',
            show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,
            blocks: [
                {
                    id: 'isCustomImageHeight',
                    label: 'Image height',
                    type: 'switch',
                    switchLabel: 'Custom',
                    show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,
                    on: [
                        {
                            id: 'customImageHeightValue',
                            type: 'input',
                            rules: [numericalOrPixelRule],
                            placeholder: '60px',
                            onChange: (bundle) => appendUnit(bundle, 'customImageHeightValue'),
                        },
                    ],
                    off: [
                        {
                            id: 'imageHeightChoice',
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: DoDontImageHeight.Auto,
                                    label: 'Auto',
                                },
                                {
                                    value: DoDontImageHeight.Small,
                                    label: 'S',
                                },
                                {
                                    value: DoDontImageHeight.Medium,
                                    label: 'M',
                                },
                                {
                                    value: DoDontImageHeight.Large,
                                    label: 'L',
                                },
                            ],
                            onChange: (bundle) =>
                                bundle.setBlockValue(
                                    'customImageHeightValue',
                                    IMAGE_HEIGHT_VALUES[
                                        bundle.getBlock('imageHeightChoice')?.value as DoDontImageHeight
                                    ]
                                ),
                        },
                    ],
                },
                {
                    id: 'imageDisplay',
                    type: 'segmentedControls',
                    choices: [
                        {
                            value: ImageFitChoice.FILL,
                            label: 'Fill',
                        },
                        {
                            value: ImageFitChoice.FIT,
                            label: 'Fit',
                        },
                    ],
                    show: (bundle) =>
                        bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE &&
                        (bundle.getBlock('imageHeightChoice')?.value !== DoDontImageHeight.Auto ||
                            !!bundle.getBlock('isCustomImageHeight')?.value),
                },
            ],
        },
    ],
    style: [
        {
            id: 'styleItemsSection',
            type: 'sectionHeading',
            label: 'Items',
            blocks: [
                {
                    id: 'hasCustomDoColor',
                    type: 'switch',
                    label: 'Custom Do Color',
                    on: [
                        {
                            id: 'doColor',
                            type: 'colorInput',
                        },
                    ],
                },
                {
                    id: 'hasCustomDontColor',
                    type: 'switch',
                    label: "Custom Don't Color",
                    on: [
                        {
                            id: 'dontColor',
                            type: 'colorInput',
                        },
                    ],
                },
            ],
        },
        {
            id: 'styleImagesSection',
            type: 'sectionHeading',
            label: 'Image',
            show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,
            blocks: [
                {
                    id: 'hasBackground',
                    type: 'switch',
                    label: 'Background',
                    on: [
                        {
                            id: 'backgroundColor',
                            type: 'colorInput',
                        },
                    ],
                    show: (bundle) =>
                        bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE &&
                        !(
                            bundle.getBlock('imageHeightChoice')?.value === DoDontImageHeight.Auto &&
                            !bundle.getBlock('isCustomImageHeight')?.value
                        ) &&
                        bundle.getBlock('imageDisplay')?.value === ImageFitChoice.FIT,
                },
                {
                    ...getBorderSettings(),
                    show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,
                },
                {
                    ...getBorderRadiusSettings(),
                    show: (bundle) => bundle.getBlock('mode')?.value === BlockMode.TEXT_AND_IMAGE,

                    onChange: (bundle) =>
                        bundle.setBlockValue(
                            'radiusValue',
                            radiusStyleMap[bundle.getBlock('radiusChoice')?.value as Radius]
                        ),
                },
            ],
        },
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
