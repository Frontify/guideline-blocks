/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy, getAppBridgeBlockStub, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { BlockStyles, BorderStyle } from '@frontify/guideline-blocks-settings';
import { type Color } from '@frontify/guideline-blocks-shared';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import sinon from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AssetKitBlock } from './AssetKitBlock';
import { ASSET_SETTINGS_ID } from './settings';
import { type Settings } from './types';

const BLOCK_TEST_ID = 'asset-kit-block';
const BLOCK_TITLE_TEST_ID = 'block-title';
const BLOCK_TITLE_HTML_TEST_ID = 'block-title-rte';
const BLOCK_DESCRIPTION_TEST_ID = 'block-description';
const BLOCK_DESCRIPTION_HTML_TEST_ID = 'block-description-rte';
const BLOCK_ITEM_WRAPPER_TEST_ID = 'block-item-wrapper';
const BLOCK_THUMBNAIL_TEST_ID = 'block-thumbnail';
const BLOCK_THUMBNAIL_IMAGE_TEST_ID = 'block-thumbnail-image';
const BLOCK_ITEM_WRAPPER_TOOLBAR_BTN_TEST_ID = 'block-item-wrapper-toolbar-btn';
const DOWNLOAD_BTN_TEST_ID = 'asset-kit-block-download-button';
const DOWNLOAD_MESSAGE_TEST_ID = 'asset-kit-download-message';
const DOWNLOAD_MESSAGE_PENDING_TEST_ID = 'asset-kit-pending-message';
const DOWNLOAD_MESSAGE_ERROR_TEST_ID = 'asset-kit-error-message';
const LOADING_CIRCLE_TEST_ID = 'fondue-loading-circle-content';
const DOWNLOAD_ANNOUNCEMENT_TEST_ID = 'asset-kit-block-screen-reader';
const ASSET_COUNT_TEST_ID = 'asset-kit-count';

const BLACK: Color = { red: 0, green: 0, blue: 0, alpha: 1 };
const PINK: Color = { red: 255, green: 0, blue: 255, alpha: 1 };
const WHITE: Color = { red: 255, green: 255, blue: 255, alpha: 1 };

const TITLE_DUMMY = '[{"type":"heading3","children":[{"text":"test","textStyle":"heading3"}]}]';
const DESCRIPTION_DUMMY = '[{"type":"p","children":[{"text":"Launch notes","textStyle":"p"}]}]';
const BUTTON_TEXT_DUMMY = '[{"type":"p","children":[{"text":"Get the kit","textStyle":"p"}]}]';
const EMPTY_BUTTON_TEXT_DUMMY = '[{"type":"p","children":[{"text":""}]}]';
const BUTTON_TEXT_TYPED = 'Grab the files';
const BUTTON_TEXT_TYPED_DUMMY = '[{"type":"p","children":[{"text":"Grab the files","textStyle":"p"}]}]';
const LIST_TITLE_DUMMY = '[{"type":"ul","children":[{"type":"li","children":[{"type":"lic","children":[{"text":"listed"}]}]}]}]';
const LIST_TITLE_TEXT = 'listed';
const TYPED_TITLE_TEXT = 'Q';
const TEXT_CHANGE_PAUSE_MS = 600;
const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const RICH_TEXT_EDITOR_CONTAINER_TEST_ID = 'rich-text-editor-container';
const BUTTON_LABEL_CONTAINER_CLASS = '[&>span>div]:!tw-@container-normal';
const BUTTON_LABEL_CONTAINER_SELECTOR = `:scope > span > [data-test-id="${RICH_TEXT_EDITOR_CONTAINER_TEST_ID}"]`;
const TITLE_PLACEHOLDER = 'Add a title here ...';
const DESCRIPTION_PLACEHOLDER = 'Add a description here ...';
const TITLE_LABEL = 'Title';
const DESCRIPTION_LABEL = 'Description';
const BUTTON_TEXT_LABEL = 'Download button label';
const DEFAULT_BUTTON_LABEL = 'Download package';
const EDITED_MARK = 'QX';
const EDIT_SETTLE_MS = 50;
const TYPED_DASHES_TEXT = 'a -- b';
const REWRITTEN_DASHES_TEXT = 'a \u2014 b';
const CONTENTEDITABLE_SELECTOR = '[contenteditable="true"]';
const ALIGNMENT_GROUP_NAME = /align/i;
const BUTTON_TEXT_INHERIT_CLASSES = [
    '[&>span_div]:tw-text-inherit',
    '[&>span_div]:tw-font-[family-name:inherit]',
    '[&>span_div]:tw-text-[length:inherit]',
    '[&>span_div]:tw-leading-[inherit]',
] as const;

type LegacyField = 'title' | 'description' | 'buttonText';
type EditableBlockSettings = Pick<Settings, LegacyField>;

const TWO_ASSETS = { [ASSET_SETTINGS_ID]: [AssetDummy.with(1), AssetDummy.with(2)] };

const DOTTED_WHITE_BLOCK_BORDER = {
    hasBorder_blocks: true,
    borderStyle_blocks: BorderStyle.Dotted,
    borderWidth_blocks: '1px',
    borderColor_blocks: WHITE,
    hasRadius_blocks: true,
    radiusValue_blocks: '10px',
};

const renderAssetKitBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [AssetKitBlockWithStubs, appBridge] = withAppBridgeBlockStubs(AssetKitBlock, appBridgeProps);
    const utils = render(<AssetKitBlockWithStubs />);
    return { ...utils, appBridge };
};

describe('AssetKit Block', () => {
    it('should render an AssetKit block', () => {
        renderAssetKitBlock({ blockSettings: { title: TITLE_DUMMY } });

        expect(screen.getByTestId(BLOCK_TEST_ID)).toBeInTheDocument();
    });

    it('should hide the information section if no information is provided', () => {
        renderAssetKitBlock({ blockSettings: { title: '', description: '' } });

        expect(screen.queryByTestId(BLOCK_TITLE_HTML_TEST_ID)).not.toBeInTheDocument();
        expect(screen.queryByTestId(BLOCK_DESCRIPTION_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should show the information section in edit mode even if no information is provided', () => {
        renderAssetKitBlock({ editorState: true, blockSettings: { title: '', description: '' } });

        expect(screen.getByTestId(BLOCK_TITLE_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).toBeInTheDocument();
    });

    it('should display assets', () => {
        renderAssetKitBlock({ blockAssets: TWO_ASSETS });

        expect(screen.getAllByTestId(BLOCK_THUMBNAIL_TEST_ID)).toHaveLength(2);
    });

    it('should display assets with small width', () => {
        renderAssetKitBlock({
            blockAssets: {
                [ASSET_SETTINGS_ID]: [{ ...AssetDummy.with(1), previewUrl: 'https://picsum.photos/width={width}' }],
            },
        });

        expect(screen.getByTestId(BLOCK_THUMBNAIL_IMAGE_TEST_ID)).toHaveAttribute(
            'src',
            'https://picsum.photos/width=218'
        );
    });

    it('should fit the whole asset into its thumbnail instead of cropping it', () => {
        renderAssetKitBlock({
            blockAssets: { [ASSET_SETTINGS_ID]: [{ ...AssetDummy.with(1), width: 2000, height: 250 }] },
        });

        const thumbnailImage = screen.getByTestId(BLOCK_THUMBNAIL_IMAGE_TEST_ID);
        expect(thumbnailImage).toHaveClass('tw-object-contain');
        expect(thumbnailImage).not.toHaveClass('tw-object-cover');
    });

    it('should not display thumbnails in view mode if showThumbnails is set to false', () => {
        renderAssetKitBlock({ blockSettings: { showThumbnails: false }, blockAssets: TWO_ASSETS });

        expect(screen.queryByTestId(BLOCK_ITEM_WRAPPER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should display thumbnails in edit mode if showThumbnails is set to false', () => {
        renderAssetKitBlock({ editorState: true, blockSettings: { showThumbnails: false }, blockAssets: TWO_ASSETS });

        expect(screen.getAllByTestId(BLOCK_ITEM_WRAPPER_TEST_ID)).toHaveLength(2);
    });

    it('should display the asset count if enabled', () => {
        renderAssetKitBlock({ blockSettings: { showCount: true }, blockAssets: TWO_ASSETS });

        expect(screen.getByTestId(ASSET_COUNT_TEST_ID)).toHaveTextContent('2 assets');
    });

    it('should not display the asset count if disabled', () => {
        renderAssetKitBlock({ blockSettings: { showCount: false }, blockAssets: TWO_ASSETS });

        expect(screen.queryByTestId(ASSET_COUNT_TEST_ID)).not.toBeInTheDocument();
    });

    it('should display the asset count in a custom color if enabled', () => {
        renderAssetKitBlock({
            blockSettings: { showCount: true, assetCountColor: 'override', countCustomColor: PINK },
            blockAssets: TWO_ASSETS,
        });

        expect(screen.getByTestId(ASSET_COUNT_TEST_ID)).toHaveStyle({ color: 'rgb(255, 0, 255)' });
    });

    it('should not add padding to the block if no border and no background is set', () => {
        renderAssetKitBlock({
            blockSettings: { hasBorder_blocks: false, hasBackgroundBlocks: false },
            blockAssets: TWO_ASSETS,
        });

        expect(screen.getByTestId(BLOCK_TEST_ID)).not.toHaveClass('tw-p-5', 'sm:tw-p-8');
    });

    it('should add padding to the block if a border is set', () => {
        renderAssetKitBlock({ blockSettings: { hasBorder_blocks: true }, blockAssets: TWO_ASSETS });

        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveClass('tw-p-5', 'sm:tw-p-8');
    });

    it('should add padding to the block if a background is set', () => {
        renderAssetKitBlock({ blockSettings: { hasBackgroundBlocks: true }, blockAssets: TWO_ASSETS });

        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveClass('tw-p-5', 'sm:tw-p-8');
    });

    it('should display the block with a black background color', () => {
        renderAssetKitBlock({
            blockSettings: { hasBackgroundBlocks: true, backgroundColorBlocks: BLACK },
            blockAssets: TWO_ASSETS,
        });

        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveStyle({ backgroundColor: 'rgb(0, 0, 0)' });
    });

    it('should display the block with a 1px dotted white border and 10px radius', () => {
        renderAssetKitBlock({ blockSettings: DOTTED_WHITE_BLOCK_BORDER, blockAssets: TWO_ASSETS });

        const block = screen.getByTestId(BLOCK_TEST_ID);
        expect(block).toHaveStyle({ borderStyle: 'dotted', borderWidth: '1px', borderColor: 'rgb(255, 255, 255)' });
        expect(block).toHaveStyle({ borderRadius: '10px' });
    });

    it('should display the block with a border radius and no border', () => {
        renderAssetKitBlock({
            blockSettings: { hasBorder_blocks: false, hasRadius_blocks: true, radiusValue_blocks: '10px' },
            blockAssets: TWO_ASSETS,
        });

        const block = screen.getByTestId(BLOCK_TEST_ID);
        expect(block).toHaveStyle({ borderRadius: '10px' });
        expect(block.style.borderStyle).toBe('');
    });

    it('should display assets with a black background color', () => {
        renderAssetKitBlock({
            blockSettings: { hasBackgroundThumbnails: true, backgroundColorThumbnails: BLACK },
            blockAssets: TWO_ASSETS,
        });

        expect(screen.getAllByTestId(BLOCK_THUMBNAIL_IMAGE_TEST_ID)[0]).toHaveStyle({
            backgroundColor: 'rgb(0, 0, 0)',
        });
    });

    it('should display assets with a 1px dotted white border and 10px radius', () => {
        renderAssetKitBlock({
            blockSettings: {
                hasBorder_thumbnails: true,
                borderStyle_thumbnails: BorderStyle.Dotted,
                borderWidth_thumbnails: '1px',
                borderColor_thumbnails: WHITE,
                hasRadius_thumbnails: true,
                radiusValue_thumbnails: '10px',
            },
            blockAssets: TWO_ASSETS,
        });

        const thumbnail = screen.getAllByTestId(BLOCK_THUMBNAIL_IMAGE_TEST_ID)[0];
        expect(thumbnail).toHaveStyle({ borderStyle: 'dotted', borderWidth: '1px', borderColor: 'rgb(255, 255, 255)' });
        expect(thumbnail).toHaveStyle({ borderRadius: '10px' });
    });

    it('should display assets with a border radius and no border', () => {
        renderAssetKitBlock({
            blockSettings: { hasBorder_thumbnails: false, hasRadius_thumbnails: true, radiusValue_thumbnails: '10px' },
            blockAssets: TWO_ASSETS,
        });

        const thumbnail = screen.getAllByTestId(BLOCK_THUMBNAIL_IMAGE_TEST_ID)[0];
        expect(thumbnail).toHaveStyle({ borderRadius: '10px' });
        expect(thumbnail.style.borderStyle).toBe('');
    });

    it('should remove assets in edit mode', async () => {
        renderAssetKitBlock({ editorState: true, blockAssets: TWO_ASSETS });

        await userEvent.click(screen.getAllByTestId(BLOCK_ITEM_WRAPPER_TOOLBAR_BTN_TEST_ID)[0]);

        await waitFor(() => {
            expect(screen.getAllByTestId(BLOCK_ITEM_WRAPPER_TEST_ID)).toHaveLength(1);
        });
    });

    // TODO(vitest-migration): 'should display an outline if the asset is hovered' dropped — the outline comes from
    // BlockItemWrapper's `hover:tw-outline` Tailwind class, which happy-dom can't resolve as a :hover style.

    it('should disable the download button if no assets are set', () => {
        renderAssetKitBlock({ blockAssets: { [ASSET_SETTINGS_ID]: [] }, blockSettings: { title: TITLE_DUMMY } });

        expect(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).toBeDisabled();
    });

    it('should show the pending download message and the loading circle with the block border style', async () => {
        const appBridge = getAppBridgeBlockStub({
            blockSettings: DOTTED_WHITE_BLOCK_BORDER,
            blockAssets: TWO_ASSETS,
        });
        appBridge.api.withArgs(sinon.match({ name: 'createAssetBulkDownload' })).returns(new Promise<never>(() => {}));
        render(<AssetKitBlock appBridge={appBridge} />);

        await userEvent.click(screen.getByTestId(DOWNLOAD_BTN_TEST_ID));

        const message = await screen.findByTestId(DOWNLOAD_MESSAGE_TEST_ID);
        expect(screen.getByTestId(DOWNLOAD_MESSAGE_PENDING_TEST_ID)).toBeInTheDocument();
        expect(message).toHaveStyle({ borderStyle: 'dotted', borderWidth: '1px', borderColor: 'rgb(255, 255, 255)' });
        expect(message).toHaveStyle({ borderRadius: '10px' });
        expect(within(message).getByTestId(LOADING_CIRCLE_TEST_ID)).toBeInTheDocument();
    });

    it('should show the download error message with the block border style', async () => {
        const appBridge = getAppBridgeBlockStub({
            blockSettings: DOTTED_WHITE_BLOCK_BORDER,
            blockAssets: TWO_ASSETS,
        });
        appBridge.api
            .withArgs(sinon.match({ name: 'createAssetBulkDownload' }))
            .rejects(new Error('Something went wrong'));
        render(<AssetKitBlock appBridge={appBridge} />);

        await userEvent.click(screen.getByTestId(DOWNLOAD_BTN_TEST_ID));

        expect(await screen.findByTestId(DOWNLOAD_MESSAGE_ERROR_TEST_ID)).toBeInTheDocument();
        const message = screen.getByTestId(DOWNLOAD_MESSAGE_TEST_ID);
        expect(message).toHaveStyle({ borderStyle: 'dotted', borderWidth: '1px', borderColor: 'rgb(255, 255, 255)' });
        expect(message).toHaveStyle({ borderRadius: '10px' });
    });

    it('should announce the download to screen readers once the download happened', async () => {
        renderAssetKitBlock({ blockAssets: { [ASSET_SETTINGS_ID]: [AssetDummy.with(1)] } });

        await userEvent.click(screen.getByTestId(DOWNLOAD_BTN_TEST_ID));

        await waitFor(() => {
            expect(screen.getByTestId(DOWNLOAD_ANNOUNCEMENT_TEST_ID)).toHaveTextContent('downloaded');
        });
    });

    it('should name the download button after its text followed by the block title in view mode', async () => {
        renderAssetKitBlock({ blockAssets: TWO_ASSETS, blockSettings: { title: TITLE_DUMMY } });

        const button = await screen.findByRole('button', { name: /^Download package\s*test$/ });

        expect(button).toHaveAttribute('data-test-id', DOWNLOAD_BTN_TEST_ID);
    });

    it('should keep the download announcement out of the button name', async () => {
        renderAssetKitBlock({ blockAssets: TWO_ASSETS, blockSettings: { title: TITLE_DUMMY } });

        await userEvent.click(await screen.findByRole('button', { name: /^Download package\s*test$/ }));
        await waitFor(() => {
            expect(screen.getByTestId(DOWNLOAD_ANNOUNCEMENT_TEST_ID)).toHaveTextContent('downloaded');
        });

        expect(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).toHaveAccessibleName(/^Download package\s*test$/);
    });

    it('should name the download button after its text only if the block has no title', async () => {
        renderAssetKitBlock({ blockAssets: TWO_ASSETS, blockSettings: { title: '' } });

        await userEvent.click(await screen.findByRole('button', { name: 'Download package' }));
        await waitFor(() => {
            expect(screen.getByTestId(DOWNLOAD_ANNOUNCEMENT_TEST_ID)).toHaveTextContent('downloaded');
        });

        expect(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).toHaveAccessibleName('Download package');
    });

    it('should not link the download button to the title in edit mode', async () => {
        renderAssetKitBlock({ editorState: true, blockAssets: TWO_ASSETS, blockSettings: { title: TITLE_DUMMY } });

        const button = await screen.findByRole('button', { name: 'Download package' });

        expect(button).toHaveAttribute('data-test-id', DOWNLOAD_BTN_TEST_ID);
    });

    it('should style the download button with the theme primary button and derive its hover colours from it', () => {
        renderAssetKitBlock({ blockAssets: TWO_ASSETS });
        const button = screen.getByTestId(DOWNLOAD_BTN_TEST_ID);

        expect(button.style.backgroundColor).toBe(BlockStyles.buttonPrimary.backgroundColor);
        expect(button.style.getPropertyValue('--asset-kit-button-hover-background')).toBe(
            BlockStyles.buttonPrimary.hover?.backgroundColor
        );
        expect(button).toHaveClass(
            'enabled:hover:!tw-bg-[color:var(--asset-kit-button-hover-background)]',
            'enabled:hover:!tw-border-[color:var(--asset-kit-button-hover-border)]',
            'enabled:hover:!tw-text-[color:var(--asset-kit-button-hover-color)]',
            'enabled:focus-visible:!tw-bg-[color:var(--asset-kit-button-hover-background)]',
            'enabled:focus-visible:!tw-border-[color:var(--asset-kit-button-hover-border)]',
            'enabled:focus-visible:!tw-text-[color:var(--asset-kit-button-hover-color)]'
        );
    });
});

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const textOf = (value: unknown): string => {
    if (!Array.isArray(value)) {
        return '';
    }

    return value
        .map((node: unknown) => {
            if (!isRecord(node)) {
                return '';
            }

            if (typeof node.text === 'string') {
                return node.text + textOf(node.children);
            }

            return textOf(node.children);
        })
        .join('');
};

const requireElement = (element: Element | null, message: string): HTMLElement => {
    if (!(element instanceof HTMLElement)) {
        throw new Error(message);
    }

    return element;
};

const findEditable = async (regionTestId: string): Promise<HTMLElement> => {
    const region = await screen.findByTestId(regionTestId);

    return waitFor(() =>
        requireElement(
            region.querySelector(CONTENTEDITABLE_SELECTOR),
            `Expected an editable surface in ${regionTestId}`
        )
    );
};

const editEditable = async (editable: HTMLElement, nextText: string): Promise<void> => {
    const block = requireElement(editable.querySelector('p, h3'), 'Expected a paragraph or heading');

    await act(async () => {
        editable.focus();
        block.textContent = nextText;
        await new Promise((resolve) => {
            setTimeout(resolve, EDIT_SETTLE_MS);
        });
    });
};

const blurEditor = async (editable: HTMLElement): Promise<void> => {
    await act(async () => {
        editable.blur();
        await new Promise((resolve) => {
            setTimeout(resolve, EDIT_SETTLE_MS);
        });
    });
};

const selectTextBlock = async (editable: HTMLElement): Promise<HTMLElement> => {
    const paragraph = requireElement(editable.querySelector('p, h3'), 'Expected a paragraph or heading');

    await act(async () => {
        editable.focus();
        const range = document.createRange();
        range.selectNodeContents(paragraph);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
        await new Promise((resolve) => {
            setTimeout(resolve, EDIT_SETTLE_MS);
        });
    });

    return paragraph;
};

const pressBold = (editable: HTMLElement, modifier: 'ctrlKey' | 'metaKey'): void => {
    editable.dispatchEvent(
        new KeyboardEvent('keydown', {
            key: 'b',
            code: 'KeyB',
            bubbles: true,
            cancelable: true,
            ctrlKey: modifier === 'ctrlKey',
            metaKey: modifier === 'metaKey',
        })
    );
};

// The slash menu opens when a paragraph's only text is "/" and the caret sits after it.
const typeSlash = async (editable: HTMLElement): Promise<void> => {
    const paragraph = requireElement(editable.querySelector('p'), 'Expected a paragraph');

    await act(async () => {
        paragraph.textContent = '/';
        const textNode = paragraph.firstChild;

        if (!(textNode instanceof Text)) {
            throw new Error('Expected the slash to be a text node');
        }

        const range = document.createRange();
        range.setStart(textNode, 1);
        range.collapse(true);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
        await new Promise((resolve) => {
            setTimeout(resolve, EDIT_SETTLE_MS);
        });
    });
};

const expectLegacyFieldSave = (
    appBridge: ReturnType<typeof renderAssetKitBlock>['appBridge'],
    field: LegacyField,
    text: string,
    blockType: string
) => {
    expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
    const [saved] = appBridge.updateBlockSettings.lastCall.args;

    if (!isRecord(saved) || typeof saved[field] !== 'string') {
        throw new Error(`Expected ${field} legacy Slate JSON`);
    }

    const parsed: unknown = JSON.parse(saved[field]);

    if (!Array.isArray(parsed) || !isRecord(parsed[0])) {
        throw new Error('Expected a legacy Slate document');
    }

    expect(parsed[0].type).toBe(blockType);
    expect(textOf(parsed)).toContain(text);
};

const renderEditing = (blockSettings: EditableBlockSettings = {}) =>
    renderAssetKitBlock({
        editorState: true,
        blockAssets: TWO_ASSETS,
        blockSettings,
    });

describe('AssetKit Block rich text editor', () => {
    beforeEach(() => {
        stubIntersectingObserver();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render rte-content-html for the title, description, and download button without an editor', () => {
        const { unmount } = renderAssetKitBlock({
            blockSettings: { title: TITLE_DUMMY, description: DESCRIPTION_DUMMY },
            blockAssets: TWO_ASSETS,
        });

        expect(within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(
            'test'
        );
        expect(
            within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent('Launch notes');
        expect(
            within(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent(DEFAULT_BUTTON_LABEL);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();

        unmount();
        renderAssetKitBlock({
            blockSettings: { title: TITLE_DUMMY, description: DESCRIPTION_DUMMY, buttonText: BUTTON_TEXT_DUMMY },
            blockAssets: TWO_ASSETS,
        });

        expect(
            within(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent('Get the kit');
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should hide empty title and description content in view mode', () => {
        renderAssetKitBlock({
            blockSettings: { title: '', description: '' },
            blockAssets: TWO_ASSETS,
        });

        expect(
            within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).queryByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).not.toBeInTheDocument();
        expect(
            within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).queryByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).not.toBeInTheDocument();
        expect(
            within(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent(DEFAULT_BUTTON_LABEL);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should mount an editor for the title, description, and download button when editing', async () => {
        renderEditing({ title: '', description: '' });

        expect(await screen.findAllByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveLength(3);

        const title = await findEditable(BLOCK_TITLE_TEST_ID);
        const description = await findEditable(BLOCK_DESCRIPTION_TEST_ID);
        const button = await findEditable(DOWNLOAD_BTN_TEST_ID);

        expect(title).toHaveAttribute('aria-placeholder', TITLE_PLACEHOLDER);
        expect(description).toHaveAttribute('aria-placeholder', DESCRIPTION_PLACEHOLDER);
        expect(title.querySelector('[data-placeholder]')).toHaveAttribute('data-placeholder', TITLE_PLACEHOLDER);
        expect(description.querySelector('[data-placeholder]')).toHaveAttribute(
            'data-placeholder',
            DESCRIPTION_PLACEHOLDER
        );
        expect(button.querySelector('p')).toHaveTextContent(DEFAULT_BUTTON_LABEL);
        expect(screen.queryByTestId(RTE_CONTENT_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should name the title, description, and download button label editors when editing', async () => {
        renderEditing({ title: '', description: '' });

        expect(await findEditable(BLOCK_TITLE_TEST_ID)).toHaveAccessibleName(TITLE_LABEL);
        expect(await findEditable(BLOCK_DESCRIPTION_TEST_ID)).toHaveAccessibleName(DESCRIPTION_LABEL);
        expect(await findEditable(DOWNLOAD_BTN_TEST_ID)).toHaveAccessibleName(BUTTON_TEXT_LABEL);
    });

    it('should edit the download button as a paragraph without a toolbar, slash menu, or bold', async () => {
        renderEditing({ buttonText: BUTTON_TEXT_DUMMY });
        const button = screen.getByTestId(DOWNLOAD_BTN_TEST_ID);

        expect(button).toHaveClass(...BUTTON_TEXT_INHERIT_CLASSES);

        const editable = await findEditable(DOWNLOAD_BTN_TEST_ID);
        const paragraph = requireElement(editable.querySelector('p'), 'Expected the button label to be a paragraph');

        expect(paragraph).toHaveTextContent('Get the kit');

        editable.focus();
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();

        await selectTextBlock(editable);
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();

        pressBold(editable, 'ctrlKey');
        pressBold(editable, 'metaKey');
        await act(async () => {
            await new Promise((resolve) => {
                setTimeout(resolve, EDIT_SETTLE_MS);
            });
        });

        expect(editable.querySelector('strong, b')).not.toBeInTheDocument();
        expect(paragraph).toHaveTextContent('Get the kit');

        await typeSlash(editable);

        expect(editable).toHaveTextContent('/');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(document.querySelector('.rte-slashMenu__popup')).not.toBeInTheDocument();
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('should keep an emptied download button label empty while the author keeps typing', async () => {
        renderEditing({ buttonText: BUTTON_TEXT_DUMMY });
        const editable = await findEditable(DOWNLOAD_BTN_TEST_ID);

        await selectTextBlock(editable);
        await userEvent.keyboard('{Backspace}');
        await act(async () => {
            await new Promise((resolve) => {
                setTimeout(resolve, TEXT_CHANGE_PAUSE_MS);
            });
        });

        expect(editable.textContent).toBe('');

        await userEvent.type(editable, BUTTON_TEXT_TYPED);

        expect(editable.textContent).toBe(BUTTON_TEXT_TYPED);
    });

    it('should show the default download button label in edit mode when the stored label is empty', async () => {
        renderEditing({ buttonText: EMPTY_BUTTON_TEXT_DUMMY });

        expect(await findEditable(DOWNLOAD_BTN_TEST_ID)).toHaveTextContent(DEFAULT_BUTTON_LABEL);
    });

    it('should show the default download button label in view mode when the stored label is empty', () => {
        renderAssetKitBlock({
            blockSettings: { buttonText: EMPTY_BUTTON_TEXT_DUMMY },
            blockAssets: TWO_ASSETS,
        });

        expect(
            within(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent(DEFAULT_BUTTON_LABEL);
    });

    it('should show the stored label in the editor when switching from view mode back to edit mode', async () => {
        const editBridge = getAppBridgeBlockStub({
            editorState: true,
            blockSettings: { buttonText: BUTTON_TEXT_DUMMY },
            blockAssets: TWO_ASSETS,
        });
        const { rerender } = render(<AssetKitBlock appBridge={editBridge} />);

        await findEditable(DOWNLOAD_BTN_TEST_ID);

        const viewBridge = getAppBridgeBlockStub({
            blockSettings: { buttonText: BUTTON_TEXT_TYPED_DUMMY },
            blockAssets: TWO_ASSETS,
        });
        rerender(<AssetKitBlock appBridge={viewBridge} />);

        expect(
            within(screen.getByTestId(DOWNLOAD_BTN_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent(BUTTON_TEXT_TYPED);

        const reEditBridge = getAppBridgeBlockStub({
            editorState: true,
            blockSettings: { buttonText: BUTTON_TEXT_TYPED_DUMMY },
            blockAssets: TWO_ASSETS,
        });
        rerender(<AssetKitBlock appBridge={reEditBridge} />);

        expect(await findEditable(DOWNLOAD_BTN_TEST_ID)).toHaveTextContent(BUTTON_TEXT_TYPED);
    });

    it.each([
        ['title', BLOCK_TITLE_TEST_ID, { title: TITLE_DUMMY }, 'heading3'],
        ['description', BLOCK_DESCRIPTION_TEST_ID, { description: DESCRIPTION_DUMMY }, 'p'],
        ['buttonText', DOWNLOAD_BTN_TEST_ID, { buttonText: BUTTON_TEXT_DUMMY }, 'p'],
    ] as const)(
        'should save legacy Slate JSON for %s when the editor blurs',
        async (field, regionTestId, blockSettings, blockType) => {
            const { appBridge } = renderEditing(blockSettings);
            const editable = await findEditable(regionTestId);

            appBridge.updateBlockSettings.resetHistory();
            await editEditable(editable, EDITED_MARK);

            expect(appBridge.updateBlockSettings.called).toBe(false);

            await blurEditor(editable);

            await waitFor(() => {
                expectLegacyFieldSave(appBridge, field, EDITED_MARK, blockType);
            });
        }
    );

    it('should rewrite typed dashes in the title like the legacy autoformat', async () => {
        renderEditing({ title: '' });
        const editable = await findEditable(BLOCK_TITLE_TEST_ID);

        await userEvent.type(editable, TYPED_DASHES_TEXT);

        expect(editable.textContent).toBe(REWRITTEN_DASHES_TEXT);
    });

    it('should offer no text alignment in the title toolbar', async () => {
        renderEditing({ title: TITLE_DUMMY, description: DESCRIPTION_DUMMY });

        await selectTextBlock(await findEditable(BLOCK_TITLE_TEST_ID));

        const toolbar = await screen.findByRole('toolbar');

        expect(within(toolbar).queryByRole('radiogroup', { name: ALIGNMENT_GROUP_NAME })).not.toBeInTheDocument();
    });

    it('should offer text alignment in the description toolbar', async () => {
        renderEditing({ title: TITLE_DUMMY, description: DESCRIPTION_DUMMY });

        await selectTextBlock(await findEditable(BLOCK_DESCRIPTION_TEST_ID));

        const toolbar = await screen.findByRole('toolbar');

        expect(within(toolbar).getByRole('radiogroup', { name: ALIGNMENT_GROUP_NAME })).toBeInTheDocument();
    });

    it('should keep all text of a stored list title when the author types', async () => {
        const { appBridge } = renderEditing({ title: LIST_TITLE_DUMMY });
        const editable = await findEditable(BLOCK_TITLE_TEST_ID);

        await userEvent.type(editable, TYPED_TITLE_TEXT);
        await blurEditor(editable);

        await waitFor(() => {
            expect(appBridge.updateBlockSettings.called).toBe(true);

            const [saved] = appBridge.updateBlockSettings.lastCall.args;

            if (!isRecord(saved) || typeof saved.title !== 'string') {
                throw new Error('Expected a saved title');
            }

            const savedText = textOf(JSON.parse(saved.title));

            expect(savedText).toContain(LIST_TITLE_TEXT);
            expect(savedText).toContain(TYPED_TITLE_TEXT);
        });
        expect(editable.textContent).toContain(LIST_TITLE_TEXT);
    });

    it('should switch off the size container of the download button label', async () => {
        renderEditing({ buttonText: BUTTON_TEXT_DUMMY });
        const button = screen.getByTestId(DOWNLOAD_BTN_TEST_ID);

        expect(button).toHaveClass(BUTTON_LABEL_CONTAINER_CLASS);
        expect(button.querySelector(BUTTON_LABEL_CONTAINER_SELECTOR)).toBeInTheDocument();
    });
});
