/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useBlockAssets, useBlockSettings, useEditorState } from '@frontify/app-bridge';
import {
    boldPlugin,
    historyPlugin,
    italicPlugin,
    softBreakPlugin,
    strikethroughPlugin,
    underlinePlugin,
} from '@frontify/fondue/rich-text-editor/plugins';
import {
    type BlockProps,
    BlockStyles,
    THEME_PREFIX,
    TextStyles,
    convertToRteValue,
    joinClassNames,
    toRgbaString,
} from '@frontify/guideline-blocks-settings';
import {
    AllTextStylePlugins,
    RichTextEditor,
    legacyAutoformatPlugin,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { StyleProvider } from '@frontify/guideline-blocks-shared';
import { type ComponentProps, type FC, useCallback, useEffect } from 'react';

import blockScope from '../block-scope.json';

import { QuoteBlockIcon } from './QuoteBlockIcon';
import { CUSTOM_QUOTE_STYLE_LEFT_ID, CUSTOM_QUOTE_STYLE_RIGHT_ID, DEFAULTS } from './settings';
import { QuotationMarksAnchoring, QuoteSize, QuoteStyle, QuoteType, type Settings, quoteSizeMap } from './types';
import { flexBoxAlignmentClassNames, textAlignmentClassNames } from './utilities';

const QUOTE_PLUGINS: ComponentProps<typeof RichTextEditor>['plugins'] = [
    historyPlugin(),
    softBreakPlugin(),
    ...AllTextStylePlugins,
    boldPlugin(),
    italicPlugin(),
    underlinePlugin(),
    strikethroughPlugin(),
    legacyAutoformatPlugin(),
];
const EDITOR_LABEL = 'Quote';

export const QuoteBlock: FC<BlockProps> = ({ appBridge }) => {
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const isEditing = useEditorState(appBridge);

    const { blockAssets, deleteAssetIdsFromKey } = useBlockAssets(appBridge);
    const customLeftIcon = blockAssets?.[CUSTOM_QUOTE_STYLE_LEFT_ID]?.[0];
    const customRightIcon = blockAssets?.[CUSTOM_QUOTE_STYLE_RIGHT_ID]?.[0];

    useEffect(() => {
        if (!isEditing) {
            return;
        }
        if (!blockSettings.isCustomQuoteStyleRight && customRightIcon) {
            // oxlint-disable-next-line typescript/no-floating-promises
            deleteAssetIdsFromKey(CUSTOM_QUOTE_STYLE_RIGHT_ID, [customRightIcon.id]);
        }
        if (!blockSettings.isCustomQuoteStyleLeft && customLeftIcon) {
            // oxlint-disable-next-line typescript/no-floating-promises
            deleteAssetIdsFromKey(CUSTOM_QUOTE_STYLE_LEFT_ID, [customLeftIcon.id]);
        }
    }, [
        blockSettings.isCustomQuoteStyleLeft,
        blockSettings.isCustomQuoteStyleRight,
        customRightIcon,
        customLeftIcon,
        deleteAssetIdsFromKey,
        isEditing,
    ]);

    const isQuotationMarkType = blockSettings.type !== QuoteType.Indentation;
    const isFullWidth =
        blockSettings.quotationMarksAnchoring !== QuotationMarksAnchoring.HugText && isQuotationMarkType;
    const textAlignment = !isQuotationMarkType ? 'left' : (blockSettings.textAlignment ?? DEFAULTS.textAlignment);

    const themeStyle = getComputedStyle(document.body);
    const iconColor = blockSettings.isCustomQuotesColor
        ? toRgbaString(blockSettings.quotesColor ?? DEFAULTS.quotesColor)
        : (themeStyle.getPropertyValue(`${THEME_PREFIX}quote-color`) ?? toRgbaString(DEFAULTS.quotesColor));

    const accentLineColor = blockSettings.isCustomLineColor
        ? toRgbaString(blockSettings.accentLineColor ?? DEFAULTS.accentLineColor)
        : (themeStyle.getPropertyValue(`${THEME_PREFIX}quote-color`) ?? toRgbaString(DEFAULTS.accentLineColor));

    const borderStyles = blockSettings.showAccentLine
        ? {
              borderLeftStyle: blockSettings.lineType ?? DEFAULTS.lineType,
              borderLeftWidth: blockSettings.lineWidthValue ?? DEFAULTS.lineWidthValue,
              borderLeftColor: accentLineColor,
          }
        : undefined;

    const accentLineClassName = blockSettings.showAccentLine ? 'tw-pl-7' : 'tw-ml-7';
    const showAuthor = blockSettings.showAuthor && blockSettings.authorName;
    const sizeValue = blockSettings.sizeValue || quoteSizeMap[QuoteSize.LargeSize];

    const onChangeContent = useCallback((value: string) => setBlockSettings({ content: value }), [setBlockSettings]);

    const getWrapperClasses = () => {
        if (isFullWidth) {
            return 'tw-flex tw-justify-between tw-gap-x-7';
        }

        return joinClassNames(['tw-flex tw-gap-x-7', flexBoxAlignmentClassNames[textAlignment]]);
    };

    return (
        <StyleProvider scope={blockScope.scope}>
            <div data-test-id="quote-block" className={isEditing ? '' : 'tw-text-primary'}>
                <div className={getWrapperClasses()}>
                    {isQuotationMarkType && (
                        <QuoteBlockIcon
                            color={iconColor}
                            isCustomSize={blockSettings.isCustomSize}
                            sizeValue={sizeValue}
                            sizeChoice={blockSettings.sizeChoice}
                            customIcon={customLeftIcon}
                            quoteStyle={
                                blockSettings.isCustomQuoteStyleLeft
                                    ? QuoteStyle.Custom
                                    : (blockSettings.quoteStyleLeft ?? DEFAULTS.quoteStyleLeft)
                            }
                        />
                    )}

                    <figure
                        data-test-id="quote-block-author"
                        className={
                            isFullWidth && isQuotationMarkType ? 'tw-flex-1 tw-w-full tw-overflow-hidden' : 'tw-min-w-4'
                        }
                    >
                        <blockquote
                            style={isQuotationMarkType ? {} : borderStyles}
                            className={joinClassNames([
                                isQuotationMarkType ? '' : accentLineClassName,
                                textAlignmentClassNames[textAlignment],
                                // QuoteBlock owns the quote chrome rather than Fondue's default blockquote border.
                                '[&_blockquote]:tw-border-s-0',
                                '[&_blockquote]:tw-ps-0',
                                '[&>div]:!tw-@container-normal',
                            ])}
                        >
                            <RichTextEditor
                                placeholder={isEditing ? 'Add your quote text here' : undefined}
                                value={blockSettings.content ?? convertToRteValue(TextStyles.quote)}
                                onTextChange={onChangeContent}
                                plugins={QUOTE_PLUGINS}
                                isEditing={isEditing}
                                aria-label={EDITOR_LABEL}
                            />
                        </blockquote>
                        {showAuthor && (
                            <figcaption
                                className="tw-text-right tw-break-all"
                                style={{
                                    color: BlockStyles[TextStyles.p].color,
                                }}
                            >
                                {`- ${blockSettings.authorName}`}
                            </figcaption>
                        )}
                    </figure>
                    {isQuotationMarkType && (
                        <QuoteBlockIcon
                            color={iconColor}
                            isCustomSize={blockSettings.isCustomSize}
                            sizeValue={sizeValue}
                            sizeChoice={blockSettings.sizeChoice}
                            customIcon={customRightIcon}
                            quoteStyle={
                                blockSettings.isCustomQuoteStyleRight
                                    ? QuoteStyle.Custom
                                    : (blockSettings.quoteStyleRight ?? DEFAULTS.quoteStyleRight)
                            }
                            position="bottom"
                        />
                    )}
                </div>
            </div>
        </StyleProvider>
    );
};
