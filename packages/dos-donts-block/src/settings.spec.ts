/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Bundle } from '@frontify/guideline-blocks-settings';
import { expectSettingsDefaults } from '@frontify/guideline-blocks-shared/testing';
import { describe, expect, it } from 'vitest';

import manifest from '../manifest.json';

import { settings } from './settings';
import { GroupArrangement } from './types';

type SidebarBlock = {
    id: string;
    defaultValue?: unknown;
    show?: (bundle: Bundle) => boolean;
    blocks?: SidebarBlock[];
    on?: SidebarBlock[];
};

const itemsSection = (settings.layout as SidebarBlock[]).find((block) => block.id === 'itemsSection');
const layoutBlocks = itemsSection?.blocks ?? [];

const getLayoutBlock = (id: string) => layoutBlocks.find((block) => block.id === id);

const createBundle = (values: Record<string, unknown>) =>
    ({
        getBlock: (id: string) => (id in values ? { value: values[id] } : null),
        setBlockValue: () => {},
    }) as unknown as Bundle;

const isShown = (id: string, values: Record<string, unknown>) => getLayoutBlock(id)?.show?.(createBundle(values));

const STACKED = { isGroupedByType: true, groupArrangement: GroupArrangement.Stacked };
const SIDE_BY_SIDE = { isGroupedByType: true, groupArrangement: GroupArrangement.SideBySide };
// The arrangement keeps its value when the switch is turned off again.
const SWITCHED_OFF = { isGroupedByType: false, groupArrangement: GroupArrangement.SideBySide };

describe('settings', () => {
    it('should take every default from manifest.json', () => {
        expectSettingsDefaults(manifest, settings);
    });

    it('should offer the arrangement only while grouping is switched on', () => {
        const groupSwitch = getLayoutBlock('isGroupedByType');

        expect(groupSwitch?.defaultValue).toBe(false);
        expect(groupSwitch?.on?.map((block) => block.id)).toEqual(['groupArrangement']);
        expect(groupSwitch?.on?.[0].defaultValue).toBe(GroupArrangement.Stacked);
        expect(getLayoutBlock('groupArrangement')).toBeUndefined();
    });

    it("should hide the column count while Dos and Don'ts are side by side", () => {
        expect(isShown('columns', SIDE_BY_SIDE)).toBe(false);
        expect(isShown('columns', STACKED)).toBe(true);
        expect(isShown('columns', SWITCHED_OFF)).toBe(true);
        expect(isShown('columns', {})).toBe(true);
    });

    it('should offer to keep two columns next to each other only when the column count applies', () => {
        expect(isShown('keepSideBySide', { columns: '2' })).toBe(true);
        expect(isShown('keepSideBySide', { columns: '2', ...STACKED })).toBe(true);
        expect(isShown('keepSideBySide', { columns: '2', ...SIDE_BY_SIDE })).toBe(false);
        expect(isShown('keepSideBySide', { columns: '3' })).toBe(false);
    });

    it('should show the column gutter whenever there is more than one column', () => {
        expect(isShown('isCustomColumnGutter', { columns: '1' })).toBe(false);
        expect(isShown('isCustomColumnGutter', { columns: '1', ...STACKED })).toBe(false);
        expect(isShown('isCustomColumnGutter', { columns: '1', ...SIDE_BY_SIDE })).toBe(true);
        expect(isShown('isCustomColumnGutter', { columns: '1', ...SWITCHED_OFF })).toBe(false);
        expect(isShown('isCustomColumnGutter', { columns: '3' })).toBe(true);
    });
});
