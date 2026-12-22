/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { TextStyles, convertToRteValue } from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QuoteBlock } from './QuoteBlock';
import { CUSTOM_QUOTE_STYLE_LEFT_ID, CUSTOM_QUOTE_STYLE_RIGHT_ID } from './settings';
import { QuotationMarksAnchoring, QuoteSize, QuoteStyle, QuoteType, TextAlignment } from './types';

const QUOTE_BLOCK_TEST_ID = 'quote-block';
const QUOTE_BLOCK_AUTHOR_TEST_ID = 'quote-block-author';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';

const EXAMPLE_COLOR = {
    red: 22,
    green: 181,
    blue: 181,
    alpha: 1,
    name: 'Java',
};

const LEFT_ICON_PATH =
    'M0.457174 0.149994V0.351933L0.284083 0.500418L0.457174 0.648054V0.849994L0.166992 0.601388V0.399448L0.457174 0.149994ZM0.542871 0.399448L0.833053 0.149994V0.351933L0.659962 0.500418L0.833053 0.648054V0.849994L0.542871 0.601388V0.399448Z';
const RIGHT_ICON_PATH = 'M0.681201 0.849994V0.149994H0.551937V0.731684H0.318604V0.849994H0.681201Z';
const LEGACY_SLATE_WITH_BOLD = '[{"type":"quote","children":[{"text":"a"},{"text":"b","bold":true}]}]';
const ITALIC_SHORTCUT = '{Control>}i{/Control}';
const UNDERLINE_SHORTCUT = '{Control>}u{/Control}';
const STRIKETHROUGH_SHORTCUT = '{Control>}{Shift>}x{/Shift}{/Control}';

const renderQuoteBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [QuoteBlockWithStubs, appBridge] = withAppBridgeBlockStubs(QuoteBlock, appBridgeProps);
    const utils = render(<QuoteBlockWithStubs />);
    return { ...utils, appBridge };
};

const getQuoteBlock = () => screen.getByTestId(QUOTE_BLOCK_TEST_ID);

const getContentEditable = async () => {
    const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);

    return waitFor(() => {
        const element = editor.querySelector('[contenteditable=true]');

        if (!(element instanceof HTMLElement)) {
            throw new Error('Expected contenteditable element');
        }

        return element;
    });
};

type LegacySlateLeaf = { text: string; italic?: boolean; underline?: boolean; strikethrough?: boolean };

const expectLegacySlateChildrenSave = (
    appBridge: ReturnType<typeof renderQuoteBlock>['appBridge'],
    children: LegacySlateLeaf[]
) => {
    expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
    expect(appBridge.updateBlockSettings.lastCall.args).toEqual([
        { content: JSON.stringify([{ type: 'quote', children }]) },
    ]);
};

const expectLegacySlateSave = (appBridge: ReturnType<typeof renderQuoteBlock>['appBridge'], text: string) => {
    expectLegacySlateChildrenSave(appBridge, [{ text }]);
};

type LegacySlateNode = { type?: string; text?: string; children?: LegacySlateNode[] };

const legacyListItem = (text: string): LegacySlateNode => ({
    type: 'li',
    children: [{ type: 'lic', children: [{ text }] }],
});

const LEGACY_LIST_CONTENT = JSON.stringify([
    { type: 'ul', children: [legacyListItem('one'), legacyListItem('two')] },
    { type: 'quote', children: [{ text: 'tail' }] },
]);

const collectLeafTexts = (node: LegacySlateNode): string[] => {
    if (node.text !== undefined) {
        return [node.text];
    }

    return (node.children ?? []).flatMap(collectLeafTexts);
};

const getSavedLeafTexts = (appBridge: ReturnType<typeof renderQuoteBlock>['appBridge']) => {
    const { content } = appBridge.updateBlockSettings.lastCall.args[0] as { content: string };

    return (JSON.parse(content) as LegacySlateNode[]).flatMap(collectLeafTexts);
};

const expectListTextKept = (appBridge: ReturnType<typeof renderQuoteBlock>['appBridge'], typedText: string) => {
    const savedText = getSavedLeafTexts(appBridge).join('');

    expect(savedText).toContain(typedText);
    expect(savedText.replace(typedText, '')).toBe('onetwotail');
};

const typeQuote = async (text: string) => {
    const contentEditable = await getContentEditable();
    const quote = contentEditable.querySelector('blockquote');

    if (!(quote instanceof HTMLElement)) {
        throw new Error('Expected quote element');
    }

    await userEvent.type(quote, text);
};

describe('Quote Block', () => {
    beforeEach(() => {
        stubIntersectingObserver();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render a quotation mark, clear the blockquote border and padding, and reset the editor container', () => {
        renderQuoteBlock();

        expect(getQuoteBlock().querySelectorAll('svg')).toHaveLength(1);
        expect(screen.getByTestId(QUOTE_BLOCK_AUTHOR_TEST_ID).querySelector('blockquote')).toHaveClass(
            '[&_blockquote]:tw-border-s-0',
            '[&_blockquote]:tw-ps-0',
            '[&>div]:!tw-@container-normal'
        );
    });

    it('should render a quote block with indentation', () => {
        renderQuoteBlock({
            blockSettings: {
                type: QuoteType.Indentation,
                showAccentLine: true,
            },
        });

        expect(getQuoteBlock().querySelector('svg')).not.toBeInTheDocument();
        expect(screen.getByTestId(QUOTE_BLOCK_AUTHOR_TEST_ID).querySelector('blockquote')).toHaveStyle({
            borderLeftStyle: 'solid',
            borderLeftWidth: '2px',
        });
    });

    it('should render a quote block with two selected quotation marks', () => {
        renderQuoteBlock({
            blockSettings: {
                quoteStyleLeft: QuoteStyle.DoubleChevronLeft,
                quoteStyleRight: QuoteStyle.HookBracketRight,
            },
        });

        const paths = getQuoteBlock().querySelectorAll('svg path');
        expect(paths[0]).toHaveAttribute('d', LEFT_ICON_PATH);
        expect(paths[paths.length - 1]).toHaveAttribute('d', RIGHT_ICON_PATH);
    });

    it('should not render quotation marks when none are selected', () => {
        renderQuoteBlock({
            blockSettings: {
                quoteStyleLeft: QuoteStyle.None,
                quoteStyleRight: QuoteStyle.None,
            },
        });

        expect(getQuoteBlock().querySelector('svg')).not.toBeInTheDocument();
    });

    it('should render a quote block with a quote and an author', async () => {
        renderQuoteBlock({
            blockSettings: {
                content: convertToRteValue(TextStyles.quote, 'Space is cool!'),
                authorName: 'James Webb',
                showAuthor: true,
            },
            editorState: true,
        });

        await waitFor(() => {
            expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveTextContent('Space is cool!');
        });
        expect(screen.getByTestId(QUOTE_BLOCK_AUTHOR_TEST_ID)).toHaveTextContent('James Webb');
    });

    it('should render stored quote content in view mode', async () => {
        renderQuoteBlock({
            blockSettings: {
                content: convertToRteValue(TextStyles.quote, 'Space is cool!'),
            },
            editorState: false,
        });

        expect(await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent('Space is cool!');
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should write content to a quote block', async () => {
        renderQuoteBlock({ editorState: true });

        const contentEditable = await getContentEditable();

        await userEvent.type(contentEditable, 'This is a quote.');

        await waitFor(() => {
            expect(contentEditable).toHaveTextContent('This is a quote.');
        });
    });

    it('should save legacy Slate JSON to content on blur', async () => {
        const { appBridge } = renderQuoteBlock({ editorState: true });

        await typeQuote('This is a quote.');
        await userEvent.tab();

        await waitFor(() => {
            expectLegacySlateSave(appBridge, 'This is a quote.');
        });
    });

    it('should convert typed dashes and ellipsis to typographic characters on blur', async () => {
        const { appBridge } = renderQuoteBlock({ editorState: true });

        await typeQuote('a -- b ... c');
        await userEvent.tab();

        await waitFor(() => {
            expectLegacySlateSave(appBridge, 'a — b … c');
        });
    });

    it('should render bold marks from stored legacy Slate JSON in view mode', async () => {
        renderQuoteBlock({
            blockSettings: { content: LEGACY_SLATE_WITH_BOLD },
            editorState: false,
        });

        const content = await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID);
        expect(content.querySelector('strong')).toHaveTextContent(/^b$/);
    });

    it('should not save stored legacy Slate JSON when the editor is only focused and blurred', async () => {
        const { appBridge } = renderQuoteBlock({
            blockSettings: { content: LEGACY_SLATE_WITH_BOLD },
            editorState: true,
        });

        await userEvent.click(await getContentEditable());
        await userEvent.tab();

        expect(appBridge.updateBlockSettings.called).toBe(false);
    });

    it('should show plain text content that is not Slate JSON in edit mode', async () => {
        renderQuoteBlock({
            blockSettings: { content: 'Space is cool!' },
            editorState: true,
        });

        await waitFor(() => {
            expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveTextContent('Space is cool!');
        });
    });

    it('should show plain text content that is not Slate JSON in view mode', async () => {
        renderQuoteBlock({
            blockSettings: { content: 'Space is cool!' },
            editorState: false,
        });

        expect(await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent('Space is cool!');
    });

    it('should save a soft line break from Shift+Enter on blur', async () => {
        const { appBridge } = renderQuoteBlock({ editorState: true });

        await typeQuote('a');
        await userEvent.keyboard('{Shift>}{Enter}{/Shift}b');
        await userEvent.tab();

        await waitFor(() => {
            expectLegacySlateSave(appBridge, 'a\nb');
        });
    });

    it.each([
        { mark: 'italic', shortcut: ITALIC_SHORTCUT, markedLeaf: { text: 'b', italic: true } },
        { mark: 'underline', shortcut: UNDERLINE_SHORTCUT, markedLeaf: { text: 'b', underline: true } },
        { mark: 'strikethrough', shortcut: STRIKETHROUGH_SHORTCUT, markedLeaf: { text: 'b', strikethrough: true } },
    ])('should save text typed after the $mark shortcut with the mark applied', async ({ shortcut, markedLeaf }) => {
        const { appBridge } = renderQuoteBlock({ editorState: true });

        await typeQuote('a');
        await userEvent.keyboard(shortcut);
        await userEvent.keyboard('b');
        await userEvent.tab();

        await waitFor(() => {
            expectLegacySlateChildrenSave(appBridge, [{ text: 'a' }, markedLeaf]);
        });
    });

    it('should keep every stored list item when the author tabs into the editor and types', async () => {
        const { appBridge } = renderQuoteBlock({
            blockSettings: { content: LEGACY_LIST_CONTENT },
            editorState: true,
        });

        await screen.findByRole('textbox', { name: 'Quote' });
        await userEvent.tab();
        await userEvent.keyboard('Z');
        // happy-dom places no caret on Tab focus, so only the click-typed '!' is sure to force a save
        await typeQuote('!');
        await userEvent.tab();

        await waitFor(() => {
            const savedText = getSavedLeafTexts(appBridge).join('');

            expect(savedText).toContain('!');
            expect(savedText.replace('Z', '').replace('!', '')).toBe('onetwotail');
        });
    });

    it('should keep every stored list item when the author types into the first block', async () => {
        const { appBridge } = renderQuoteBlock({
            blockSettings: { content: LEGACY_LIST_CONTENT },
            editorState: true,
        });

        const editor = await getContentEditable();
        const firstBlock = editor.firstElementChild;

        if (!(firstBlock instanceof HTMLElement)) {
            throw new Error('Expected first block element');
        }

        await userEvent.type(firstBlock, 'Z');
        await userEvent.tab();

        await waitFor(() => {
            expectListTextKept(appBridge, 'Z');
        });
    });

    it('should name the editor in edit mode', async () => {
        renderQuoteBlock({ editorState: true });

        expect(await screen.findByRole('textbox', { name: 'Quote' })).toBeInTheDocument();
    });

    it('should render a quote block with the correct styling', () => {
        renderQuoteBlock({
            blockSettings: {
                sizeChoice: QuoteSize.LargeSize,
                quotesColor: EXAMPLE_COLOR,
                isCustomQuotesColor: true,
            },
        });

        expect(getQuoteBlock().querySelector('svg')).toHaveStyle({
            width: '32px',
            height: '32px',
            color: 'rgb(22, 181, 181)',
        });
    });

    describe('custom icons', () => {
        it('should render a quote block with custom icons', () => {
            renderQuoteBlock({
                blockSettings: {
                    isCustomQuoteStyleLeft: true,
                    isCustomQuoteStyleRight: true,
                    sizeChoice: QuoteSize.LargeSize,
                    isCustomQuotesColor: true,
                    quotesColor: EXAMPLE_COLOR,
                },
                blockAssets: {
                    [CUSTOM_QUOTE_STYLE_LEFT_ID]: [AssetDummy.with(342)],
                    [CUSTOM_QUOTE_STYLE_RIGHT_ID]: [AssetDummy.with(342)],
                },
            });

            const images = getQuoteBlock().querySelectorAll('img');
            expect(getQuoteBlock().querySelector('svg')).not.toBeInTheDocument();
            expect(images).toHaveLength(2);
            expect(images[0]).toHaveStyle({
                width: '32px',
                height: '32px',
                color: 'rgb(22, 181, 181)',
            });
        });

        it('should not render custom icons when no assets are uploaded', () => {
            renderQuoteBlock({
                blockSettings: {
                    isCustomQuoteStyleLeft: true,
                    isCustomQuoteStyleRight: true,
                },
            });

            expect(getQuoteBlock().querySelector('svg')).not.toBeInTheDocument();
            expect(getQuoteBlock().querySelector('img')).not.toBeInTheDocument();
        });

        it('should render a quote block with one custom and one default icon', () => {
            renderQuoteBlock({
                blockSettings: {
                    isCustomQuoteStyleLeft: true,
                    quoteStyleRight: QuoteStyle.HookBracketRight,
                },
                blockAssets: {
                    [CUSTOM_QUOTE_STYLE_LEFT_ID]: [AssetDummy.with(342)],
                },
            });

            expect(getQuoteBlock().querySelectorAll('svg')).toHaveLength(1);
            expect(getQuoteBlock().querySelectorAll('img')).toHaveLength(1);
        });
        it('should delete each custom icon once when its switch is off and the deletion is still pending', () => {
            const [QuoteBlockWithStubs, appBridge] = withAppBridgeBlockStubs(QuoteBlock, {
                editorState: true,
                blockSettings: {
                    isCustomQuoteStyleLeft: false,
                    isCustomQuoteStyleRight: false,
                },
                blockAssets: {
                    [CUSTOM_QUOTE_STYLE_LEFT_ID]: [AssetDummy.with(342)],
                    [CUSTOM_QUOTE_STYLE_RIGHT_ID]: [AssetDummy.with(343)],
                },
            });
            appBridge.deleteAssetIdsFromBlockAssetKey.callsFake(() => new Promise<void>(() => {}));

            const { rerender } = render(<QuoteBlockWithStubs />);
            rerender(<QuoteBlockWithStubs />);
            rerender(<QuoteBlockWithStubs />);

            const deleteStub = appBridge.deleteAssetIdsFromBlockAssetKey;
            expect(deleteStub.callCount).toBe(2);
            expect(deleteStub.calledWith(CUSTOM_QUOTE_STYLE_LEFT_ID, [342])).toBe(true);
            expect(deleteStub.calledWith(CUSTOM_QUOTE_STYLE_RIGHT_ID, [343])).toBe(true);
        });
    });

    describe('alignments', () => {
        it.each([
            [TextAlignment.Left, 'tw-text-left'],
            [TextAlignment.Center, 'tw-text-center'],
            [TextAlignment.Right, 'tw-text-right'],
        ])('should render a quote block with %s alignment', (textAlignment, className) => {
            renderQuoteBlock({ blockSettings: { textAlignment } });

            expect(screen.getByTestId(QUOTE_BLOCK_AUTHOR_TEST_ID).firstElementChild).toHaveClass(className);
        });
    });

    describe('quotationMarksAnchoring', () => {
        it('should not justify the quotation marks apart when hugging the text', () => {
            renderQuoteBlock({
                blockSettings: {
                    quotationMarksAnchoring: QuotationMarksAnchoring.HugText,
                },
            });

            expect(getQuoteBlock().firstElementChild).not.toHaveClass('tw-justify-between');
        });

        it('should justify the quotation marks apart when full width', () => {
            renderQuoteBlock({
                blockSettings: {
                    quotationMarksAnchoring: QuotationMarksAnchoring.FullWidth,
                },
            });

            expect(getQuoteBlock().firstElementChild).toHaveClass('tw-justify-between');
        });
    });
});
