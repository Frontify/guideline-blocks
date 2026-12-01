/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    appendUnit,
    defineSettings,
    getBackgroundSettings,
    getBorderRadiusSettings,
    getBorderSettings,
    numericalOrPixelRule,
    presetCustomValue,
} from '@frontify/guideline-blocks-settings';
import { getSettingsDefaults, withSchemaDefaults } from '@frontify/guideline-blocks-shared';

import manifest from '../manifest.json';

import {
    Alignment,
    Height,
    Padding,
    Preprocessor,
    SandpackTemplate,
    SandpackTheme,
    type Settings,
    TextAlignment,
    heightValues,
    paddingValues,
} from './types';

const PADDING_CHOICE_ID = 'paddingChoice';
const PADDING_CUSTOM_ID = 'paddingCustom';

const BORDER_SETTING = getBorderSettings();

export const ATTACHMENTS_ASSET_ID = 'attachments';

export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);

const settingsStructure = defineSettings({
    main: [
        {
            id: 'sandpackTemplate',
            type: 'dropdown',
            size: 'large',
            choices: [
                {
                    value: SandpackTemplate.Vanilla,
                    label: 'Vanilla',
                },
                {
                    value: SandpackTemplate.Static,
                    label: 'Static',
                },
                {
                    value: SandpackTemplate.React,
                    label: 'React',
                },
                {
                    value: SandpackTemplate.Angular,
                    label: 'Angular',
                },
                {
                    value: SandpackTemplate.Svelte,
                    label: 'Svelte',
                },

                {
                    value: SandpackTemplate.Vue,
                    label: 'Vue',
                },
            ],
        },
    ],
    basics: [
        {
            id: 'preprocessor',
            type: 'segmentedControls',
            label: 'CSS preprocessor',
            // oxlint-disable-next-line typescript/no-base-to-string
            show: (bundle) => bundle.getBlock('sandpackTemplate')?.value?.toString() === SandpackTemplate.Vanilla,
            choices: [
                {
                    value: Preprocessor.None,
                    label: 'None',
                },
                {
                    value: Preprocessor.SCSS,
                    label: 'SCSS',
                },
                {
                    value: Preprocessor.LESS,
                    label: 'LESS',
                },
            ],
        },
        {
            id: 'uiPatternBasicsPreview',
            type: 'sectionHeading',
            label: 'Preview',
            blocks: [
                {
                    id: 'showResponsivePreview',
                    type: 'switch',
                    label: 'Show responsive preview',
                },
                {
                    id: 'showResetButton',
                    type: 'switch',
                    label: 'Show reset button',
                },
            ],
        },
        {
            id: 'uiPatternBasicsLinks',
            type: 'sectionHeading',
            label: 'Links',
            blocks: [
                {
                    id: 'showSandboxLink',
                    type: 'switch',
                    label: 'Show sandbox link',
                },
            ],
        },
        {
            id: 'uiPatternBasicsSnippet',
            type: 'sectionHeading',
            label: 'Snippet',
            blocks: [
                {
                    id: 'showCode',
                    type: 'switch',
                    label: 'Show code',
                },
                {
                    id: 'isCodeEditable',
                    type: 'switch',
                    label: 'Editable',
                    show: (bundle) => !!bundle.getBlock('showCode')?.value,
                },
                {
                    id: 'shouldCollapseCodeByDefault',
                    type: 'switch',
                    label: 'Collapse by default',
                    show: (bundle) => !!bundle.getBlock('showCode')?.value,
                },
            ],
        },
        {
            id: 'uiPatternDependencies',
            type: 'sectionHeading',
            label: 'Dependencies',
            blocks: [
                {
                    id: 'showNpmDependencies',
                    type: 'switch',
                    label: 'Show NPM dependencies',
                },
                {
                    id: 'showExternalDependencies',
                    type: 'switch',
                    label: 'Show external dependencies',
                },
                {
                    id: 'shouldCollapseDependenciesByDefault',
                    type: 'switch',
                    label: 'Collapse by default',
                },
            ],
        },
    ],
    layout: [
        {
            id: 'uiPatternLabels',
            type: 'sectionHeading',
            label: 'Labels',
            blocks: [
                {
                    id: 'labelPosition',
                    type: 'segmentedControls',
                    label: 'Alignment',
                    choices: [
                        {
                            value: TextAlignment.Bottom,
                            icon: 'MediaObjectTextBottom',
                        },
                        {
                            value: TextAlignment.Top,
                            icon: 'MediaObjectTextTop',
                        },
                    ],
                },
            ],
        },
        {
            id: 'uiPatternLayout',
            type: 'sectionHeading',
            label: 'Preview',
            blocks: [
                {
                    id: 'alignment',
                    type: 'segmentedControls',
                    label: 'Alignment',
                    info: "Some settings won't apply if the container is too narrow.",
                    choices: [
                        {
                            value: Alignment.Left,
                            icon: 'ArrowAlignLeft',
                        },
                        {
                            value: Alignment.Center,
                            icon: 'ArrowAlignVerticalCentre',
                        },
                    ],
                },
                {
                    id: 'hasCustomPadding',
                    type: 'switch',
                    switchLabel: 'Custom',
                    label: 'Padding',
                    info: 'The spacing around the preview.',
                    onChange: (bundle) =>
                        presetCustomValue(bundle, PADDING_CHOICE_ID, PADDING_CUSTOM_ID, paddingValues),
                    on: [
                        {
                            id: PADDING_CUSTOM_ID,
                            type: 'input',
                            rules: [numericalOrPixelRule],
                            onChange: (bundle) => appendUnit(bundle, PADDING_CUSTOM_ID),
                        },
                    ],
                    off: [
                        {
                            id: PADDING_CHOICE_ID,
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: Padding.None,
                                    label: 'None',
                                },
                                {
                                    value: Padding.Small,
                                    label: 'S',
                                },
                                {
                                    value: Padding.Medium,
                                    label: 'M',
                                },
                                {
                                    value: Padding.Large,
                                    label: 'L',
                                },
                            ],
                        },
                    ],
                },
                {
                    id: 'isCustomHeight',
                    label: 'Height',
                    type: 'switch',
                    switchLabel: 'Custom',
                    onChange: (bundle) => presetCustomValue(bundle, 'heightChoice', 'customHeightValue', heightValues),

                    on: [
                        {
                            id: 'customHeightValue',
                            type: 'input',
                            rules: [numericalOrPixelRule],
                            placeholder: '60px',
                            onChange: (bundle) => appendUnit(bundle, 'customHeightValue'),
                        },
                    ],
                    off: [
                        {
                            id: 'heightChoice',
                            type: 'segmentedControls',
                            choices: [
                                {
                                    value: Height.Auto,
                                    label: 'Auto',
                                },
                                {
                                    value: Height.Small,
                                    label: 'S',
                                },
                                {
                                    value: Height.Medium,
                                    label: 'M',
                                },
                                {
                                    value: Height.Large,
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
            id: 'uiPreviewSection',
            type: 'sectionHeading',
            blocks: [
                {
                    id: 'sandpackTheme',
                    type: 'dropdown',
                    size: 'small',
                    label: 'Snippet color scheme',
                    choices: [
                        {
                            value: SandpackTheme.Dark,
                        },
                        {
                            value: SandpackTheme.Light,
                        },
                        {
                            value: SandpackTheme.Amethyst,
                        },
                        {
                            value: SandpackTheme.AquaBlue,
                        },
                        {
                            value: SandpackTheme.AtomDark,
                        },
                        {
                            value: SandpackTheme.Cobalt2,
                        },
                        {
                            value: SandpackTheme.Cyberpunk,
                        },
                        {
                            value: SandpackTheme.Dracula,
                        },
                        {
                            value: SandpackTheme.EcoLight,
                        },
                        {
                            value: SandpackTheme.FreeCodeCampDark,
                        },
                        {
                            value: SandpackTheme.GithubLight,
                        },
                        {
                            value: SandpackTheme.GruvboxDark,
                        },
                        {
                            value: SandpackTheme.GruvboxLight,
                        },
                        {
                            value: SandpackTheme.LevelUp,
                        },
                        {
                            value: SandpackTheme.MonokaiPro,
                        },
                        {
                            value: SandpackTheme.NeoCyan,
                        },
                        {
                            value: SandpackTheme.NightOwl,
                        },
                        {
                            value: SandpackTheme.SandpackDark,
                        },
                    ],
                },
                getBackgroundSettings({ label: 'Pattern background' }),
                BORDER_SETTING,
                getBorderRadiusSettings({ dependentSettingId: BORDER_SETTING.id }),
            ],
        },
    ],
});

export const settings = withSchemaDefaults(manifest, settingsStructure);
