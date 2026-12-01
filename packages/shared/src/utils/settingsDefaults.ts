/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type BlockSettingsStructureExport, type SettingBlock } from '@frontify/guideline-blocks-settings';

/**
 * The part of a block's `manifest.json` that holds the setting defaults. The JSON Schema `default` of each property
 * in `settingsSchema` is the single source of truth for that setting's default: the platform and the MCP read it
 * from the published schema, the sidebar gets it through {@link withSchemaDefaults} and the component through
 * {@link getSettingsDefaults}.
 */
export type BlockManifest = { settingsSchema: { properties: Record<string, object> } };

type SchemaProperties<TManifest> = TManifest extends { settingsSchema: { properties: infer TProperties } }
    ? TProperties
    : never;

type KeysWithDefault<TManifest> = {
    [K in keyof SchemaProperties<TManifest>]: SchemaProperties<TManifest>[K] extends { default: unknown } ? K : never;
}[keyof SchemaProperties<TManifest>];

type DefaultOf<TManifest, K> = K extends keyof SchemaProperties<TManifest>
    ? SchemaProperties<TManifest>[K] extends { default: infer TDefault }
        ? TDefault
        : never
    : never;

/**
 * The settings that have a `default` in the manifest, typed as the block's settings type. Which keys exist, and
 * whether a default is `null`, is read from the manifest's JSON type, so a setting without a `default` is not on the
 * object and a non-null default is typed without `null`.
 */
export type SettingsDefaults<TSettings, TManifest> = {
    readonly [K in KeysWithDefault<TManifest> & keyof TSettings]-?: null extends DefaultOf<TManifest, K>
        ? Exclude<TSettings[K], undefined>
        : NonNullable<TSettings[K]>;
};

const SETTING_CHILDREN = ['blocks', 'on', 'off'] as const;

const getDefaultsById = (manifest: BlockManifest): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(manifest.settingsSchema.properties)
            .filter(([, property]) => 'default' in property)
            .map(([id, property]) => [id, (property as { default: unknown }).default])
    );

/**
 * Returns the defaults declared in the manifest's `settingsSchema`, for the component to fall back on.
 *
 * @example
 * import manifest from '../manifest.json';
 * export const DEFAULTS = getSettingsDefaults<Settings, typeof manifest>(manifest);
 */
export const getSettingsDefaults = <TSettings, TManifest extends BlockManifest>(
    manifest: TManifest
): SettingsDefaults<TSettings, TManifest> => getDefaultsById(manifest) as SettingsDefaults<TSettings, TManifest>;

const applyDefaults = (blocks: SettingBlock[], defaults: Record<string, unknown>): SettingBlock[] =>
    blocks.map((block) => {
        const result: Record<string, unknown> = { ...block };
        for (const key of SETTING_CHILDREN) {
            const children = result[key];
            if (Array.isArray(children)) {
                result[key] = applyDefaults(children as SettingBlock[], defaults);
            }
        }
        if (Object.prototype.hasOwnProperty.call(defaults, block.id)) {
            result.defaultValue = defaults[block.id];
        }
        return result as SettingBlock;
    });

/**
 * Sets the `defaultValue` of every setting, nested ones and the ones built by the `get*Settings` helpers included,
 * to the `default` of the manifest property with the same id. The manifest wins over any `defaultValue` already set,
 * so `settings.ts` declares no default values itself.
 *
 * @example
 * export const settings = withSchemaDefaults(manifest, defineSettings({ ... }));
 */
export const withSchemaDefaults = <TStructure extends BlockSettingsStructureExport>(
    manifest: BlockManifest,
    structure: TStructure
): TStructure => {
    const defaults = getDefaultsById(manifest);
    return Object.fromEntries(
        Object.entries(structure).map(([section, blocks]) => [section, applyDefaults(blocks, defaults)])
    ) as TStructure;
};

/** Calls `visit` for every setting in the structure, nested ones included. */
export const forEachSetting = (structure: BlockSettingsStructureExport, visit: (block: SettingBlock) => void): void => {
    const walk = (blocks: SettingBlock[]) => {
        for (const block of blocks) {
            visit(block);
            for (const key of SETTING_CHILDREN) {
                const children = (block as Record<string, unknown>)[key];
                if (Array.isArray(children)) {
                    walk(children as SettingBlock[]);
                }
            }
        }
    };
    for (const blocks of Object.values(structure)) {
        walk(blocks);
    }
};
