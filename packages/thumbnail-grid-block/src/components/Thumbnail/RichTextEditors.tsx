/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock } from '@frontify/app-bridge';
import { THEME_PREFIX, TextStyles, convertToRteValue } from '@frontify/guideline-blocks-settings';
import {
    RichTextEditor,
    TextStylePluginsWithoutImage,
    getDefaultPluginsWithLinkChooser,
    getTitlePlugins,
    legacyAutoformatPlugin,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { type CSSProperties, memo, useCallback, useMemo } from 'react';

const TITLE_PLUGINS = [...getTitlePlugins(TextStylePluginsWithoutImage), legacyAutoformatPlugin()];

type TitleMarginTopReset = CSSProperties &
    Record<
        `${typeof THEME_PREFIX}${'heading1' | 'heading2' | 'heading3' | 'heading4' | 'custom1' | 'custom2' | 'custom3' | 'body' | 'quote'}-margin-top`,
        '0px'
    >;

const TITLE_MARGIN_TOP_RESET: TitleMarginTopReset = {
    [`${THEME_PREFIX}heading1-margin-top`]: '0px',
    [`${THEME_PREFIX}heading2-margin-top`]: '0px',
    [`${THEME_PREFIX}heading3-margin-top`]: '0px',
    [`${THEME_PREFIX}heading4-margin-top`]: '0px',
    [`${THEME_PREFIX}custom1-margin-top`]: '0px',
    [`${THEME_PREFIX}custom2-margin-top`]: '0px',
    [`${THEME_PREFIX}custom3-margin-top`]: '0px',
    [`${THEME_PREFIX}body-margin-top`]: '0px',
    [`${THEME_PREFIX}quote-margin-top`]: '0px',
};

const getTitleLabel = (itemNumber: number) => `Title of thumbnail ${itemNumber}`;
const getDescriptionLabel = (itemNumber: number) => `Description of thumbnail ${itemNumber}`;

type RichTextEditorsProps = {
    isEditing: boolean;
    updateItem: (key: 'title' | 'description', value: string) => void;
    title?: string;
    description?: string;
    itemNumber: number;
    appBridge: AppBridgeBlock;
};

export const RichTextEditors = memo((props: RichTextEditorsProps) => {
    const { isEditing, updateItem, title, description, itemNumber, appBridge } = props;

    const descriptionPlugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);
    const handleTitleChange = useCallback((value: string) => updateItem('title', value), [updateItem]);
    const handleDescriptionChange = useCallback((value: string) => updateItem('description', value), [updateItem]);

    const memoizedTitle = useMemo(
        () => (
            <div style={TITLE_MARGIN_TOP_RESET}>
                <RichTextEditor
                    isEditing={isEditing}
                    onTextChange={handleTitleChange}
                    value={title ?? convertToRteValue(TextStyles.heading3)}
                    placeholder="Add a title"
                    plugins={TITLE_PLUGINS}
                    aria-label={getTitleLabel(itemNumber)}
                />
            </div>
        ),
        [title, isEditing, handleTitleChange, itemNumber]
    );
    const memoizedDescription = useMemo(
        () => (
            <RichTextEditor
                isEditing={isEditing}
                value={description ?? convertToRteValue()}
                plugins={descriptionPlugins}
                onTextChange={handleDescriptionChange}
                placeholder="Add a description"
                aria-label={getDescriptionLabel(itemNumber)}
            />
        ),
        [description, isEditing, handleDescriptionChange, descriptionPlugins, itemNumber]
    );

    return (
        <div className="tw-w-full" data-test-id="thumbnail-rte">
            {memoizedTitle}
            {memoizedDescription}
        </div>
    );
});

RichTextEditors.displayName = 'RichTextEditors';
