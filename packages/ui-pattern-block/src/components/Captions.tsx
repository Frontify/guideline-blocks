/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock } from '@frontify/app-bridge';
import { TextStyles, convertToRteValue, hasRichTextValue, joinClassNames } from '@frontify/guideline-blocks-settings';
import {
    AllTextStylePlugins,
    RichTextEditor,
    getDefaultPluginsWithLinkChooser,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { type ReactElement, useMemo } from 'react';

interface Props {
    appBridge: AppBridgeBlock;
    isEditing: boolean;
    title?: string;
    onTitleChange: (newValue: string) => void;
    description?: string;
    onDescriptionChange: (newValue: string) => void;
}

const TITLE_PLACEHOLDER = 'Pattern name';
const DESCRIPTION_PLACEHOLDER = 'Add a description here';

export const Captions = ({
    appBridge,
    description,
    isEditing,
    onDescriptionChange,
    onTitleChange,
    title,
}: Props): ReactElement => {
    const plugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge, AllTextStylePlugins), [appBridge]);
    const titleValue = title ?? convertToRteValue(TextStyles.imageTitle, '');
    const descriptionValue = description ?? convertToRteValue(TextStyles.imageCaption, '');

    return (
        <div className={joinClassNames(['tw-flex tw-flex-col tw-gap-1 tw-w-full'])}>
            <RichTextEditor
                isEditing={isEditing}
                onTextChange={onTitleChange}
                placeholder={TITLE_PLACEHOLDER}
                plugins={plugins}
                showSerializedText={hasRichTextValue(title)}
                value={titleValue}
            />
            <RichTextEditor
                isEditing={isEditing}
                onTextChange={onDescriptionChange}
                placeholder={DESCRIPTION_PLACEHOLDER}
                plugins={plugins}
                showSerializedText={hasRichTextValue(description)}
                value={descriptionValue}
            />
        </div>
    );
};
