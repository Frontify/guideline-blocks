/* (c) Copyright Frontify Ltd., all rights reserved. */

import { withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { GutterSpacing } from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, render, screen, waitFor } from '@testing-library/react';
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

const CONTENTEDITABLE_SELECTOR = '[contenteditable="true"]';
const PLACEHOLDER_SELECTOR = '[contenteditable="true"] [data-placeholder]';
const PARAGRAPH_SELECTOR = 'p';
const EDIT_SETTLE_MS = 50;

type LegacyText = {
    text: string;
};

type LegacyParagraph = {
    type: 'p';
    children: LegacyText[];
};

const paragraph = (text: string): LegacyParagraph => ({
    type: 'p',
    children: [{ text }],
});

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

    it('should save legacy Slate JSON when the editor blurs', async () => {
        const { appBridge } = renderEditing(legacyContent(INITIAL_TEXT));
        const editable = await editParagraph(EDITED_TEXT);

        expect(appBridge.updateBlockSettings.called).toBe(false);

        await blurEditor(editable);

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        expect(appBridge.updateBlockSettings.calledWith({ content: legacyContent(EDITED_TEXT) })).toBe(true);
    });
});
