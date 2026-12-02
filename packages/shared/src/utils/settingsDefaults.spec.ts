/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type BlockSettingsStructureExport } from '@frontify/guideline-blocks-settings';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { expectSettingsDefaults } from '../testing';

import { getSettingsDefaults, mapSettings, withSchemaDefaults } from './settingsDefaults';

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

const structure: BlockSettingsStructureExport = {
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
};

const getDefaultValues = (settings: BlockSettingsStructureExport) => {
    const values: Record<string, unknown> = {};
    mapSettings(settings, (block) => {
        values[block.id] = block.defaultValue;
        return block;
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
        expect(getDefaultValues(withSchemaDefaults(manifest, structure))).toEqual({
            alignment: 'Left',
            hasBorder: true,
            borderWidth: '2px',
            title: undefined,
        });
    });

    it('should not change the structure it was given', () => {
        withSchemaDefaults(manifest, structure);

        expect(getDefaultValues(structure)).toEqual({
            alignment: undefined,
            hasBorder: false,
            borderWidth: '1px',
            title: undefined,
        });
    });
});

describe('expectSettingsDefaults', () => {
    it('should pass when every sidebar default comes from the manifest', () => {
        expectSettingsDefaults(manifest, withSchemaDefaults(manifest, structure));
    });

    it('should fail when a sidebar default is missing from the manifest', () => {
        expect(() => expectSettingsDefaults(manifest, structure)).toThrow(
            'sidebar defaults missing from manifest.json'
        );
    });

    it('should fail when a manifest default is invalid against its schema', () => {
        const invalid = {
            settingsSchema: { properties: { alignment: { type: 'string', enum: ['Left'], default: 'Up' } } },
        };

        expect(() => expectSettingsDefaults(invalid, {})).toThrow(
            'manifest defaults that are invalid against their schema'
        );
    });
});
