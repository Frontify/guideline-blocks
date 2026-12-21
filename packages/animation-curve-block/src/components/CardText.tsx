/* (c) Copyright Frontify Ltd., all rights reserved. */

import { TextStyles, convertToRteValue, joinClassNames } from '@frontify/guideline-blocks-settings';
import {
    RichTextEditor,
    TextStylePluginsWithoutImage,
    getDefaultPluginsWithLinkChooser,
    getTitlePlugins,
    legacyAutoformatPlugin,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { useMemo } from 'react';

import { type CardTextProps } from '../types';

const TITLE_PLUGINS = [...getTitlePlugins(TextStylePluginsWithoutImage), legacyAutoformatPlugin()];
const TITLE_LABEL = 'Animation curve title';
const DESCRIPTION_LABEL = 'Animation curve description';

export const CardText = ({
    appBridge,
    title,
    description,
    hasBorder,
    isEditing,
    setTitle,
    setDescription,
}: CardTextProps) => {
    const descriptionPlugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    const memoTitleRte = useMemo(() => {
        return (
            <RichTextEditor
                value={title || convertToRteValue(TextStyles.heading3)}
                placeholder="Add a title"
                onTextChange={setTitle}
                isEditing={isEditing}
                plugins={TITLE_PLUGINS}
                aria-label={TITLE_LABEL}
            />
        );
    }, [title, isEditing, setTitle]);

    const memoDescriptionRte = useMemo(() => {
        return (
            <RichTextEditor
                value={description || convertToRteValue()}
                placeholder="Add a description"
                onTextChange={setDescription}
                isEditing={isEditing}
                plugins={descriptionPlugins}
                aria-label={DESCRIPTION_LABEL}
            />
        );
    }, [description, isEditing, setDescription, descriptionPlugins]);
    return (
        <div className={joinClassNames([hasBorder && 'tw-px-4', 'tw-pt-4 tw-flex-1'])}>
            {memoTitleRte}
            <div>{memoDescriptionRte}</div>
        </div>
    );
};
