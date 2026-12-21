/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    boldPlugin,
    historyPlugin,
    italicPlugin,
    resetFormattingPlugin,
    softBreakPlugin,
    strikethroughPlugin,
    underlinePlugin,
} from '@frontify/fondue/rich-text-editor/plugins';
import {
    BlockStyles,
    THEME_PREFIX,
    TextStyles,
    convertToRteValue,
    hasRichTextValue,
} from '@frontify/guideline-blocks-settings';
import {
    RichTextEditor,
    TextStylePluginsWithoutImage,
    getDefaultPluginsWithLinkChooser,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { type ComponentProps, type CSSProperties, useCallback, useMemo } from 'react';

import { type TemplateTextProps } from './types';

const TITLE_PLUGINS: ComponentProps<typeof RichTextEditor>['plugins'] = [
    historyPlugin(),
    softBreakPlugin(),
    ...TextStylePluginsWithoutImage,
    boldPlugin(),
    italicPlugin(),
    underlinePlugin(),
    strikethroughPlugin(),
    resetFormattingPlugin(),
];
const TITLE_LABEL = 'Template title';
const DESCRIPTION_LABEL = 'Template description';

export const TemplateText = ({
    appBridge,
    updateBlockSettings,
    title,
    description,
    pageCount,
    isEditing,
    hasTitleOnly,
    templateTextKey,
}: TemplateTextProps) => {
    const pageCountStyles = BlockStyles[TextStyles.imageCaption];
    const pageCountLabel = pageCount === 1 ? 'page' : 'pages';

    const saveTitle = useCallback(
        async (newTitle: string) => {
            await updateBlockSettings({ title: newTitle });
        },
        [updateBlockSettings]
    );

    const saveDescription = useCallback(
        async (newDescription: string) => {
            await updateBlockSettings({ description: newDescription });
        },
        [updateBlockSettings]
    );

    const descriptionPlugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    const memoTitleRte = useMemo(
        () => (
            <RichTextEditor
                value={title ?? convertToRteValue(TextStyles.heading3)}
                placeholder="Add a title"
                onTextChange={saveTitle}
                isEditing={isEditing}
                showSerializedText={hasRichTextValue(title)}
                plugins={TITLE_PLUGINS}
                aria-label={TITLE_LABEL}
                key={templateTextKey}
            />
        ),
        [isEditing, saveTitle, title, templateTextKey]
    );

    const memoDescriptionRte = useMemo(
        () => (
            <RichTextEditor
                value={description}
                placeholder="Add a description for your template"
                onTextChange={saveDescription}
                showSerializedText={hasRichTextValue(description)}
                isEditing={isEditing}
                plugins={descriptionPlugins}
                aria-label={DESCRIPTION_LABEL}
                key={templateTextKey}
            />
        ),
        [descriptionPlugins, description, isEditing, saveDescription, templateTextKey]
    );

    const getOverwrittenThemeSettings = (): CSSProperties => {
        const removeMarginTop = {
            [`${THEME_PREFIX}heading1-margin-top`]: '0',
            [`${THEME_PREFIX}heading2-margin-top`]: '0',
            [`${THEME_PREFIX}heading3-margin-top`]: '0',
            [`${THEME_PREFIX}heading4-margin-top`]: '0',
            [`${THEME_PREFIX}custom1-margin-top`]: '0',
            [`${THEME_PREFIX}custom2-margin-top`]: '0',
            [`${THEME_PREFIX}custom3-margin-top`]: '0',
            [`${THEME_PREFIX}body-margin-top`]: '0',
            [`${THEME_PREFIX}quote-margin-top`]: '0',
        } as CSSProperties;
        const removeMarginBottom = {
            [`${THEME_PREFIX}heading1-margin-bottom`]: '0',
            [`${THEME_PREFIX}heading2-margin-bottom`]: '0',
            [`${THEME_PREFIX}heading3-margin-bottom`]: '0',
            [`${THEME_PREFIX}heading4-margin-bottom`]: '0',
            [`${THEME_PREFIX}custom1-margin-bottom`]: '0',
            [`${THEME_PREFIX}custom2-margin-bottom`]: '0',
            [`${THEME_PREFIX}custom3-margin-bottom`]: '0',
            [`${THEME_PREFIX}body-margin-bottom`]: '0',
            [`${THEME_PREFIX}quote-margin-bottom`]: '0',
        } as CSSProperties;

        return hasTitleOnly ? { ...removeMarginTop, ...removeMarginBottom } : removeMarginTop;
    };

    return (
        <div>
            <div className="tw-flow-root" data-test-id="title" style={getOverwrittenThemeSettings()}>
                {memoTitleRte}
            </div>

            {pageCount !== undefined && (
                <div className="tw-mb-2" data-test-id="page-count">
                    <span style={{ ...pageCountStyles }}>{`${pageCount} ${pageCountLabel}`}</span>
                </div>
            )}

            <div className={isEditing || hasRichTextValue(description) ? 'tw-mt-2' : ''} data-test-id="description">
                {memoDescriptionRte}
            </div>
        </div>
    );
};
