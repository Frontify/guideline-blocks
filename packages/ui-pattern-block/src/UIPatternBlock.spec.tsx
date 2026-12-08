/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { Radius, TextStyles } from '@frontify/guideline-blocks-settings';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type CSSProperties, forwardRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_BLOCK_SETTINGS, getToolbarButtons } from './helpers';
import { ATTACHMENTS_ASSET_ID } from './settings';
import { Height, Padding, Preprocessor, SandpackTemplate, TextAlignment } from './types';
import { UIPatternBlock } from './UIPatternBlock';

import type * as SandpackReact from '@codesandbox/sandpack-react';

const UI_PATTERN_BLOCK_TEST_ID = 'ui-pattern-block';
const UI_PATTERN_BLOCK_WRAPPER_TEST_ID = 'ui-pattern-block-wrapper';
const TOOLBAR_TEST_ID = 'ui-pattern-files-toolbar';
const TOOLBAR_TAB_TEST_ID = 'toolbar-tab-btn';
const TOOLBAR_ICON_BUTTON_TEST_ID = 'toolbar-icon-btn';
const CODE_PANEL_TEST_ID = 'ui-pattern-code-panel';
const EMPTY_FILE_TEST_ID = 'ui-pattern-empty-file';
const DEPENDENCY_ACCORDION_TEST_ID = 'dependency-accordion';
const DEPENDENCY_ACCORDION_CHILDREN_TEST_ID = 'dependency-accordion-children';
const DEPENDENCY_ERROR_TEST_ID = 'dependency-invalid-json';
const RESPONSIVE_PREVIEW_TEST_ID = 'ui-pattern-responsive-preview';
const RESPONSIVE_PREVIEW_CLOSE_BUTTON_TEST_ID = 'ui-pattern-responsive-preview-close-btn';
const RESPONSIVE_PREVIEW_DEVICE_BUTTON_TEST_ID = 'ui-pattern-responsive-preview-device-button';
const RESPONSIVE_PREVIEW_DEVICE_TEST_ID = 'ui-pattern-responsive-preview-device';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const RICH_TEXT_EDITOR_HTML_TEST_ID = 'rte-content-html';
const ATTACHMENTS_TEST_ID = 'attachments-flyout-button';
const LEGACY_LINK_URL = 'https://example.com';
const LEGACY_LINK_LABEL = 'button';
const LEGACY_TITLE_LEAD = 'Primary ';
const LEGACY_CAPTION = 'Use one action.';
const TYPED_EDIT = ' edited';
const IMAGE_TITLE_OPTION = 'Image title';
const IMAGE_CAPTION_OPTION = 'Image caption';
const TYPED_LINK_URL = 'https://frontify.com';
const TITLE_EDITOR_INDEX = 0;
const DESCRIPTION_EDITOR_INDEX = 1;

// The real preview fetches the CodeSandbox bundler over the network
vi.mock('@codesandbox/sandpack-react', async () => {
    const actual = await vi.importActual<typeof SandpackReact>('@codesandbox/sandpack-react');
    return {
        ...actual,
        SandpackPreview: forwardRef<HTMLDivElement, { style?: CSSProperties }>(({ style }, ref) => (
            <div ref={ref} className="sp-preview" style={style} />
        )),
    };
});

// The app bridge stubs share one global emitter, so a debounced save left over from one test would land in the next
vi.mock('./hooks', () => ({
    useDebounce: () => ({ debounce: (callback: () => void) => callback() }),
}));

// RichTextEditor only mounts the editable editor once its container is reported in the viewport;
// happy-dom's IntersectionObserver never fires, so report every observed element as intersecting.
class IntersectingObserver {
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
    }

    observe(target: Element) {
        this.callback(
            [{ isIntersecting: true, target } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver
        );
    }

    unobserve() {}

    disconnect() {}
}

const stubIntersectingObserver = () => {
    vi.stubGlobal('IntersectionObserver', IntersectingObserver);
};

const templates = [
    SandpackTemplate.Vanilla,
    SandpackTemplate.Angular,
    SandpackTemplate.React,
    SandpackTemplate.Svelte,
    SandpackTemplate.Vue,
    SandpackTemplate.Static,
];

const renderUIPatternBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [UIPatternBlockWithStubs, appBridge] = withAppBridgeBlockStubs(UIPatternBlock, appBridgeProps);
    const utils = render(<UIPatternBlockWithStubs />);
    return { ...utils, appBridge };
};

const getCodePanel = () => screen.getByTestId(CODE_PANEL_TEST_ID);

const getCodeToggleButton = () => screen.getByRole('button', { name: 'Code' });

const expectTabToControlPanel = (tab: HTMLElement) => {
    const panel = getCodePanel();
    expect(tab).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
};

const expectDefaultSettings = () => {
    expect(screen.getByTestId(UI_PATTERN_BLOCK_TEST_ID)).toBeInTheDocument();
    expect(screen.getAllByTestId(TOOLBAR_ICON_BUTTON_TEST_ID)).toHaveLength(5);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAccessibleName('HTML');
    expect(tabs[1]).toHaveAccessibleName('CSS');
    expect(tabs[2]).toHaveAccessibleName('JavaScript');
    expect(getCodePanel()).toHaveTextContent('Hello world!');
};

type AppBridgeStub = ReturnType<typeof renderUIPatternBlock>['appBridge'];

type LegacyNode = {
    type?: string;
    url?: string;
    text?: string;
    children?: unknown[];
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null;
};

const titleWithLink = JSON.stringify([
    {
        type: TextStyles.imageTitle,
        children: [
            { text: LEGACY_TITLE_LEAD },
            { type: 'a', url: LEGACY_LINK_URL, children: [{ text: LEGACY_LINK_LABEL }] },
            { text: '' },
        ],
    },
]);

const captionValue = JSON.stringify([{ type: TextStyles.imageCaption, children: [{ text: LEGACY_CAPTION }] }]);

const captionBlockSettings = () => ({
    ...DEFAULT_BLOCK_SETTINGS,
    title: titleWithLink,
    description: captionValue,
});

const readLegacyNode = (value: unknown): LegacyNode | undefined => {
    if (!isRecord(value)) {
        return undefined;
    }

    const node: LegacyNode = {};
    const { type, url, text, children } = value;

    if (typeof type === 'string') {
        node.type = type;
    }

    if (typeof url === 'string') {
        node.url = url;
    }

    if (typeof text === 'string') {
        node.text = text;
    }

    if (Array.isArray(children)) {
        node.children = children;
    }

    return node;
};

const flattenText = (value: unknown): string => {
    const node = readLegacyNode(value);

    if (!node) {
        return '';
    }

    let childText = '';

    if (node.children) {
        childText = node.children.map((child) => flattenText(child)).join('');
    }

    if (node.text === undefined) {
        return childText;
    }

    return `${node.text}${childText}`;
};

const findLink = (value: unknown, url: string): LegacyNode | undefined => {
    const node = readLegacyNode(value);

    if (!node) {
        return undefined;
    }

    if (node.type === 'a' && node.url === url) {
        return node;
    }

    if (!node.children) {
        return undefined;
    }

    for (const child of node.children) {
        const link = findLink(child, url);

        if (link) {
            return link;
        }
    }

    return undefined;
};

const readTopBlock = (value: unknown): LegacyNode => {
    if (!Array.isArray(value) || value.length !== 1) {
        throw new TypeError('Expected one legacy block');
    }

    const block = readLegacyNode(value[0]);

    if (!block || !block.type) {
        throw new TypeError('Expected a legacy block');
    }

    return block;
};

const expectSavedLink = (block: LegacyNode) => {
    const link = findLink(block, LEGACY_LINK_URL);

    if (!link) {
        throw new Error('Expected a link');
    }

    expect(link.url).toBe(LEGACY_LINK_URL);
};

const readSavedLegacyValue = (settings: unknown, field: 'title' | 'description'): unknown => {
    if (!isRecord(settings)) {
        throw new TypeError(`Expected saved ${field}`);
    }

    const value = settings[field];

    if (typeof value !== 'string') {
        throw new TypeError(`Expected saved ${field}`);
    }

    return JSON.parse(value) as unknown;
};

const savedField = (appBridge: AppBridgeStub, field: 'title' | 'description'): unknown => {
    const settings: unknown = appBridge.updateBlockSettings.lastCall.args[0];

    return readSavedLegacyValue(settings, field);
};

const getContentEditable = async (editor: HTMLElement) => {
    return waitFor(() => {
        const element = editor.querySelector('[contenteditable=true]');

        if (!(element instanceof HTMLElement)) {
            throw new Error('Expected contenteditable element');
        }

        return element;
    });
};

const getTextStyleElement = (editable: HTMLElement, style: TextStyles) => {
    const element = editable.querySelector(`[data-text-style="${style}"]`);

    if (!(element instanceof HTMLElement)) {
        throw new Error(`Expected ${style} element`);
    }

    return element;
};

const getCaptionEditors = async () => {
    const editors = await screen.findAllByTestId(RICH_TEXT_EDITOR_TEST_ID);
    const titleEditor = editors[TITLE_EDITOR_INDEX];
    const descriptionEditor = editors[DESCRIPTION_EDITOR_INDEX];

    if (!titleEditor || !descriptionEditor) {
        throw new Error('Expected title and description editors');
    }

    return { titleEditor, descriptionEditor };
};

const expectImageStyleCommands = async () => {
    expect(await screen.findByRole('option', { name: IMAGE_TITLE_OPTION })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: IMAGE_CAPTION_OPTION })).toBeInTheDocument();
};

const blurEditor = async (editor: HTMLElement) => {
    const contentEditable = await getContentEditable(editor);

    contentEditable.blur();
};

// The code editor writes its initial file while mounting. Caption saves are what these tests watch.
const ignoreInitialCodeSave = async (appBridge: AppBridgeStub) => {
    await waitFor(() => {
        const savedCode = appBridge.updateBlockSettings.getCalls().some((call) => {
            const settings: unknown = call.args[0];

            return isRecord(settings) && 'files' in settings;
        });

        expect(savedCode).toBe(true);
    });

    appBridge.updateBlockSettings.resetHistory();
};

describe('UI Pattern Block', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render an empty ui pattern block with default settings in edit mode', async () => {
        stubIntersectingObserver();
        renderUIPatternBlock({ editorState: true, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        expectDefaultSettings();
        await waitFor(() => expect(screen.getAllByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveLength(2));
        expect(screen.getAllByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID)).toHaveLength(2);
    });

    it('should render an empty ui pattern block with default settings in view mode', () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        expectDefaultSettings();
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
        expect(screen.queryByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the title and description', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                title: '[{"type":"p","children":[{"text":"Test1"}]}]',
                description: '[{"type":"p","children":[{"text":"Test2"}]}]',
            },
        });
        await waitFor(() => {
            const [title, description] = screen.getAllByTestId(RICH_TEXT_EDITOR_HTML_TEST_ID);
            expect(title).toHaveTextContent('Test1');
            expect(description).toHaveTextContent('Test2');
        });
    });

    it('should render an image title link and an image caption in view mode', async () => {
        renderUIPatternBlock({ editorState: false, blockSettings: captionBlockSettings() });

        const [titleHtml, descriptionHtml] = await screen.findAllByTestId(RICH_TEXT_EDITOR_HTML_TEST_ID);

        expect(titleHtml.querySelector('[data-text-style="imageTitle"]')).toBeInTheDocument();
        expect(within(titleHtml).getByRole('link', { name: LEGACY_LINK_LABEL })).toHaveAttribute(
            'href',
            LEGACY_LINK_URL
        );
        expect(descriptionHtml.querySelector('[data-text-style="imageCaption"]')).toHaveTextContent(LEGACY_CAPTION);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should keep an image title link and an image caption editable in edit mode', async () => {
        stubIntersectingObserver();
        renderUIPatternBlock({ editorState: true, blockSettings: captionBlockSettings() });

        const { titleEditor, descriptionEditor } = await getCaptionEditors();

        expect(screen.queryByTestId(RICH_TEXT_EDITOR_HTML_TEST_ID)).not.toBeInTheDocument();

        const titleText = getTextStyleElement(await getContentEditable(titleEditor), TextStyles.imageTitle);
        const titleLink = within(titleEditor).getByRole('link', { name: LEGACY_LINK_LABEL });

        expect(titleLink).toHaveAttribute('href', LEGACY_LINK_URL);
        expect(titleText.contains(titleLink)).toBe(true);

        await userEvent.type(titleText, TYPED_EDIT);

        expect(titleEditor).toHaveTextContent(`${LEGACY_TITLE_LEAD}${LEGACY_LINK_LABEL}`);
        expect(titleEditor).toHaveTextContent(TYPED_EDIT.trim());
        expect(within(titleEditor).getByRole('link', { name: LEGACY_LINK_LABEL })).toHaveAttribute(
            'href',
            LEGACY_LINK_URL
        );

        const caption = getTextStyleElement(await getContentEditable(descriptionEditor), TextStyles.imageCaption);

        await userEvent.type(caption, TYPED_EDIT);

        expect(caption).toHaveTextContent(`${LEGACY_CAPTION}${TYPED_EDIT}`);
    });

    it('should offer image title and image caption commands in both editors', async () => {
        stubIntersectingObserver();
        renderUIPatternBlock({ editorState: true, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });

        const { titleEditor, descriptionEditor } = await getCaptionEditors();

        await userEvent.type(await getContentEditable(titleEditor), '/');
        await expectImageStyleCommands();
        await userEvent.click(screen.getByRole('option', { name: IMAGE_CAPTION_OPTION }));

        const titleCaption = getTextStyleElement(await getContentEditable(titleEditor), TextStyles.imageCaption);

        await userEvent.type(titleCaption, 'Caption');
        expect(titleCaption).toHaveTextContent('Caption');

        await userEvent.type(await getContentEditable(descriptionEditor), '/');
        await expectImageStyleCommands();
        await userEvent.click(screen.getByRole('option', { name: IMAGE_TITLE_OPTION }));

        const descriptionTitle = getTextStyleElement(
            await getContentEditable(descriptionEditor),
            TextStyles.imageTitle
        );

        await userEvent.type(descriptionTitle, 'Title');
        expect(descriptionTitle).toHaveTextContent('Title');
    });

    it('should turn a typed URL into a saved link in the title editor', async () => {
        stubIntersectingObserver();
        const { appBridge } = renderUIPatternBlock({
            editorState: true,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS },
        });
        const { titleEditor } = await getCaptionEditors();

        await ignoreInitialCodeSave(appBridge);

        const titleText = getTextStyleElement(await getContentEditable(titleEditor), TextStyles.imageTitle);

        await userEvent.type(titleText, `${TYPED_LINK_URL} `);

        expect(appBridge.updateBlockSettings.called).toBe(false);

        const link = within(titleEditor).getByRole('link', { name: TYPED_LINK_URL });

        expect(link).toHaveAttribute('href', TYPED_LINK_URL);
        expect(titleText.contains(link)).toBe(true);

        await blurEditor(titleEditor);

        await waitFor(() => {
            expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        });

        const titleBlock = readTopBlock(savedField(appBridge, 'title'));
        const savedLink = findLink(titleBlock, TYPED_LINK_URL);

        if (!savedLink) {
            throw new Error('Expected a saved link');
        }

        expect(titleBlock.type).toBe(TextStyles.imageTitle);
        expect(savedLink.type).toBe('a');
        expect(savedLink.url).toBe(TYPED_LINK_URL);
    });

    it('should not save while typing and should save legacy Slate JSON on blur', async () => {
        stubIntersectingObserver();
        const { appBridge } = renderUIPatternBlock({ editorState: true, blockSettings: captionBlockSettings() });
        const { titleEditor, descriptionEditor } = await getCaptionEditors();

        await ignoreInitialCodeSave(appBridge);

        const titleText = getTextStyleElement(await getContentEditable(titleEditor), TextStyles.imageTitle);

        await userEvent.type(titleText, TYPED_EDIT);

        expect(appBridge.updateBlockSettings.called).toBe(false);

        await blurEditor(titleEditor);

        await waitFor(() => {
            expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
        });

        const titleBlock = readTopBlock(savedField(appBridge, 'title'));

        expect(titleBlock.type).toBe(TextStyles.imageTitle);
        expectSavedLink(titleBlock);
        expect(flattenText(titleBlock)).toContain(LEGACY_LINK_LABEL);
        expect(flattenText(titleBlock)).toContain(TYPED_EDIT.trim());

        const caption = getTextStyleElement(await getContentEditable(descriptionEditor), TextStyles.imageCaption);

        await userEvent.type(caption, TYPED_EDIT);

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);

        await blurEditor(descriptionEditor);

        await waitFor(() => {
            expect(appBridge.updateBlockSettings.callCount).toBe(2);
        });

        const descriptionBlock = readTopBlock(savedField(appBridge, 'description'));

        expect(descriptionBlock.type).toBe(TextStyles.imageCaption);
        expect(flattenText(descriptionBlock)).toBe(`${LEGACY_CAPTION}${TYPED_EDIT}`);
    });

    it('should save legacy Slate JSON on unmount when the title is dirty', async () => {
        stubIntersectingObserver();
        const { appBridge, unmount } = renderUIPatternBlock({
            editorState: true,
            blockSettings: captionBlockSettings(),
        });
        const { titleEditor } = await getCaptionEditors();

        await ignoreInitialCodeSave(appBridge);

        const titleText = getTextStyleElement(await getContentEditable(titleEditor), TextStyles.imageTitle);

        await userEvent.type(titleText, TYPED_EDIT);

        expect(appBridge.updateBlockSettings.called).toBe(false);

        unmount();

        expect(appBridge.updateBlockSettings.calledOnce).toBe(true);

        const titleBlock = readTopBlock(savedField(appBridge, 'title'));

        expect(titleBlock.type).toBe(TextStyles.imageTitle);
        expectSavedLink(titleBlock);
        expect(flattenText(titleBlock)).toContain(LEGACY_LINK_LABEL);
        expect(flattenText(titleBlock)).toContain(TYPED_EDIT.trim());
    });

    it('should render the saved code in the code editor', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                files: { [SandpackTemplate.Vanilla]: { '/index.html': '<div>Testing</div>' } },
            },
        });
        expect(getCodePanel()).toHaveTextContent('Testing');
    });

    it('should render the correct code in the code editor on tab switch', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                files: {
                    [SandpackTemplate.Vanilla]: {
                        '/index.html': '<div>Testing</div>',
                        '/app.js': 'console.log("Hello")',
                    },
                },
            },
        });
        expect(getCodePanel()).toHaveTextContent('Testing');
        await userEvent.click(screen.getByRole('tab', { name: 'JavaScript' }));
        expect(getCodePanel()).toHaveTextContent('console.log("Hello")');
    });

    it('should render the correct code in the code editor on tab switch with the arrow keys', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                files: {
                    [SandpackTemplate.Vanilla]: {
                        '/index.html': '<div>Testing</div>',
                        '/app.js': 'console.log("Hello")',
                    },
                },
            },
        });
        expect(getCodePanel()).toHaveTextContent('Testing');
        screen.getByRole('tab', { name: 'HTML' }).focus();
        await userEvent.keyboard('{ArrowRight}{ArrowRight}');
        const javaScriptTab = screen.getByRole('tab', { name: 'JavaScript' });
        expect(javaScriptTab).toHaveFocus();
        expect(javaScriptTab).toHaveAttribute('aria-selected', 'true');
        expect(getCodePanel()).toHaveTextContent('console.log("Hello")');
    });

    it('should expose the file switcher as tabs with the selected tab marked', async () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        expect(screen.getByRole('tablist', { name: 'Code files' })).toBeInTheDocument();
        const [htmlTab, cssTab, javaScriptTab] = screen.getAllByRole('tab');
        expect(htmlTab).toHaveAttribute('aria-selected', 'true');
        expect(cssTab).toHaveAttribute('aria-selected', 'false');
        expect(javaScriptTab).toHaveAttribute('aria-selected', 'false');
        expect(screen.getAllByRole('tabpanel')).toEqual([getCodePanel()]);
        expectTabToControlPanel(htmlTab);

        await userEvent.click(cssTab);
        expect(htmlTab).toHaveAttribute('aria-selected', 'false');
        expect(cssTab).toHaveAttribute('aria-selected', 'true');
        expectTabToControlPanel(cssTab);
    });

    it('should move between tabs with the arrow, Home and End keys', async () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        const [htmlTab, , javaScriptTab] = screen.getAllByRole('tab');
        htmlTab.focus();

        await userEvent.keyboard('{ArrowLeft}');
        expect(javaScriptTab).toHaveFocus();
        expect(javaScriptTab).toHaveAttribute('aria-selected', 'true');

        await userEvent.keyboard('{ArrowRight}');
        expect(htmlTab).toHaveFocus();
        expect(htmlTab).toHaveAttribute('aria-selected', 'true');

        await userEvent.keyboard('{End}');
        expect(javaScriptTab).toHaveFocus();
        expect(javaScriptTab).toHaveAttribute('aria-selected', 'true');

        await userEvent.keyboard('{Home}');
        expect(htmlTab).toHaveFocus();
        expect(htmlTab).toHaveAttribute('aria-selected', 'true');
    });

    it('should move through every tab with Tab and Shift+Tab', async () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        const [htmlTab, cssTab, javaScriptTab] = screen.getAllByRole('tab');
        htmlTab.focus();

        await userEvent.tab();
        expect(cssTab).toHaveFocus();
        await userEvent.tab();
        expect(javaScriptTab).toHaveFocus();
        await userEvent.tab({ shift: true });
        expect(cssTab).toHaveFocus();
        expect(htmlTab).toHaveAttribute('aria-selected', 'true');

        await userEvent.keyboard('{Enter}');
        expect(cssTab).toHaveAttribute('aria-selected', 'true');
    });

    it('should say the file is empty when a read-only file has no code', async () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        expect(screen.queryByTestId(EMPTY_FILE_TEST_ID)).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        expect(screen.getByTestId(EMPTY_FILE_TEST_ID)).toHaveTextContent('This file is empty.');
        expect(getCodePanel()).toHaveAttribute('tabindex', '0');
    });

    it('should not show the empty file message when the code is editable', async () => {
        renderUIPatternBlock({ editorState: true, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        await userEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        expect(getCodePanel()).toBeVisible();
        expect(screen.queryByTestId(EMPTY_FILE_TEST_ID)).not.toBeInTheDocument();
    });

    it('should not render the code editor if it is disabled in the settings', () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS, showCode: false } });
        expect(screen.queryByTestId(CODE_PANEL_TEST_ID)).not.toBeInTheDocument();
        expect(screen.queryByTestId(TOOLBAR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should collapse the code editor if it is set in the settings', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, shouldCollapseCodeByDefault: true },
        });
        expect(getCodePanel()).not.toBeVisible();
        expect(screen.getByTestId(TOOLBAR_TEST_ID)).toBeInTheDocument();
        await userEvent.click(screen.getAllByTestId(TOOLBAR_TAB_TEST_ID)[0]);
        expect(getCodePanel()).toBeVisible();
    });

    // TODO(vitest-migration): CodeMirror doesn't initialise in happy-dom, so the code-typing tests (discard changes
    // button in view/edit mode) were dropped.

    it('should allow code edit in view mode if set in the settings', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, isCodeEditable: true },
        });
        expect(getCodePanel().querySelector('.cm-content')).toHaveAttribute('contenteditable', 'true');
        expect(getCodePanel()).not.toHaveAttribute('tabindex');
    });

    it('should keep a file editable after switching tabs even if the editor never scrolls into view', async () => {
        // happy-dom never reports an intersection, just like a file too long to ever get 20% of itself on screen
        renderUIPatternBlock({ editorState: true, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        await userEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        await userEvent.click(screen.getByRole('tab', { name: 'HTML' }));
        expect(getCodePanel().querySelector('.cm-content')).toHaveAttribute('contenteditable', 'true');
    });

    it('should not allow code edit in view mode if not set in the settings', () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        expect(getCodePanel()).toHaveTextContent('Hello world!');
        expect(within(getCodePanel()).queryByRole('textbox')).not.toBeInTheDocument();
        expect(getCodePanel()).toHaveAttribute('tabindex', '0');
    });

    it('should show the code editor instead of the empty file message in view mode if code edit is allowed', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, isCodeEditable: true },
        });
        await userEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        expect(getCodePanel()).toBeVisible();
        expect(screen.queryByTestId(EMPTY_FILE_TEST_ID)).not.toBeInTheDocument();
    });

    it('should toggle the code editor with the keyboard', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, shouldCollapseCodeByDefault: true },
        });
        expect(getCodePanel()).not.toBeVisible();
        const toggleButton = getCodeToggleButton();
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
        expect(toggleButton).toHaveAttribute('aria-controls', getCodePanel().id);

        toggleButton.focus();
        await userEvent.keyboard('{Enter}');
        expect(getCodePanel()).toBeVisible();
        expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

        await userEvent.keyboard('{Enter}');
        expect(getCodePanel()).not.toBeVisible();
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('should expand the collapsed code editor when a tab is selected', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, shouldCollapseCodeByDefault: true },
        });
        expect(getCodePanel()).not.toBeVisible();
        screen.getByRole('tab', { name: 'HTML' }).focus();
        await userEvent.keyboard('{Enter}');
        expect(getCodePanel()).toBeVisible();
        expect(getCodeToggleButton()).toHaveAttribute('aria-expanded', 'true');
    });

    it('should render the dependencies if they are enabled in the settings', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, showNpmDependencies: false, showExternalDependencies: true },
        });
        expect(screen.getAllByTestId(DEPENDENCY_ACCORDION_TEST_ID)).toHaveLength(1);
    });

    it('should not collapse the dependencies if it is set in the settings', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, shouldCollapseDependenciesByDefault: false },
        });
        expect(screen.getAllByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID)).toHaveLength(2);
    });

    it('should render the saved dependencies', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                shouldCollapseDependenciesByDefault: false,
                dependencies: {
                    [SandpackTemplate.Vanilla]: {
                        npm: JSON.stringify({ foo: 'latest', bar: 'latest' }),
                        external: JSON.stringify(['/foo.js', '/bar.js']),
                    },
                },
            },
        });
        const [npmDependencies, externalDependencies] = screen.getAllByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID);
        expect(within(npmDependencies).getByRole('textbox')).toHaveValue('{"foo":"latest","bar":"latest"}');
        expect(within(externalDependencies).getByRole('textbox')).toHaveValue('["/foo.js","/bar.js"]');
    });

    it('should render the error message if the JSON is invalid', async () => {
        renderUIPatternBlock({ editorState: true, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        const [npmDependencies] = screen.getAllByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID);
        await userEvent.type(within(npmDependencies).getByRole('textbox'), 'Invalid JSON');
        await userEvent.tab();
        expect(screen.getByTestId(DEPENDENCY_ERROR_TEST_ID)).toBeInTheDocument();
    });

    it('should save formatted dependencies once and keep the preview when the field is left again unchanged', async () => {
        const { appBridge, container } = renderUIPatternBlock({
            editorState: true,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS },
        });
        const getDependencySaves = () =>
            appBridge.updateBlockSettings.getCalls().filter((call) => 'dependencies' in (call.args[0] as object));
        const [npmDependencies] = screen.getAllByTestId(DEPENDENCY_ACCORDION_CHILDREN_TEST_ID);
        const textbox = within(npmDependencies).getByRole('textbox');

        await userEvent.type(textbox, '{{"foo":"latest"}');
        await userEvent.tab();
        const formattedDependencies = JSON.stringify({ foo: 'latest' }, null, 2);
        await waitFor(() => expect(textbox).toHaveValue(formattedDependencies));
        expect(getDependencySaves()).toHaveLength(1);
        expect(getDependencySaves()[0].args[0]).toMatchObject({
            dependencies: { [SandpackTemplate.Vanilla]: { npm: formattedDependencies } },
        });
        const preview = container.querySelector('.sp-preview');

        await userEvent.click(textbox);
        await userEvent.tab();
        expect(getDependencySaves()).toHaveLength(1);
        expect(container.querySelector('.sp-preview')).toBe(preview);
    });

    it('should apply a new height without restarting the preview', async () => {
        const { appBridge, container } = renderUIPatternBlock({
            editorState: true,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, isCustomHeight: false, heightChoice: Height.Large },
        });
        const preview = container.querySelector('.sp-preview');
        expect(preview).toHaveStyle({ height: '300px' });

        await act(() => appBridge.updateBlockSettings({ heightChoice: Height.Small }));

        await waitFor(() => expect(container.querySelector('.sp-preview')).toHaveStyle({ height: '120px' }));
        expect(container.querySelector('.sp-preview')).toBe(preview);
    });

    it('should discard code changes to the saved code without restarting the preview', async () => {
        const { appBridge, container } = renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                isCodeEditable: true,
                files: { [SandpackTemplate.Vanilla]: { '/index.html': '<div>Loaded</div>' } },
            },
        });
        const preview = container.querySelector('.sp-preview');

        // Code saved after the block loaded, as when the author edits it and switches to view mode
        await act(() =>
            appBridge.updateBlockSettings({
                files: { [SandpackTemplate.Vanilla]: { '/index.html': '<div>Saved</div>' } },
            })
        );
        // Coming back to the file compares it with the saved code, as typing would (no typing in happy-dom)
        await userEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        await userEvent.click(screen.getByRole('tab', { name: 'HTML' }));
        await userEvent.click(await screen.findByRole('button', { name: 'Discard changes' }));

        await waitFor(() => expect(getCodePanel()).toHaveTextContent('Saved'));
        expect(container.querySelector('.sp-preview')).toBe(preview);
    });

    it('should not render the toolbar icon buttons that are disabled in the settings', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, showSandboxLink: false, showResetButton: false },
        });
        expect(screen.getAllByTestId(TOOLBAR_ICON_BUTTON_TEST_ID)).toHaveLength(3);
    });

    it('should render the CodeSandbox control as a single named link that is not nested in a button', () => {
        renderUIPatternBlock({ editorState: false, blockSettings: { ...DEFAULT_BLOCK_SETTINGS } });
        const link = screen.getByRole('link', { name: 'Open in CodeSandbox (opens in a new tab)' });
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).not.toHaveAttribute('title');
        expect(link.closest('button')).toBeNull();
    });

    it('should open the responsive preview on button click and change the preview width', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, showSandboxLink: false, showResetButton: false },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Responsive preview' }));
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_DEVICE_TEST_ID)).toHaveStyle({ width: '1440px' });
        await userEvent.click(screen.getAllByTestId(RESPONSIVE_PREVIEW_DEVICE_BUTTON_TEST_ID)[1]);
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_DEVICE_TEST_ID)).toHaveStyle({ width: '834px' });
        await userEvent.click(screen.getByTestId(RESPONSIVE_PREVIEW_CLOSE_BUTTON_TEST_ID));
        expect(screen.queryByTestId(RESPONSIVE_PREVIEW_TEST_ID)).not.toBeInTheDocument();
    });

    it('should open the responsive preview and change the preview width with the keyboard', async () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, showSandboxLink: false, showResetButton: false },
        });
        screen.getByRole('button', { name: 'Responsive preview' }).focus();
        await userEvent.keyboard('{Enter}');
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_DEVICE_TEST_ID)).toHaveStyle({ width: '1440px' });
        screen.getAllByTestId(RESPONSIVE_PREVIEW_DEVICE_BUTTON_TEST_ID)[1].focus();
        await userEvent.keyboard('{Enter}');
        expect(screen.getByTestId(RESPONSIVE_PREVIEW_DEVICE_TEST_ID)).toHaveStyle({ width: '834px' });
        screen.getByTestId(RESPONSIVE_PREVIEW_CLOSE_BUTTON_TEST_ID).focus();
        await userEvent.keyboard('{Enter}');
        expect(screen.queryByTestId(RESPONSIVE_PREVIEW_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render with the correct styles', () => {
        const { container } = renderUIPatternBlock({
            editorState: false,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                paddingChoice: Padding.Medium,
                heightChoice: Height.Large,
                radiusChoice: Radius.Medium,
                borderColor: { red: 255, green: 0, blue: 0 },
                hasBackground: true,
                backgroundColor: { red: 0, green: 255, blue: 0 },
            },
        });
        const wrapper = screen.getByTestId(UI_PATTERN_BLOCK_WRAPPER_TEST_ID);
        expect(wrapper).toHaveStyle({
            borderStyle: 'solid',
            borderWidth: '1px',
            borderColor: 'rgb(255, 0, 0)',
            borderRadius: '4px',
        });
        expect(container.querySelector('.sp-preview')).toHaveStyle({
            backgroundColor: 'rgb(0, 255, 0)',
            height: '300px',
            padding: '20px',
        });
    });

    it('should render with the correct label position', () => {
        renderUIPatternBlock({
            editorState: false,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, labelPosition: TextAlignment.Bottom },
        });
        expect(screen.getByTestId(UI_PATTERN_BLOCK_TEST_ID).firstElementChild).toHaveClass('tw-flex-col-reverse');
    });

    it('should render the correct toolbar tab for the SCSS preprocessor', () => {
        renderUIPatternBlock({
            editorState: true,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                sandpackTemplate: SandpackTemplate.Vanilla,
                preprocessor: Preprocessor.SCSS,
            },
        });
        expect(screen.getAllByRole('tab')[1]).toHaveAccessibleName('SCSS');
    });

    it('should render the attachments button if there are attachments uploaded', () => {
        renderUIPatternBlock({
            editorState: true,
            blockSettings: {
                ...DEFAULT_BLOCK_SETTINGS,
                sandpackTemplate: SandpackTemplate.Vanilla,
                preprocessor: Preprocessor.SCSS,
            },
            blockAssets: { [ATTACHMENTS_ASSET_ID]: [AssetDummy.with(2)] },
        });
        expect(screen.getByTestId(ATTACHMENTS_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the dependencies for the Static template', () => {
        renderUIPatternBlock({
            editorState: true,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, sandpackTemplate: SandpackTemplate.Static },
        });
        expect(screen.queryByTestId(DEPENDENCY_ACCORDION_TEST_ID)).not.toBeInTheDocument();
    });

    it.each(templates)('should render the correct toolbar tabs for the %s template', (template) => {
        renderUIPatternBlock({
            editorState: true,
            blockSettings: { ...DEFAULT_BLOCK_SETTINGS, sandpackTemplate: template },
        });
        const tabs = screen.getAllByRole('tab');
        const expectedTabs = getToolbarButtons(Preprocessor.None)[template];
        expect(tabs).toHaveLength(expectedTabs.length);
        for (const [index, { label }] of expectedTabs.entries()) {
            expect(tabs[index]).toHaveAccessibleName(label);
        }
    });
});
