/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useBlockSettings, useEditorState } from '@frontify/app-bridge';
import { type BlockProps, joinClassNames } from '@frontify/guideline-blocks-settings';
import { RichTextEditor, getDefaultPluginsWithLinkChooser } from '@frontify/guideline-blocks-settings/rich-text-editor';
import { StyleProvider } from '@frontify/guideline-blocks-shared';
import { type ReactElement, useCallback, useMemo } from 'react';

import blockScope from '../block-scope.json';

import { DEFAULTS, PLACEHOLDER } from './settings';
import { type Settings, spacingValues } from './types';

const EDITOR_LABEL = 'Text';

export const TextBlock = ({ appBridge }: BlockProps): ReactElement => {
    const isEditing = useEditorState(appBridge);
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const { content, columnNumber, columnGutterSimple, columnGutterCustom, isColumnGutterCustom } = blockSettings;
    const gap = isColumnGutterCustom ? columnGutterCustom : spacingValues[columnGutterSimple];
    const columns = Number.parseInt(columnNumber ?? DEFAULTS.columnNumber);

    const plugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    const handleTextChange = useCallback((content: string) => setBlockSettings({ content }), [setBlockSettings]);

    return (
        <StyleProvider scope={blockScope.scope}>
            <div data-test-id="text-block-wrapper" className={joinClassNames([isEditing && 'tw-min-h-9'])}>
                <RichTextEditor
                    isEditing={isEditing}
                    value={content}
                    columns={columns}
                    gap={gap}
                    plugins={plugins}
                    placeholder={PLACEHOLDER}
                    onTextChange={handleTextChange}
                    aria-label={EDITOR_LABEL}
                />
            </div>
        </StyleProvider>
    );
};
