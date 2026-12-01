/* (c) Copyright Frontify Ltd., all rights reserved. */

/// <reference types="vite/client" />

import { type BlockSettingsStructureExport, type SettingBlock } from '@frontify/guideline-blocks-settings';
import Ajv2020 from 'ajv/dist/2020';
import { isEqual } from 'lodash-es';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { type BlockManifest, forEachSetting, getSettingsDefaults, withSchemaDefaults } from './settingsDefaults';

const manifest = {
    settingsSchema: {
        properties: {
            alignment: { type: 'string', enum: ['Left', 'Right'], default: 'Left' },
            hasBorder: { type: 'boolean', default: true },
            borderWidth: { type: 'string', default: '2px' },
            borderColor: { type: ['object', 'null'], default: null },
            title: { type: 'string' },
        },
    },
};

type Settings = {
    alignment?: 'Left' | 'Right';
    hasBorder?: boolean;
    borderWidth?: string | null;
    borderColor?: string | null;
    title?: string;
};

const getDefaultValues = (structure: BlockSettingsStructureExport) => {
    const values: Record<string, unknown> = {};
    forEachSetting(structure, (block) => {
        values[block.id] = block.defaultValue;
    });
    return values;
};

describe('getSettingsDefaults', () => {
    it('should return the manifest defaults by setting id', () => {
        const defaults = getSettingsDefaults<Settings, typeof manifest>(manifest);

        expect(defaults).toEqual({ alignment: 'Left', hasBorder: true, borderWidth: '2px', borderColor: null });
        expectTypeOf(defaults.borderWidth).toEqualTypeOf<string>();
        expectTypeOf(defaults.borderColor).toEqualTypeOf<string | null>();
        // @ts-expect-error `title` has no default in the manifest
        expect(defaults.title).toBeUndefined();
    });
});

describe('withSchemaDefaults', () => {
    it('should set the manifest defaults on top-level and nested settings', () => {
        const settings = withSchemaDefaults(manifest, {
            layout: [{ id: 'alignment', type: 'segmentedControls', choices: [] }],
            style: [
                {
                    id: 'hasBorder',
                    type: 'switch',
                    defaultValue: false,
                    on: [{ id: 'borderWidth', type: 'input', defaultValue: '1px' }],
                },
            ],
            basics: [{ id: 'title', type: 'input' }],
        });

        expect(getDefaultValues(settings)).toEqual({
            alignment: 'Left',
            hasBorder: true,
            borderWidth: '2px',
            borderColor: undefined,
            title: undefined,
        });
    });
});

type BlockModule = { settings: BlockSettingsStructureExport | (() => Promise<BlockSettingsStructureExport>) };

const manifests = import.meta.glob<{ default: Partial<BlockManifest> }>('../../../*-block/manifest.json', {
    eager: true,
});
const settingsModules = import.meta.glob<BlockModule>('../../../*-block/src/settings.{ts,tsx}');

const blocksWithSchema = Object.entries(manifests).flatMap(([path, { default: blockManifest }]) => {
    const { settingsSchema } = blockManifest;
    const loadSettings =
        settingsModules[path.replace('manifest.json', 'src/settings.ts')] ??
        settingsModules[path.replace('manifest.json', 'src/settings.tsx')];
    return settingsSchema ? [{ name: path.split('/')[3], manifest: { settingsSchema }, loadSettings }] : [];
});

describe.each(blocksWithSchema)('$name settings defaults', ({ manifest: blockManifest, loadSettings }) => {
    const { properties } = blockManifest.settingsSchema;

    it('should declare defaults that are valid against the settings schema', () => {
        const ajv = new Ajv2020({ strict: false });
        ajv.addSchema(blockManifest.settingsSchema, 'settings');

        const invalid = Object.entries(properties)
            .filter(([, property]) => 'default' in property)
            .filter(
                ([id, property]) =>
                    !ajv.validate({ $ref: `settings#/properties/${id}` }, (property as { default: unknown }).default)
            )
            .map(([id]) => id);

        expect(invalid).toEqual([]);
    });

    it('should take every sidebar default from manifest.json', async () => {
        const { settings } = await loadSettings();
        const structure = typeof settings === 'function' ? await settings() : settings;

        const withoutManifestDefault: SettingBlock['id'][] = [];
        forEachSetting(structure, (block) => {
            const property = properties[block.id];
            const hasManifestDefault = property !== undefined && 'default' in property;
            if (
                block.defaultValue !== undefined &&
                (!hasManifestDefault || !isEqual(property.default, block.defaultValue))
            ) {
                withoutManifestDefault.push(block.id);
            }
        });

        expect(withoutManifestDefault).toEqual([]);
    }, 30_000); // the first block's settings import is slow when the whole suite runs
});
