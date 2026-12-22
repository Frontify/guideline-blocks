/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { type Bundle } from '@frontify/guideline-blocks-settings';
import { expectSettingsDefaults } from '@frontify/guideline-blocks-shared/testing';
import { describe, expect, it } from 'vitest';

import manifest from '../manifest.json';

import { DEFAULTS, settings } from './settings';
import { Type } from './types';

const LABEL_IDS = ['infoLabel', 'noteLabel', 'tipLabel', 'warningLabel'];

const getLabelsSection = () => {
    const section = settings.basics?.find((block) => block.id === 'labelsSection');
    if (section?.type !== 'sectionHeading') {
        throw new Error('The "Labels" section is missing from the basics settings');
    }
    return section;
};

const getBundle = (type: string): Bundle => ({
    getBlock: (id) => (id === 'type' ? { value: type } : null),
    setBlockValue: () => {},
    getAppBridge: () => getAppBridgeBlockStub(),
});

const getShownLabelIds = (type: string) =>
    getLabelsSection()
        .blocks.filter((block) => block.show?.(getBundle(type)) ?? true)
        .map((block) => block.id);

describe('settings', () => {
    it('should take every default from manifest.json', () => {
        expectSettingsDefaults(manifest, settings);
    });

    it('should keep the labels section on a translated page', () => {
        expect(getLabelsSection().showForTranslations).toBe(true);
    });

    it('should have a label input for each callout type', () => {
        expect(getLabelsSection().blocks.map((block) => block.id)).toEqual(LABEL_IDS);
    });

    it.each([
        [Type.Info, 'infoLabel'],
        [Type.Note, 'noteLabel'],
        [Type.Tip, 'tipLabel'],
        [Type.Warning, 'warningLabel'],
    ])('should show only the label of the selected callout type (%s)', (type, labelId) => {
        expect(getShownLabelIds(type)).toEqual([labelId]);
    });

    it('should show the label of the default callout type when no type is stored', () => {
        expect(getShownLabelIds(DEFAULTS.type)).toEqual(['infoLabel']);
    });
});
