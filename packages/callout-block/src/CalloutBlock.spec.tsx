/* (c) Copyright Frontify Ltd., all rights reserved. */

import { readability } from '@ctrl/tinycolor';
import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { THEME_PREFIX } from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { CalloutBlock } from './CalloutBlock';
import { getEffectiveBackgroundColor } from './helpers/color';
import { ICON_ASSET_ID } from './settings';
import { Alignment, Appearance, Icon, Padding, Type, Width } from './types';

const CALLOUT_BLOCK_TEST_ID = 'callout-block';
const CALLOUT_CONTENT_TEST_ID = 'callout-content';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const HTML_CONTENT_TEST_ID = 'rte-content-html';
const CALLOUT_ICON_WRAPPER_TEST_ID = 'callout-icon-wrapper';
const CALLOUT_ICON_CUSTOM_TEST_ID = 'callout-icon-custom';
const CALLOUT_ICON_INFO_TEST_ID = 'callout-icon-info';

const VIEW_FIRST_MARGIN_RESET =
    '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div>*:first-child]:tw-mt-0';
const VIEW_LAST_MARGIN_RESET =
    '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div>*:last-child]:tw-mb-0';
const EDIT_FIRST_MARGIN_RESET =
    '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]>*:first-child]:tw-mt-0';
const EDIT_LAST_MARGIN_RESET = '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]>*:last-child]:tw-mb-0';
const VIEW_DOCUMENT_COLOR_INHERIT =
    '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div]:tw-text-inherit';
const EDIT_DOCUMENT_COLOR_INHERIT = '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]]:tw-text-inherit';

const LEGACY_HEADING = 'Callout heading';
const LEGACY_BODY = 'Body before';
const LEGACY_LINK = 'a link';
const LEGACY_QUOTE = 'Callout quote';
const LEGACY_LINK_URL = 'https://example.com';
const TYPED_CALLOUT = 'Saved callout.';
const FOCUS_SELECTION_SYNC_MS = 50;

const legacySlateValue = JSON.stringify([
    { type: 'heading1', children: [{ text: LEGACY_HEADING }] },
    {
        type: 'p',
        children: [
            { text: `${LEGACY_BODY} ` },
            { type: 'a', url: LEGACY_LINK_URL, children: [{ text: LEGACY_LINK }] },
            { text: ' after.' },
        ],
    },
    { type: 'quote', children: [{ text: LEGACY_QUOTE }] },
]);

const COLOR_TOKENS = [
    'heading1-color',
    'heading2-color',
    'heading3-color',
    'heading4-color',
    'custom1-color',
    'custom2-color',
    'custom3-color',
    'body-color',
    'quote-color',
    'link-color',
] as const;

const LIST_COLOR_TOKENS = [
    'list-bullet1-color',
    'list-bullet2-color',
    'list-bullet3-color',
    'list-numbered1-color',
    'list-numbered2-color',
    'list-numbered3-color',
] as const;

const MARGIN_TOKENS = [
    'body-margin-top',
    'body-margin-bottom',
    'heading1-margin-top',
    'heading1-margin-bottom',
    'heading2-margin-top',
    'heading2-margin-bottom',
    'heading3-margin-top',
    'heading3-margin-bottom',
    'heading4-margin-top',
    'heading4-margin-bottom',
    'custom1-margin-top',
    'custom1-margin-bottom',
    'custom2-margin-top',
    'custom2-margin-bottom',
    'custom3-margin-top',
    'custom3-margin-bottom',
    'quote-margin-top',
    'quote-margin-bottom',
] as const;

/** WCAG AA contrast for normal text — asserted via TinyColor, independent of production's own contrast math. */
const MIN_WCAG_AA_CONTRAST = 4.5;

const EXAMPLE_THEME_SETTINGS: Record<string, string> = {
    '--f-theme-settings-accent-color-info-color': 'rgba(26, 199, 211, 1)',
    '--f-theme-settings-accent-color-note-color': 'rgba(246, 216, 56, 1)',
    '--f-theme-settings-accent-color-tip-color': 'rgba(42, 191, 24, 1)',
    '--f-theme-settings-accent-color-warning-color': 'rgba(222, 27, 27, 1)',
};

const WHITE_SCHEME = 'rgb(255, 255, 255)';

const originalGetComputedStyle = window.getComputedStyle.bind(window);

/**
 * Happy-dom doesn't cascade custom properties from a `:root` stylesheet, so serve the
 * theme variables the block reads through `getComputedStyle` directly.
 */
const mockThemeSettings = (themeSettings: Record<string, string>) => {
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudoElement) => {
        const style = originalGetComputedStyle(element, pseudoElement);
        const getPropertyValue = style.getPropertyValue.bind(style);
        style.getPropertyValue = (property: string) => themeSettings[property] ?? getPropertyValue(property);
        return style;
    });
};

const renderCalloutBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [CalloutBlockWithStubs, appBridge] = withAppBridgeBlockStubs(CalloutBlock, appBridgeProps);
    const utils = render(<CalloutBlockWithStubs />);
    return { ...utils, appBridge };
};

const expectFirstLastResetClasses = () => {
    expect(screen.getByTestId(CALLOUT_CONTENT_TEST_ID)).toHaveClass(
        VIEW_FIRST_MARGIN_RESET,
        VIEW_LAST_MARGIN_RESET,
        EDIT_FIRST_MARGIN_RESET,
        EDIT_LAST_MARGIN_RESET
    );
};

const expectMarginVariables = (value: string) => {
    const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);

    for (const token of MARGIN_TOKENS) {
        expect(block.style.getPropertyValue(`${THEME_PREFIX}${token}`).trim()).toBe(value);
    }
};

const queryOrThrow = <T extends Element>(root: ParentNode, selector: string): T => {
    const element = root.querySelector<T>(selector);

    if (!element) {
        throw new Error(`Expected ${selector}`);
    }

    return element;
};

const getContentEditable = async () => {
    const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);

    return waitFor(() => queryOrThrow<HTMLElement>(editor, '[contenteditable=true]'));
};

const blurEditor = async (contentEditable: HTMLElement) => {
    await act(async () => {
        contentEditable.blur();
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    });
};

// ProseMirror writes its own selection back shortly after focus; wait so typing keeps the caret.
const focusEditor = async (contentEditable: HTMLElement) => {
    await act(async () => {
        contentEditable.focus();
        await new Promise((resolve) => {
            setTimeout(resolve, FOCUS_SELECTION_SYNC_MS);
        });
    });
};

const getSavedTextValue = (appBridge: ReturnType<typeof renderCalloutBlock>['appBridge']) => {
    expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
    const [saved] = appBridge.updateBlockSettings.lastCall.args;

    if (typeof saved !== 'object' || saved === null || !('textValue' in saved) || typeof saved.textValue !== 'string') {
        throw new Error('Expected textValue string');
    }

    return saved.textValue;
};

const expectLegacySlateSave = (appBridge: ReturnType<typeof renderCalloutBlock>['appBridge'], text: string) => {
    expect(JSON.parse(getSavedTextValue(appBridge))).toEqual([{ type: 'p', children: [{ text }] }]);
};

const CLASS_SELECTOR_START = '[&>';
const CLASS_SELECTOR_END = ']:';
const SCOPE_CHILD_PREFIX = ':scope > ';

const querySelectorMatches = (content: HTMLElement, selectorClass: string) => {
    const selector = selectorClass
        .slice(CLASS_SELECTOR_START.length, selectorClass.lastIndexOf(CLASS_SELECTOR_END))
        .replaceAll('_', ' ');

    return content.querySelectorAll(`${SCOPE_CHILD_PREFIX}${selector}`);
};

const expectSelectorOnElement = (content: HTMLElement, selectorClass: string, element: Element) => {
    const matches = querySelectorMatches(content, selectorClass);

    expect(matches).toHaveLength(1);
    expect(matches[0]).toBe(element);
};

const expectEdgeBlocks = (blocks: Element[]) => {
    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toHaveTextContent(LEGACY_HEADING);
    expect(blocks[1]).toHaveTextContent(LEGACY_BODY);
    expect(blocks[1]).toHaveTextContent(LEGACY_LINK);
    expect(blocks[blocks.length - 1]).toHaveTextContent(LEGACY_QUOTE);
    expect(blocks[1].matches(':first-child, :last-child')).toBe(false);
};

const expectLegacyContent = (container: HTMLElement) => {
    const scope = within(container);

    expect(scope.getByRole('heading', { level: 1, name: LEGACY_HEADING })).toBeInTheDocument();
    expect(scope.getByRole('link', { name: LEGACY_LINK })).toHaveAttribute('href', LEGACY_LINK_URL);
    expect(scope.getByText(LEGACY_QUOTE).closest('blockquote')).toBeInTheDocument();
};

const expectReadableAdjustedTextColor = async (accentRgb: string) => {
    await waitFor(() => {
        const textColor = screen.getByTestId(CALLOUT_BLOCK_TEST_ID).style.color;
        expect(textColor).not.toBe('');
        expect(textColor).not.toBe(accentRgb);
        expect(readability(textColor, getEffectiveBackgroundColor(accentRgb, WHITE_SCHEME))).toBeGreaterThanOrEqual(
            MIN_WCAG_AA_CONTRAST
        );
    });
};

const expectThemeTextColorsMatchBlockColor = async (accentRgb: string) => {
    await waitFor(() => {
        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        const heading = block.style.getPropertyValue('--f-theme-settings-heading1-color').trim();
        const body = block.style.getPropertyValue('--f-theme-settings-body-color').trim();
        const link = block.style.getPropertyValue('--f-theme-settings-link-color').trim();

        expect(heading).toBe(body);
        expect(body).toBe(link);
        expect(heading.length).toBeGreaterThan(0);
        expect(
            readability(block.style.color, getEffectiveBackgroundColor(accentRgb, WHITE_SCHEME))
        ).toBeGreaterThanOrEqual(MIN_WCAG_AA_CONTRAST);
    });
};

describe('Callout Block', () => {
    beforeEach(() => {
        stubIntersectingObserver();
        mockThemeSettings(EXAMPLE_THEME_SETTINGS);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should render a callout block in edit mode', async () => {
        renderCalloutBlock({ editorState: true });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toBeInTheDocument();
        expect(await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
    });

    it('should not be able to input to a callout block when in view mode', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'Text value' } });

        await waitFor(() => {
            expect(screen.getByTestId(HTML_CONTENT_TEST_ID)).toHaveTextContent('Text value');
        });
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a callout block with the correct layout settings', () => {
        renderCalloutBlock({
            blockSettings: {
                alignment: Alignment.Right,
                paddingChoice: Padding.L,
                width: Width.HugContents,
            },
        });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        expect(block).toHaveClass('tw-w-fit', 'tw-max-w-full');
        expect(block).toHaveClass('tw-ml-auto');
        expect(block).toHaveClass('tw-px-[30px]', 'tw-py-[25px]');
    });

    it('should render a callout block with the correct border radius style', () => {
        renderCalloutBlock({
            blockSettings: {
                hasExtendedCustomRadius: true,
                extendedRadiusTopLeft: '10px',
                extendedRadiusTopRight: '20px',
                extendedRadiusBottomLeft: '40px',
                extendedRadiusBottomRight: '30px',
            },
        });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ borderRadius: '10px 20px 30px 40px' });
    });

    it('should render a callout block with a predefined icon', () => {
        renderCalloutBlock({
            blockSettings: {
                iconSwitch: false,
                iconType: Icon.Info,
            },
        });

        expect(screen.getByTestId(CALLOUT_ICON_WRAPPER_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(CALLOUT_ICON_INFO_TEST_ID)).toBeInTheDocument();
    });

    it('should render a callout block with a custom icon', () => {
        renderCalloutBlock({
            blockAssets: {
                [ICON_ASSET_ID]: [AssetDummy.with(342)],
            },
            blockSettings: {
                iconSwitch: true,
                type: Type.Note,
            },
        });

        expect(screen.getByTestId(CALLOUT_ICON_WRAPPER_TEST_ID)).toBeInTheDocument();
        const customIcon = screen.getByTestId(CALLOUT_ICON_CUSTOM_TEST_ID);
        expect(customIcon).toHaveAttribute('alt', '');
        expect(customIcon).toHaveAttribute('aria-hidden', 'true');
    });

    it('should delete the custom icon once when the icon switch is off and the deletion is still pending', () => {
        const [CalloutBlockWithStubs, appBridge] = withAppBridgeBlockStubs(CalloutBlock, {
            editorState: true,
            blockAssets: {
                [ICON_ASSET_ID]: [AssetDummy.with(342)],
            },
            blockSettings: {
                iconSwitch: false,
            },
        });
        appBridge.deleteAssetIdsFromBlockAssetKey.callsFake(() => new Promise<void>(() => {}));

        const { rerender } = render(<CalloutBlockWithStubs />);
        rerender(<CalloutBlockWithStubs />);
        rerender(<CalloutBlockWithStubs />);

        expect(appBridge.deleteAssetIdsFromBlockAssetKey.callCount).toBe(1);
        expect(appBridge.deleteAssetIdsFromBlockAssetKey.calledWith(ICON_ASSET_ID, [342])).toBe(true);
    });

    it('should not render an icon when the icon type is none', () => {
        renderCalloutBlock({
            blockSettings: {
                iconSwitch: false,
                iconType: Icon.None,
            },
        });

        expect(screen.queryByTestId(CALLOUT_ICON_WRAPPER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should not render a custom icon when no custom icon url is defined', () => {
        renderCalloutBlock({
            blockSettings: {
                iconSwitch: true,
                iconType: Icon.Info,
            },
        });

        expect(screen.queryByTestId(CALLOUT_ICON_CUSTOM_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a callout block with the correct colors for type info', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is an info', type: Type.Info } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(26, 199, 211, 0.1)' });
        await expectReadableAdjustedTextColor('rgb(26, 199, 211)');
    });

    it('should render a callout block with the correct colors for type note', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a note', type: Type.Note } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(246, 216, 56, 0.1)' });
        await expectReadableAdjustedTextColor('rgb(246, 216, 56)');
    });

    it('should render a callout block with the correct colors for type tip', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a tip', type: Type.Tip } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(42, 191, 24, 0.1)' });
        await expectReadableAdjustedTextColor('rgb(42, 191, 24)');
    });

    it('should render a callout block with the correct colors for type warning', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a warning', type: Type.Warning } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(222, 27, 27, 0.1)' });
        await expectReadableAdjustedTextColor('rgb(222, 27, 27)');
    });

    it('should overwrite the theme css variables for a warning block', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a warning', type: Type.Warning } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(222, 27, 27, 0.1)' });
        await expectThemeTextColorsMatchBlockColor('rgb(222, 27, 27)');
    });

    it('should overwrite the theme css variables for a note block', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a note', type: Type.Note } });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(246, 216, 56, 0.1)' });
        await expectThemeTextColorsMatchBlockColor('rgb(246, 216, 56)');
    });

    it('should render a callout block with light appearance', async () => {
        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(50, 40, 145, 1)' });

        renderCalloutBlock({
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: Appearance.Light },
        });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        expect(block).toHaveStyle({ backgroundColor: 'rgba(50, 40, 145, 0.1)' });
        await waitFor(() => {
            expect(block).toHaveStyle({ color: 'rgba(50, 40, 145, 1)' });
        });
    });

    it('should use a lighter readable text color when a black accent sits on a black section background', async () => {
        mockThemeSettings({
            '--f-theme-settings-accent-color-note-color': 'rgba(0, 0, 0, 1)',
            '--f-theme-settings-background-color': 'rgb(0, 0, 0)',
        });

        renderCalloutBlock({
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: Appearance.Light },
        });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        expect(block).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.1)' });
        await waitFor(() => {
            const textColor = block.style.color;
            expect(textColor).not.toBe('');
            expect(textColor).not.toBe('rgb(0, 0, 0)');
            expect(
                readability(textColor, getEffectiveBackgroundColor('rgb(0, 0, 0)', 'rgb(0, 0, 0)'))
            ).toBeGreaterThanOrEqual(MIN_WCAG_AA_CONTRAST);
        });
    });

    it('should render an invalid appearance as light and save the fix once in edit mode', () => {
        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(50, 40, 145, 1)' });
        const [CalloutBlockWithStubs, appBridge] = withAppBridgeBlockStubs(CalloutBlock, {
            editorState: true,
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: 'hubAppearance' },
        });
        appBridge.updateBlockSettings.callsFake(() => new Promise<void>(() => {}));

        const { rerender } = render(<CalloutBlockWithStubs />);
        rerender(<CalloutBlockWithStubs />);
        rerender(<CalloutBlockWithStubs />);

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(50, 40, 145, 0.1)' });
        expect(appBridge.updateBlockSettings.callCount).toBe(1);
        expect(appBridge.updateBlockSettings.calledWith({ appearance: Appearance.Light })).toBe(true);
    });

    it('should render an invalid appearance as light without saving in view mode', () => {
        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(50, 40, 145, 1)' });
        const { appBridge } = renderCalloutBlock({
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: 'hubAppearance' },
        });

        expect(screen.getByTestId(CALLOUT_BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgba(50, 40, 145, 0.1)' });
        expect(appBridge.updateBlockSettings.called).toBe(false);
    });

    it('should render a callout block with strong appearance', async () => {
        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(50, 40, 145, 1)' });

        renderCalloutBlock({
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: Appearance.Strong },
        });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        expect(block).toHaveStyle({ backgroundColor: 'rgba(50, 40, 145, 1)' });
        await waitFor(() => {
            expect(block).toHaveStyle({ color: 'rgb(255, 255, 255)' });
        });
    });

    it('should update its colors when the theme styles of its section change', async () => {
        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(50, 40, 145, 1)' });
        const section = document.createElement('div');
        section.dataset.section = 'true';
        const sectionStyle = document.createElement('style');
        section.append(sectionStyle);
        document.body.append(section);
        onTestFinished(() => section.remove());

        const [CalloutBlockWithStubs] = withAppBridgeBlockStubs(CalloutBlock, {
            blockSettings: { textValue: 'This is a note', type: Type.Note, appearance: Appearance.Strong },
        });
        render(<CalloutBlockWithStubs />, { container: section.appendChild(document.createElement('div')) });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        expect(block).toHaveStyle({ backgroundColor: 'rgba(50, 40, 145, 1)' });

        mockThemeSettings({ '--f-theme-settings-accent-color-note-color': 'rgba(222, 27, 27, 1)' });
        sectionStyle.setAttribute('data-updated', 'true');

        await waitFor(() => {
            expect(block).toHaveStyle({ backgroundColor: 'rgba(222, 27, 27, 1)' });
        });
    });

    it('should render a heading, body, quote and link from legacy Slate JSON in view mode', () => {
        renderCalloutBlock({
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const content = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const root = queryOrThrow(
            content,
            ':scope > [data-test-id="rich-text-editor-container"] > [data-test-id="rte-content-html"] > div'
        );

        expectLegacyContent(content);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
        expectEdgeBlocks([...root.children]);
        expectFirstLastResetClasses();
    });

    it('should render a heading, body, quote and link from legacy Slate JSON in edit mode', async () => {
        renderCalloutBlock({
            editorState: true,
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor).toHaveTextContent(LEGACY_HEADING);
            expect(editor).toHaveTextContent(LEGACY_LINK);
            expect(editor).toHaveTextContent(LEGACY_QUOTE);
        });

        const content = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const editable = queryOrThrow(
            content,
            ':scope > [data-test-id="rich-text-editor-container"] [data-rte-editable]'
        );

        expectLegacyContent(content);
        expect(screen.queryByTestId(HTML_CONTENT_TEST_ID)).not.toBeInTheDocument();
        expectEdgeBlocks([...editable.children]);
        expectFirstLastResetClasses();
    });

    it('should overwrite every theme colour variable', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a warning', type: Type.Warning } });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        await waitFor(() => {
            const textColor = block.style.color;
            expect(textColor).not.toBe('');

            for (const token of COLOR_TOKENS) {
                expect(block.style.getPropertyValue(`${THEME_PREFIX}${token}`).trim()).toBe(textColor);
            }

            expect(block.style.getPropertyValue(`${THEME_PREFIX}link-text-decoration`).trim()).toBe('underline');
        });
    });

    it('should leave the list marker colours to the guideline theme', async () => {
        renderCalloutBlock({ blockSettings: { textValue: 'This is a warning', type: Type.Warning } });

        const block = screen.getByTestId(CALLOUT_BLOCK_TEST_ID);
        await waitFor(() => {
            expect(block.style.color).not.toBe('');
        });

        for (const token of LIST_COLOR_TOKENS) {
            expect(block.style.getPropertyValue(`${THEME_PREFIX}${token}`)).toBe('');
        }
    });

    it('should keep paragraph margin variables and reset the first and last blocks when the icon is none', () => {
        renderCalloutBlock({
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        expectMarginVariables('');
        expectFirstLastResetClasses();
        expect(screen.queryByTestId(CALLOUT_ICON_WRAPPER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should reset paragraph margin variables when an icon is set', () => {
        renderCalloutBlock({
            blockSettings: { iconSwitch: false, iconType: Icon.Info, textValue: legacySlateValue },
        });

        expectMarginVariables('0px');
        expectFirstLastResetClasses();
        expect(screen.getByTestId(CALLOUT_ICON_INFO_TEST_ID)).toBeInTheDocument();
    });

    it('should match the margin reset selectors to the first and last block in view and edit mode', async () => {
        const { unmount } = renderCalloutBlock({
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const viewContent = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const viewBlocks = [
            ...queryOrThrow(
                viewContent,
                ':scope > [data-test-id="rich-text-editor-container"] > [data-test-id="rte-content-html"] > div'
            ).children,
        ];

        expect(viewBlocks).toHaveLength(3);
        expectSelectorOnElement(viewContent, VIEW_FIRST_MARGIN_RESET, viewBlocks[0]);
        expectSelectorOnElement(viewContent, VIEW_LAST_MARGIN_RESET, viewBlocks[viewBlocks.length - 1]);
        unmount();

        renderCalloutBlock({
            editorState: true,
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const editContent = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const editable = await waitFor(() => {
            const element = queryOrThrow(editContent, '[data-rte-editable]');
            expect(element.children).toHaveLength(3);
            return element;
        });
        const editBlocks = [...editable.children];

        expectSelectorOnElement(editContent, EDIT_FIRST_MARGIN_RESET, editBlocks[0]);
        expectSelectorOnElement(editContent, EDIT_LAST_MARGIN_RESET, editBlocks[editBlocks.length - 1]);
    });

    it('should make the editor document inherit the callout text colour in view and edit mode', async () => {
        const { unmount } = renderCalloutBlock({
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const viewContent = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const viewDocument = queryOrThrow(
            viewContent,
            ':scope > [data-test-id="rich-text-editor-container"] > [data-test-id="rte-content-html"] > div'
        );

        expect(viewContent).toHaveClass(VIEW_DOCUMENT_COLOR_INHERIT);
        expectSelectorOnElement(viewContent, VIEW_DOCUMENT_COLOR_INHERIT, viewDocument);
        unmount();

        renderCalloutBlock({
            editorState: true,
            blockSettings: { iconSwitch: false, iconType: Icon.None, textValue: legacySlateValue },
        });

        const editContent = screen.getByTestId(CALLOUT_CONTENT_TEST_ID);
        const editable = await waitFor(() => queryOrThrow(editContent, '[data-rte-editable]'));

        expect(editContent).toHaveClass(EDIT_DOCUMENT_COLOR_INHERIT);
        expectSelectorOnElement(editContent, EDIT_DOCUMENT_COLOR_INHERIT, editable);
    });

    it('should save legacy Slate JSON when the editor blurs', async () => {
        const { appBridge } = renderCalloutBlock({
            editorState: true,
            blockSettings: { appearance: Appearance.Light, iconSwitch: false, iconType: Icon.None },
        });
        const contentEditable = await getContentEditable();
        const paragraph = contentEditable.querySelector('p');

        if (!paragraph) {
            throw new Error('Expected paragraph element');
        }

        await focusEditor(contentEditable);
        await userEvent.type(paragraph, TYPED_CALLOUT);

        await waitFor(() => {
            expect(paragraph).toHaveTextContent(TYPED_CALLOUT);
        });
        await blurEditor(contentEditable);

        await waitFor(() => {
            expectLegacySlateSave(appBridge, TYPED_CALLOUT);
        });
    });

    it('should keep the heading, link and quote when typing into legacy Slate JSON and blurring', async () => {
        const { appBridge } = renderCalloutBlock({
            editorState: true,
            blockSettings: {
                appearance: Appearance.Light,
                iconSwitch: false,
                iconType: Icon.None,
                textValue: legacySlateValue,
            },
        });
        const contentEditable = await getContentEditable();
        const body = queryOrThrow<HTMLElement>(contentEditable, 'p');

        await waitFor(() => {
            expect(body).toHaveTextContent(LEGACY_LINK);
        });
        await focusEditor(contentEditable);
        await userEvent.type(body, TYPED_CALLOUT);
        await blurEditor(contentEditable);

        await waitFor(() => {
            expect(JSON.parse(getSavedTextValue(appBridge))).toEqual([
                { type: 'heading1', children: [{ text: LEGACY_HEADING }] },
                {
                    type: 'p',
                    children: [
                        { text: `${LEGACY_BODY} ` },
                        { type: 'a', url: LEGACY_LINK_URL, children: [{ text: LEGACY_LINK }] },
                        { text: ` after.${TYPED_CALLOUT}` },
                    ],
                },
                { type: 'quote', children: [{ text: LEGACY_QUOTE }] },
            ]);
        });
    });

    it('should name the editor in edit mode', async () => {
        renderCalloutBlock({ editorState: true });

        expect(await screen.findByRole('textbox', { name: 'Callout text' })).toBeInTheDocument();
    });

    // TODO(vitest-migration): "renders a callout block with the content hugged" measured the rendered width
    // of a hug-contents block; happy-dom has no layout engine. The `tw-w-fit` class is covered by the layout test.
});
