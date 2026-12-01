/* (c) Copyright Frontify Ltd., all rights reserved. */

import { expectSettingsDefaults } from '@frontify/guideline-blocks-shared/testing';
import { describe, it } from 'vitest';

import manifest from '../manifest.json';

import { settings } from './settings';

describe('settings', () => {
    it('should take every default from manifest.json', () => {
        expectSettingsDefaults(manifest, settings);
    });
});
