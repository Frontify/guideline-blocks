/* (c) Copyright Frontify Ltd., all rights reserved. */

import { BlockStyles, convertToRteValue, hasRichTextValue, joinClassNames } from '@frontify/guideline-blocks-settings';
import { RichTextEditor, type RichTextEditorProps } from '@frontify/guideline-blocks-settings/rich-text-editor';
import { useCallback, useState } from 'react';

import { PreviewType } from '../types';

import { type CtaButtonProps } from './types';

const BUTTON_PLUGINS: NonNullable<RichTextEditorProps['plugins']> = [];
const BUTTON_TEXT_LABEL = 'Button text';
const DEFAULT_BUTTON_VALUE = convertToRteValue('p', 'Use this Template');
const RTE_DOCUMENT_INHERIT_CLASSES = [
    '[&_[class*="rte-document"]]:[color:inherit]',
    '[&_[class*="rte-document"]]:[font-family:inherit]',
    '[&_[class*="rte-document"]]:[font-size:inherit]',
    '[&_[class*="rte-document"]]:[line-height:inherit]',
];

export const CtaButton = ({
    blockSettings,
    isEditing,
    isDisabled,
    updateBlockSettings,
    handleNewPublication,
}: CtaButtonProps) => {
    const [buttonHover, setButtonHover] = useState<boolean>(false);
    const { buttonText, preview, buttonStyle } = blockSettings;
    // Once the label had text while editing, an empty value is the author's own and must not be replaced mid-edit.
    const [keepsEmptyLabel, setKeepsEmptyLabel] = useState(false);

    if (!isEditing && keepsEmptyLabel) {
        setKeepsEmptyLabel(false);
    }

    if (isEditing && !keepsEmptyLabel && hasRichTextValue(buttonText)) {
        setKeepsEmptyLabel(true);
    }

    const onButtonTextChange = useCallback(
        (newButtonText: string) => updateBlockSettings({ buttonText: newButtonText }),
        [updateBlockSettings]
    );

    const getButtonLabel = () => {
        if (keepsEmptyLabel || hasRichTextValue(buttonText)) {
            return buttonText;
        }

        return DEFAULT_BUTTON_VALUE;
    };

    const marginOverwrites = preview === PreviewType.None ? '!tw-m-0' : '!tw-mb-0';

    const buttonStyles = (() => {
        switch (buttonStyle) {
            case 'primary':
                return BlockStyles.buttonPrimary;
            case 'secondary':
                return BlockStyles.buttonSecondary;
            case 'tertiary':
                return BlockStyles.buttonTertiary;
            default:
                return BlockStyles.buttonPrimary;
        }
    })();

    return (
        <button
            type="button"
            data-test-id="cta-button"
            disabled={isDisabled}
            onClick={isEditing ? undefined : handleNewPublication}
            onMouseEnter={() => setButtonHover(true)}
            onMouseLeave={() => setButtonHover(false)}
            className={joinClassNames([
                'disabled:tw-opacity-50',
                marginOverwrites,
                'tw-max-w-full',
                '[&>div]:!tw-@container-normal',
                ...RTE_DOCUMENT_INHERIT_CLASSES,
            ])}
            style={{
                ...buttonStyles,
                ...(buttonHover ? buttonStyles?.hover : null),
            }}
        >
            <RichTextEditor
                value={getButtonLabel()}
                isEditing={isEditing}
                plugins={BUTTON_PLUGINS}
                showToolbar={false}
                onTextChange={onButtonTextChange}
                aria-label={BUTTON_TEXT_LABEL}
            />
        </button>
    );
};
