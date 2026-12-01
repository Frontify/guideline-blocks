/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type BlockSettingsStructureExport, type SettingBlock } from '@frontify/guideline-blocks-settings';
import Ajv2020 from 'ajv/dist/2020';
import { isEqual } from 'lodash-es';
import { expect } from 'vitest';

import { type BlockManifest, mapSettings } from '../utils/settingsDefaults';

/**
 * Asserts that the manifest is the only source of the block's setting defaults: every `default` in its
 * `settingsSchema` is valid against its property, and every `defaultValue` the sidebar shows (including the ones the
 * `get*Settings` helpers add) equals the manifest `default` of the same id.
 *
 * @example
 * it('should take every default from manifest.json', () => {
 *     expectSettingsDefaults(manifest, settings);
 * });
 */
export const expectSettingsDefaults = (manifest: BlockManifest, settings: BlockSettingsStructureExport): void => {
    const { properties } = manifest.settingsSchema;
    const ajv = new Ajv2020({ strict: false });
    ajv.addSchema(manifest.settingsSchema, 'settings');

    const invalidDefaults = Object.entries(properties)
        .filter(([, property]) => 'default' in property)
        .filter(
            ([id, property]) =>
                !ajv.validate({ $ref: `settings#/properties/${id}` }, (property as { default: unknown }).default)
        )
        .map(([id]) => id);

    const defaultsMissingFromManifest: string[] = [];
    mapSettings(settings, (block: SettingBlock) => {
        const property = properties[block.id] as { default?: unknown } | undefined;
        const hasManifestDefault = property !== undefined && 'default' in property;
        if (
            block.defaultValue !== undefined &&
            (!hasManifestDefault || !isEqual(property.default, block.defaultValue))
        ) {
            defaultsMissingFromManifest.push(block.id);
        }
        return block;
    });

    expect(invalidDefaults, 'manifest defaults that are invalid against their schema').toEqual([]);
    expect(defaultsMissingFromManifest, 'sidebar defaults missing from manifest.json').toEqual([]);
};
