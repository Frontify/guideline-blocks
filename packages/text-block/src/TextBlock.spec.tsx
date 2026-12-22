/* (c) Copyright Frontify Ltd., all rights reserved. */

import { withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { GutterSpacing } from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PLACEHOLDER } from './settings';
import { TextBlock } from './TextBlock';

const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const TEXT_BLOCK_WRAPPER_TEST_ID = 'text-block-wrapper';

const EDITOR_LABEL = 'Text';
const MIN_HEIGHT_CLASS = 'tw-min-h-9';
const COLUMN_BREAK_FROM_SMALL = 'rte-columnBreak__fromSmall';
const COLUMN_BREAK_FROM_MEDIUM = 'rte-columnBreak__fromMedium';
const COLUMN_COUNT_PROPERTY = '--rte-columns';
const COLUMN_GAP_PROPERTY = '--rte-column-gap';

const ONE_COLUMN = '1';
const TWO_COLUMNS = '2';
const THREE_COLUMNS = '3';
const MEDIUM_GUTTER = '30px';
const CUSTOM_GUTTER = '48px';

const INITIAL_TEXT = 'Rich Text Editor Value';
const EDITED_TEXT = 'Edited text';
const HTML_MARKUP = '<p>Html Text</p>';
const PLAIN_TEXT = 'string';
const FIRST_COLUMN_TEXT = 'First column text';
const SECOND_COLUMN_TEXT = 'Second column text';
const HEADING_TEXT = 'Section heading';
const HEADING_LEVEL = 1;
const LINK_TEXT = 'Guideline link';
const LINK_URL = 'https://example.com/guideline';
const LINK_DESTINATION_METHOD = 'getLinkDestinations';
const LINK_SEARCH_QUERY = 'Guide';
const LINK_DESTINATION_TITLE = 'Guideline page';
const ADD_LINK_NAME = 'Add link';
const LINK_TO_NAME = 'Link to';
const LINK_STYLE_NAME = 'Style';
const PRIMARY_BUTTON_NAME = 'Primary button';
const BUTTON_TEXT = 'Guideline button';
const BUTTON_URL = 'https://example.com/button';
const BUTTON_STYLE = 'primary';
const BUTTON_TARGET = '_blank';
const BUTTON_APPEARANCE_ATTRIBUTE = 'data-appearance';
const LIST_ITEM_TEXT = 'List item';
const HEADING_FONT_FAMILY_PROPERTY = '--rte-heading1-font-family';
const HEADING_FONT_FAMILY_VALUE = 'var(--f-theme-settings-heading1-font-family)';
const LINK_COLOR_PROPERTY = '--rte-link-color';
const LINK_COLOR_VALUE = 'var(--f-theme-settings-link-color)';

const CONTENTEDITABLE_SELECTOR = '[contenteditable="true"]';
const PLACEHOLDER_SELECTOR = '[contenteditable="true"] [data-placeholder]';
const PARAGRAPH_SELECTOR = 'p';
const COLUMN_BREAK_SELECTOR = '[data-column-break]';
const COLUMN_BREAK_NAME = 'Column break';
const EDIT_SETTLE_MS = 50;

type LegacyText = {
    text: string;
};

type LegacyLink = {
    type: 'a';
    url: string;
    children: LegacyText[];
};

type LegacyButton = Omit<LegacyLink, 'type'> & {
    type: 'button';
    buttonStyle: typeof BUTTON_STYLE;
    target: typeof BUTTON_TARGET;
};

type LegacyInline = LegacyText | LegacyLink | LegacyButton;

type LegacyParagraph = {
    type: 'p';
    breakAfterColumn?: 'active';
    children: LegacyInline[];
};

type LegacyHeading = {
    type: 'heading1';
    children: LegacyText[];
};

type LegacyListContent = {
    type: 'lic';
    children: LegacyText[];
};

type LegacyListItem = {
    type: 'li';
    children: LegacyListContent[];
};

type LegacyList = {
    type: 'ul';
    children: LegacyListItem[];
};

type LegacyBlock = LegacyParagraph | LegacyHeading | LegacyList;

type LinkSearchApi = {
    withArgs: (request: unknown) => { resolves: (destinations: unknown) => void };
    calledWith: (request: unknown) => boolean;
};

const paragraph = (text: string): LegacyParagraph => ({
    type: 'p',
    children: [{ text }],
});

const inlineParagraph = (inline: LegacyInline): LegacyParagraph => ({
    type: 'p',
    children: [{ text: '' }, inline, { text: '' }],
});

const heading = (text: string): LegacyHeading => ({
    type: 'heading1',
    children: [{ text }],
});

const link = (text: string): LegacyLink => ({
    type: 'a',
    url: LINK_URL,
    children: [{ text }],
});

const button = (text: string): LegacyButton => ({
    type: 'button',
    url: BUTTON_URL,
    buttonStyle: BUTTON_STYLE,
    target: BUTTON_TARGET,
    children: [{ text }],
});

const list = (text: string): LegacyList => ({
    type: 'ul',
    children: [{ type: 'li', children: [{ type: 'lic', children: [{ text }] }] }],
});

const richContent = (): LegacyBlock[] => [
    paragraph(INITIAL_TEXT),
    heading(HEADING_TEXT),
    inlineParagraph(link(LINK_TEXT)),
    inlineParagraph(button(BUTTON_TEXT)),
    list(LIST_ITEM_TEXT),
];

const legacyContent = (text: string): string => JSON.stringify([paragraph(text)]);

const renderTextBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [TextBlockWithStubs, appBridge] = withAppBridgeBlockStubs(TextBlock, appBridgeProps);
    const utils = render(<TextBlockWithStubs />);

    return { ...utils, appBridge };
};

const requireHtmlElement = (element: Element | null, message: string): HTMLElement => {
    if (!(element instanceof HTMLElement)) {
        throw new Error(message);
    }

    return element;
};

const requireSavedContent = (savedSettings: unknown): string => {
    if (
        typeof savedSettings !== 'object' ||
        savedSettings === null ||
        !('content' in savedSettings) ||
        typeof savedSettings.content !== 'string'
    ) {
        throw new Error('Expected saved settings with string content');
    }

    return savedSettings.content;
};

const settle = (): Promise<void> =>
    new Promise((resolve) => {
        setTimeout(resolve, EDIT_SETTLE_MS);
    });

const editParagraph = async (nextText: string): Promise<HTMLElement> => {
    const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
    const editable = await waitFor(() =>
        requireHtmlElement(editor.querySelector(CONTENTEDITABLE_SELECTOR), 'Expected an editable surface')
    );

    await act(async () => {
        editable.focus();
        const paragraphElement = requireHtmlElement(editable.querySelector(PARAGRAPH_SELECTOR), 'Expected a paragraph');
        paragraphElement.textContent = nextText;
        await settle();
    });

    return editable;
};

const blurEditor = async (editable: HTMLElement): Promise<void> => {
    await act(async () => {
        editable.blur();
        await settle();
    });
};

const selectEditorText = async (): Promise<void> => {
    const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
    const editable = await waitFor(() =>
        requireHtmlElement(editor.querySelector(CONTENTEDITABLE_SELECTOR), 'Expected an editable surface')
    );

    await act(async () => {
        editable.focus();
        const paragraphElement = requireHtmlElement(editable.querySelector(PARAGRAPH_SELECTOR), 'Expected a paragraph');
        const range = document.createRange();
        range.selectNodeContents(paragraphElement);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
        await settle();
    });
};

const renderEditing = (content: string) =>
    renderTextBlock({
        editorState: true,
        blockSettings: {
            content,
            columnNumber: ONE_COLUMN,
        },
    });

describe('Text Block', () => {
    beforeEach(() => {
        stubIntersectingObserver();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render a text block', async () => {
        renderTextBlock({ editorState: true });

        expect(await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
    });

    it('should not be able to input to a text block when in view mode', async () => {
        renderTextBlock({ blockSettings: { content: legacyContent(INITIAL_TEXT) } });

        expect(await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should name the editor in edit mode', async () => {
        renderTextBlock({ editorState: true });

        expect(await screen.findByRole('textbox', { name: EDITOR_LABEL })).toBeInTheDocument();
    });

    it('should show the placeholder when there is no content', async () => {
        renderTextBlock({ editorState: true });

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor.querySelector(PLACEHOLDER_SELECTOR)).toHaveAttribute('data-placeholder', PLACEHOLDER);
        });
    });

    it('should render html content when rich text editor content is passed', async () => {
        renderTextBlock({ blockSettings: { content: legacyContent(INITIAL_TEXT) } });

        await waitFor(() => {
            expect(screen.getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(/^Rich Text Editor Value$/);
        });
    });

    it('should render html content when html is passed', async () => {
        renderTextBlock({ blockSettings: { content: HTML_MARKUP } });

        await waitFor(() => {
            expect(screen.getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(/^Html Text$/);
        });
    });

    it('should render html content when a plain string is passed', async () => {
        renderTextBlock({ blockSettings: { content: PLAIN_TEXT } });

        await waitFor(() => {
            expect(screen.getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(/^string$/);
        });
    });

    it('should have a minimum height when editing mode is on', () => {
        renderTextBlock({ editorState: true });

        expect(screen.getByTestId(TEXT_BLOCK_WRAPPER_TEST_ID)).toHaveClass(MIN_HEIGHT_CLASS);
    });

    it('should not have a minimum height when editing mode is off', () => {
        renderTextBlock({ editorState: false });

        expect(screen.getByTestId(TEXT_BLOCK_WRAPPER_TEST_ID)).not.toHaveClass(MIN_HEIGHT_CLASS);
    });

    it('should lay out two columns with a medium gutter in view mode', async () => {
        renderTextBlock({
            editorState: false,
            blockSettings: {
                content: legacyContent(INITIAL_TEXT),
                columnNumber: TWO_COLUMNS,
                columnGutterSimple: GutterSpacing.M,
                isColumnGutterCustom: false,
            },
        });

        const content = await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID);
        const layout = requireHtmlElement(content.firstElementChild, 'Expected a column layout');

        expect(layout).toHaveClass(COLUMN_BREAK_FROM_SMALL);
        expect(layout.style.getPropertyValue(COLUMN_COUNT_PROPERTY)).toBe(TWO_COLUMNS);
        expect(layout.style.getPropertyValue(COLUMN_GAP_PROPERTY)).toBe(MEDIUM_GUTTER);
    });

    it('should lay out three columns with a custom gutter in edit mode', async () => {
        renderTextBlock({
            editorState: true,
            blockSettings: {
                columnNumber: THREE_COLUMNS,
                isColumnGutterCustom: true,
                columnGutterCustom: CUSTOM_GUTTER,
            },
        });

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        expect(editor.style.getPropertyValue(COLUMN_COUNT_PROPERTY)).toBe(THREE_COLUMNS);
        expect(editor.style.getPropertyValue(COLUMN_GAP_PROPERTY)).toBe(CUSTOM_GUTTER);

        const editable = requireHtmlElement(
            editor.querySelector(CONTENTEDITABLE_SELECTOR),
            'Expected an editable surface'
        );
        expect(editable).toHaveClass(COLUMN_BREAK_FROM_MEDIUM);
    });

    it('should lay out one column in edit mode when no column number is stored', async () => {
        renderTextBlock({
            editorState: true,
            blockSettings: { content: legacyContent(INITIAL_TEXT) },
        });

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        expect(editor.style.getPropertyValue(COLUMN_COUNT_PROPERTY)).toBe(ONE_COLUMN);
    });

    it('should save legacy Slate JSON when the editor blurs', async () => {
        const { appBridge } = renderEditing(legacyContent(INITIAL_TEXT));
        const editable = await editParagraph(EDITED_TEXT);

        expect(appBridge.updateBlockSettings.called).toBe(false);

        await blurEditor(editable);

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        expect(appBridge.updateBlockSettings.calledWith({ content: legacyContent(EDITED_TEXT) })).toBe(true);
    });

    it('should insert a column break with Ctrl-Shift-Enter at two columns and save it as legacy Slate JSON', async () => {
        const { appBridge } = renderTextBlock({
            editorState: true,
            blockSettings: {
                content: JSON.stringify([paragraph(FIRST_COLUMN_TEXT), paragraph(SECOND_COLUMN_TEXT)]),
                columnNumber: TWO_COLUMNS,
            },
        });
        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        const editable = await waitFor(() =>
            requireHtmlElement(editor.querySelector(CONTENTEDITABLE_SELECTOR), 'Expected an editable surface')
        );

        await act(async () => {
            editable.focus();
            const firstParagraph = requireHtmlElement(
                editable.querySelector(PARAGRAPH_SELECTOR),
                'Expected a paragraph'
            );
            const caret = document.createRange();
            caret.selectNodeContents(firstParagraph);
            caret.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(caret);
            document.dispatchEvent(new Event('selectionchange'));
            await settle();
        });

        await act(async () => {
            fireEvent.keyDown(editable, { key: 'Enter', ctrlKey: true, shiftKey: true });
            await settle();
        });

        expect(editable.querySelectorAll(COLUMN_BREAK_SELECTOR)).toHaveLength(1);
        expect(within(editable).getByRole('separator', { name: COLUMN_BREAK_NAME })).toBeInTheDocument();

        await blurEditor(editable);

        const expectedContent: LegacyParagraph[] = [
            { type: 'p', breakAfterColumn: 'active', children: [{ text: FIRST_COLUMN_TEXT }] },
            paragraph(SECOND_COLUMN_TEXT),
        ];

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        const savedContent = requireSavedContent(appBridge.updateBlockSettings.firstCall.args[0]);
        expect(JSON.parse(savedContent)).toEqual(expectedContent);

        renderTextBlock({ blockSettings: { content: savedContent, columnNumber: TWO_COLUMNS } });

        const content = await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID);
        await waitFor(() => {
            expect(content.querySelectorAll(COLUMN_BREAK_SELECTOR)).toHaveLength(1);
        });
        expect(within(content).getByRole('separator', { name: COLUMN_BREAK_NAME })).toBeInTheDocument();
    });

    it('should render a heading, a link, a button and a list from stored content', async () => {
        renderTextBlock({ blockSettings: { content: JSON.stringify(richContent()) } });

        expect(await screen.findByRole('heading', { level: HEADING_LEVEL, name: HEADING_TEXT })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: LINK_TEXT })).toHaveAttribute('href', LINK_URL);
        expect(screen.getByRole('link', { name: BUTTON_TEXT })).toHaveAttribute('href', BUTTON_URL);
        expect(screen.getByRole('link', { name: BUTTON_TEXT })).toHaveAttribute(
            BUTTON_APPEARANCE_ATTRIBUTE,
            BUTTON_STYLE
        );
        expect(screen.getByRole('listitem')).toHaveTextContent(LIST_ITEM_TEXT);
    });

    it('should style headings and links with the guideline theme', async () => {
        renderTextBlock({ blockSettings: { content: JSON.stringify(richContent()) } });

        const content = await screen.findByTestId(RTE_CONTENT_HTML_TEST_ID);
        const root = requireHtmlElement(content.firstElementChild, 'Expected a rendered root');

        expect(root.style.getPropertyValue(HEADING_FONT_FAMILY_PROPERTY)).toBe(HEADING_FONT_FAMILY_VALUE);
        expect(root.style.getPropertyValue(LINK_COLOR_PROPERTY)).toBe(LINK_COLOR_VALUE);
    });

    it('should keep a heading, a link, a button and a list when saving an edit', async () => {
        const { appBridge } = renderEditing(JSON.stringify(richContent()));
        const editable = await editParagraph(EDITED_TEXT);

        await blurEditor(editable);

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        const savedContent = requireSavedContent(appBridge.updateBlockSettings.firstCall.args[0]);

        expect(JSON.parse(savedContent)).toEqual([
            paragraph(EDITED_TEXT),
            heading(HEADING_TEXT),
            inlineParagraph(link(LINK_TEXT)),
            inlineParagraph(button(BUTTON_TEXT)),
            list(LIST_ITEM_TEXT),
        ]);
    });

    it('should search guideline link destinations through the app bridge when a link is added', async () => {
        const { appBridge } = renderEditing(legacyContent(INITIAL_TEXT));
        // app-bridge's API registry does not declare getLinkDestinations, which the link picker calls untyped.
        const linkSearchApi = appBridge.api as unknown as LinkSearchApi;
        const linkSearchRequest = { name: LINK_DESTINATION_METHOD, payload: { query: LINK_SEARCH_QUERY } };
        linkSearchApi
            .withArgs(linkSearchRequest)
            .resolves([{ id: 'guideline-page', title: LINK_DESTINATION_TITLE, permanentLink: LINK_URL }]);

        await selectEditorText();
        fireEvent.click(await screen.findByRole('button', { name: ADD_LINK_NAME }));
        fireEvent.change(await screen.findByRole('textbox', { name: LINK_TO_NAME }), {
            target: { value: LINK_SEARCH_QUERY },
        });

        expect(await screen.findByRole('button', { name: LINK_DESTINATION_TITLE })).toBeInTheDocument();
        expect(linkSearchApi.calledWith(linkSearchRequest)).toBe(true);
    });

    it('should offer a button style when a link is added', async () => {
        renderEditing(legacyContent(INITIAL_TEXT));

        await selectEditorText();
        fireEvent.click(await screen.findByRole('button', { name: ADD_LINK_NAME }));
        fireEvent.click(await screen.findByRole('combobox', { name: LINK_STYLE_NAME }));

        expect(await screen.findByRole('option', { name: PRIMARY_BUTTON_NAME })).toBeInTheDocument();
    });
});
