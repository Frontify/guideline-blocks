/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DEFAULTS } from '../settings';
import { type TemplateDependencies, type TemplateFiles } from '../types';

export const DEFAULT_BLOCK_SETTINGS = {
    ...DEFAULTS,
    files: {} as TemplateFiles,
    dependencies: {} as TemplateDependencies,
    paddingCustom: '0px',
    radiusValue: 4,
    description: undefined,
    title: undefined,
    // These disagree with the manifest defaults (`false`) and have since the block was introduced. The sidebar writes
    // `false` into new blocks, so only a block stored without the key reaches this fallback; it stays `true` so such
    // blocks keep rendering as they do today.
    showResetButton: true,
    showSandboxLink: true,
    showNpmDependencies: true,
    showExternalDependencies: true,
    shouldCollapseDependenciesByDefault: true,
};
