/* (c) Copyright Frontify Ltd., all rights reserved. */

import { TextStyles, convertToRteValue, hasRichTextValue } from '@frontify/guideline-blocks-settings';
import {
    RichTextEditor,
    TextStylePluginsWithoutImage,
    getDefaultPluginsWithLinkChooser,
    getTitlePlugins,
    legacyAutoformatPlugin,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { useCallback, useMemo } from 'react';

import { type InformationSectionProps } from '../types';

const ALIGN_PLUGIN_ID = 'align';
const TITLE_PLUGINS = [
    ...getTitlePlugins(TextStylePluginsWithoutImage).filter((plugin) => plugin.id !== ALIGN_PLUGIN_ID),
    legacyAutoformatPlugin(),
];
const TITLE_LABEL = 'Title';
const DESCRIPTION_LABEL = 'Description';

export const InformationSection = ({
    description,
    isEditing,
    setBlockSettings,
    title,
    titleId,
    appBridge,
}: InformationSectionProps) => {
    const descriptionPlugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    // RichTextEditor only reports changed values, so these don't need to compare against the current settings.
    const saveDescription = useCallback(
        (newDescription: string) => setBlockSettings({ description: newDescription }),
        [setBlockSettings]
    );

    const saveTitle = useCallback((newTitle: string) => setBlockSettings({ title: newTitle }), [setBlockSettings]);

    return (
        <div className="tw-flex-1 tw-space-y-2">
            <div id={titleId} data-test-id="block-title">
                <RichTextEditor
                    isEditing={isEditing}
                    plugins={TITLE_PLUGINS}
                    onTextChange={saveTitle}
                    placeholder="Add a title here ..."
                    showSerializedText={hasRichTextValue(title)}
                    value={title ?? convertToRteValue(TextStyles.heading3)}
                    aria-label={TITLE_LABEL}
                />
            </div>
            <div data-test-id="block-description">
                <RichTextEditor
                    isEditing={isEditing}
                    onTextChange={saveDescription}
                    placeholder="Add a description here ..."
                    showSerializedText={hasRichTextValue(description)}
                    value={description}
                    plugins={descriptionPlugins}
                    aria-label={DESCRIPTION_LABEL}
                />
            </div>
        </div>
    );
};
