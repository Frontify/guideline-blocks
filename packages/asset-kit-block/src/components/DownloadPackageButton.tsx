/* (c) Copyright Frontify Ltd., all rights reserved. */

import { BlockStyles, convertToRteValue, hasRichTextValue, joinClassNames } from '@frontify/guideline-blocks-settings';
import { RichTextEditor, type RichTextEditorProps } from '@frontify/guideline-blocks-settings/rich-text-editor';
import { type CSSProperties, useId, useState } from 'react';

import { type DownloadPackageButtonProps } from '../types';

const BUTTON_PLUGINS: NonNullable<RichTextEditorProps['plugins']> = [];
const BUTTON_TEXT_LABEL = 'Download button label';
const DEFAULT_BUTTON_TEXT = 'Download package';

const { hover: buttonPrimaryHover, ...buttonPrimaryStyles } = BlockStyles.buttonPrimary ?? {};

const buttonHoverVariables = {
    '--asset-kit-button-hover-background': buttonPrimaryHover?.backgroundColor ?? buttonPrimaryStyles.backgroundColor,
    '--asset-kit-button-hover-border': buttonPrimaryHover?.borderColor ?? buttonPrimaryStyles.borderColor,
    '--asset-kit-button-hover-color': buttonPrimaryHover?.color ?? buttonPrimaryStyles.color,
} as CSSProperties;

const buttonClassNames = joinClassNames([
    '[&>span>div]:!tw-@container-normal',
    'enabled:hover:!tw-bg-[color:var(--asset-kit-button-hover-background)]',
    'enabled:hover:!tw-border-[color:var(--asset-kit-button-hover-border)]',
    'enabled:hover:!tw-text-[color:var(--asset-kit-button-hover-color)]',
    'enabled:focus-visible:!tw-bg-[color:var(--asset-kit-button-hover-background)]',
    'enabled:focus-visible:!tw-border-[color:var(--asset-kit-button-hover-border)]',
    'enabled:focus-visible:!tw-text-[color:var(--asset-kit-button-hover-color)]',
    '[&>span_div]:tw-text-inherit',
    '[&>span_div]:tw-font-[family-name:inherit]',
    '[&>span_div]:tw-text-[length:inherit]',
    '[&>span_div]:tw-leading-[inherit]',
]);

export const DownloadPackageButton = ({
    buttonText,
    isDisabled,
    isEditing,
    onButtonTextChange,
    onDownload,
    screenReaderRef,
    titleId,
}: DownloadPackageButtonProps) => {
    const labelId = useId();

    let labelValue = convertToRteValue('p', DEFAULT_BUTTON_TEXT);

    if (buttonText !== undefined && hasRichTextValue(buttonText)) {
        labelValue = buttonText;
    }

    // The editor resets to any new `value`, so it stays fixed for the editing session.
    const [sessionValue, setSessionValue] = useState(labelValue);

    if (!isEditing && sessionValue !== labelValue) {
        setSessionValue(labelValue);
    }

    // In view mode the button is named by its content, so the editor label must not be set there.
    let buttonTextAriaLabel: string | undefined;

    if (isEditing) {
        buttonTextAriaLabel = BUTTON_TEXT_LABEL;
    }

    return (
        <button
            type="button"
            data-test-id="asset-kit-block-download-button"
            aria-labelledby={titleId ? `${labelId} ${titleId}` : labelId}
            className={buttonClassNames}
            disabled={isDisabled}
            onClick={isEditing ? undefined : onDownload}
            style={{
                ...buttonPrimaryStyles,
                ...buttonHoverVariables,
                ...(isDisabled ? { opacity: 0.5 } : null),
                overflow: 'visible',
            }}
        >
            <span id={labelId} className="tw-block">
                <RichTextEditor
                    value={sessionValue}
                    isEditing={isEditing}
                    plugins={BUTTON_PLUGINS}
                    showToolbar={false}
                    onTextChange={onButtonTextChange}
                    aria-label={buttonTextAriaLabel}
                />
            </span>
            <span
                data-test-id="asset-kit-block-screen-reader"
                ref={screenReaderRef}
                role="status"
                className="tw-absolute -tw-left-[10000px] tw-top-auto tw-w-1 tw-h-1 tw-overflow-hidden"
            />
        </button>
    );
};
