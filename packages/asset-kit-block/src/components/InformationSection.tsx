/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    AutoformatPlugin,
    BoldPlugin,
    ItalicPlugin,
    PluginComposer,
    ResetFormattingPlugin,
    SoftBreakPlugin,
    StrikethroughPlugin,
    TextStylePlugin,
    UnderlinePlugin,
} from '@frontify/fondue/rte';
import {
    RichTextEditor,
    TextStylePluginsWithoutImage,
    TextStyles,
    convertToRteValue,
    getDefaultPluginsWithLinkChooser,
    hasRichTextValue,
} from '@frontify/guideline-blocks-settings';
import { useCallback, useMemo } from 'react';

import { type InformationSectionProps } from '../types';

export const InformationSection = ({
    description,
    isEditing,
    setBlockSettings,
    title,
    titleId,
    appBridge,
}: InformationSectionProps) => {
    const customTitlePlugins = useMemo(() => {
        return new PluginComposer()
            .setPlugin([new SoftBreakPlugin(), new TextStylePlugin({ textStyles: TextStylePluginsWithoutImage })])
            .setPlugin([new BoldPlugin(), new ItalicPlugin(), new UnderlinePlugin(), new StrikethroughPlugin()])
            .setPlugin([new ResetFormattingPlugin(), new AutoformatPlugin()]);
    }, []);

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
                    plugins={customTitlePlugins}
                    onTextChange={saveTitle}
                    placeholder="Add a title here ..."
                    showSerializedText={hasRichTextValue(title)}
                    value={title ?? convertToRteValue(TextStyles.heading3)}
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
                />
            </div>
        </div>
    );
};
