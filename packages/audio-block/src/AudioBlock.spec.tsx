/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { Security, TextStyles, convertToRteValue } from '@frontify/guideline-blocks-settings';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AudioBlock } from './AudioBlock';
import { ATTACHMENTS_ASSET_ID, AUDIO_ID } from './settings';
import { TextPosition } from './types';

const AUDIO_BLOCK_TEST_ID = 'audio-block';
const AUDIO_TAG_TEST_ID = 'audio-block-audio-tag';
const UPLOAD_PLACEHOLDER_TEST_ID = 'block-inject-button';
const BLOCK_TITLE_TEST_ID = 'block-title';
const BLOCK_DESCRIPTION_TEST_ID = 'block-description';
const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const DOWNLOAD_BUTTON_TEST_ID = 'download-button';
const ATTACHMENTS_TRIGGER_TEST_ID = 'attachments-flyout-button';
const VIEW_MODE_ADDONS_TEST_ID = 'view-mode-addons';
const BLOCK_WRAPPER_TEST_ID = 'block-item-wrapper';
const BLOCK_WRAPPER_TOOLBAR_TEST_ID = 'block-item-wrapper-toolbar';
const UPLOAD_MENU_TEST_ID = 'fondue-dropdown-subtrigger';

const Title = convertToRteValue(TextStyles.imageTitle, 'Audio Title');
const Description = convertToRteValue(TextStyles.imageCaption, 'Audio Description');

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

const renderAudioBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [AudioBlockWithStubs, appBridge] = withAppBridgeBlockStubs(AudioBlock, appBridgeProps);
    const utils = render(<AudioBlockWithStubs />);
    return { ...utils, appBridge };
};

const getContentEditable = async (containerTestId: string) => {
    const editor = await within(screen.getByTestId(containerTestId)).findByTestId(RICH_TEXT_EDITOR_TEST_ID);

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

const legacySlateValue = (style: TextStyles, text: string) => JSON.stringify([{ type: style, children: [{ text }] }]);

const expectLegacySlateSave = (
    appBridge: ReturnType<typeof renderAudioBlock>['appBridge'],
    field: 'title' | 'description',
    style: TextStyles,
    text: string
) => {
    expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
    expect(appBridge.updateBlockSettings.lastCall.args).toEqual([{ [field]: legacySlateValue(style, text) }]);
};

describe('Audio Block', () => {
    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', IntersectingObserver);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render an empty audio block in view mode', () => {
        renderAudioBlock();

        expect(screen.getByTestId(AUDIO_BLOCK_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(UPLOAD_PLACEHOLDER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render an empty audio block in edit mode', () => {
        renderAudioBlock({ editorState: true });

        expect(screen.getByTestId(AUDIO_BLOCK_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(UPLOAD_PLACEHOLDER_TEST_ID)).toBeInTheDocument();
    });

    it('should render an audio block with an audio asset in view mode', () => {
        renderAudioBlock({ blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] } });

        expect(screen.getByTestId(AUDIO_TAG_TEST_ID)).toBeInTheDocument();
    });

    it('should render an audio block with an audio asset in edit mode', () => {
        renderAudioBlock({ editorState: true, blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] } });

        expect(screen.getByTestId(AUDIO_TAG_TEST_ID)).toBeInTheDocument();
    });

    it('should render an audio block with an audio asset in view mode with title', async () => {
        renderAudioBlock({
            blockSettings: { title: Title },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        const titleHtml = await within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID);

        expect(titleHtml).toHaveTextContent('Audio Title');
        expect(titleHtml.querySelector('[data-text-style="imageTitle"]')).toBeInTheDocument();
        expect(
            within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).queryByTestId(RICH_TEXT_EDITOR_TEST_ID)
        ).not.toBeInTheDocument();
    });

    it('should render an audio block with an audio asset in view mode with description', async () => {
        renderAudioBlock({
            blockSettings: { description: Description },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        const descriptionHtml = await within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).findByTestId(
            RTE_CONTENT_HTML_TEST_ID
        );

        expect(descriptionHtml).toHaveTextContent('Audio Description');
        expect(descriptionHtml.querySelector('[data-text-style="imageCaption"]')).toBeInTheDocument();
        expect(
            within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).queryByTestId(RICH_TEXT_EDITOR_TEST_ID)
        ).not.toBeInTheDocument();
    });

    it('should render an audio block with an audio asset in view mode with title and description', async () => {
        renderAudioBlock({
            blockSettings: { title: Title, description: Description },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        expect(
            await within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toBeInTheDocument();
        expect(
            await within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toBeInTheDocument();
    });

    it('should render the text above the audio when text position is above', () => {
        renderAudioBlock({
            blockSettings: { positioning: TextPosition.Above },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        expect(screen.getByTestId(AUDIO_BLOCK_TEST_ID)).toHaveClass('tw-flex-col-reverse');
    });

    it('should render the text below the audio when text position is below', () => {
        renderAudioBlock({
            blockSettings: { positioning: TextPosition.Below },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        const block = screen.getByTestId(AUDIO_BLOCK_TEST_ID);
        expect(block).toHaveClass('tw-flex-col');
        expect(block).not.toHaveClass('tw-flex-col-reverse');
    });

    it('should render the download button when the security settings allow it', () => {
        renderAudioBlock({
            blockSettings: { security: Security.Custom, downloadable: true },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        expect(screen.getByTestId(DOWNLOAD_BUTTON_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the download button when the security settings do not allow it', () => {
        renderAudioBlock({
            blockSettings: { security: Security.Custom, downloadable: false },
            blockAssets: { [AUDIO_ID]: [AssetDummy.with(312)] },
        });

        expect(screen.queryByTestId(DOWNLOAD_BUTTON_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the attachment button in view mode', () => {
        const asset = AssetDummy.with(312);
        renderAudioBlock({ blockAssets: { [ATTACHMENTS_ASSET_ID]: [asset, asset], [AUDIO_ID]: [asset] } });

        const triggers = screen.getAllByTestId(ATTACHMENTS_TRIGGER_TEST_ID);
        expect(triggers).toHaveLength(1);
        expect(triggers[0]).toHaveTextContent('2');
    });

    it('should not render the block wrapper and toolbar in view mode', () => {
        const asset = AssetDummy.with(312);
        renderAudioBlock({ blockAssets: { [ATTACHMENTS_ASSET_ID]: [asset, asset], [AUDIO_ID]: [asset] } });

        expect(screen.queryByTestId(BLOCK_WRAPPER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the attachment toolbar button in edit mode', () => {
        const asset = AssetDummy.with(312);
        renderAudioBlock({
            editorState: true,
            blockAssets: { [ATTACHMENTS_ASSET_ID]: [asset, asset], [AUDIO_ID]: [asset] },
        });

        const triggers = screen.getAllByTestId(ATTACHMENTS_TRIGGER_TEST_ID);
        expect(triggers).toHaveLength(1);
        expect(triggers[0]).toHaveTextContent('2');
        // TODO(vitest-migration): the "not visible until hover" check dropped — BlockItemWrapper hides its toolbar with Tailwind opacity classes, which happy-dom doesn't compute.
        expect(within(screen.getByTestId(BLOCK_WRAPPER_TOOLBAR_TEST_ID)).getByTestId(ATTACHMENTS_TRIGGER_TEST_ID)).toBe(
            triggers[0]
        );
    });

    it('should not render the download and attachment buttons in edit mode', () => {
        const asset = AssetDummy.with(312);
        renderAudioBlock({
            editorState: true,
            blockAssets: { [ATTACHMENTS_ASSET_ID]: [asset, asset], [AUDIO_ID]: [asset] },
        });

        expect(screen.queryByTestId(VIEW_MODE_ADDONS_TEST_ID)).not.toBeInTheDocument();
    });

    it('should mount a rich text editor for the title and the description in edit mode', async () => {
        renderAudioBlock({ editorState: true });

        expect(
            await within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).findByTestId(RICH_TEXT_EDITOR_TEST_ID)
        ).toBeInTheDocument();
        expect(
            await within(screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID)).findByTestId(RICH_TEXT_EDITOR_TEST_ID)
        ).toBeInTheDocument();
    });

    it('should keep an image caption description editable', async () => {
        renderAudioBlock({
            editorState: true,
            blockSettings: { description: Description },
        });

        const description = screen.getByTestId(BLOCK_DESCRIPTION_TEST_ID);
        expect(await within(description).findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
        expect(within(description).queryByTestId(RTE_CONTENT_HTML_TEST_ID)).not.toBeInTheDocument();

        const caption = getTextStyleElement(
            await getContentEditable(BLOCK_DESCRIPTION_TEST_ID),
            TextStyles.imageCaption
        );
        await userEvent.type(caption, ' edited');

        await waitFor(() => {
            expect(caption).toHaveTextContent('Audio Description edited');
        });
    });

    it('should not save while typing and should save legacy Slate JSON on blur', async () => {
        const { appBridge } = renderAudioBlock({ editorState: true });
        const caption = getTextStyleElement(
            await getContentEditable(BLOCK_DESCRIPTION_TEST_ID),
            TextStyles.imageCaption
        );

        await userEvent.type(caption, 'A caption');

        expect(appBridge.updateBlockSettings.called).toBe(false);

        await userEvent.tab();

        await waitFor(() => {
            expectLegacySlateSave(appBridge, 'description', TextStyles.imageCaption, 'A caption');
        });
    });

    it('should save legacy Slate JSON on unmount when the description is dirty', async () => {
        const { appBridge, unmount } = renderAudioBlock({ editorState: true });
        const caption = getTextStyleElement(
            await getContentEditable(BLOCK_DESCRIPTION_TEST_ID),
            TextStyles.imageCaption
        );

        await userEvent.type(caption, 'A caption');

        expect(appBridge.updateBlockSettings.called).toBe(false);

        unmount();

        expectLegacySlateSave(appBridge, 'description', TextStyles.imageCaption, 'A caption');
    });

    it('should offer image title and image caption commands in the description editor', async () => {
        renderAudioBlock({
            editorState: true,
            blockSettings: { description: convertToRteValue(TextStyles.p) },
        });

        const description = await getContentEditable(BLOCK_DESCRIPTION_TEST_ID);
        await userEvent.type(description, '/');

        expect(await screen.findByRole('option', { name: 'Image title' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Image caption' })).toBeInTheDocument();
    });

    it('should add the file name to the title when the title is empty', async () => {
        const { appBridge } = renderAudioBlock({ editorState: true });
        const previousTitleEditor = await within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).findByTestId(
            RICH_TEXT_EDITOR_TEST_ID
        );

        await userEvent.click(screen.getByTestId(UPLOAD_PLACEHOLDER_TEST_ID));
        const uploadMenuItems = await screen.findAllByTestId(UPLOAD_MENU_TEST_ID);
        await userEvent.click(uploadMenuItems[1]);

        await waitFor(() => {
            const nextTitleEditor = within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).getByTestId(
                RICH_TEXT_EDITOR_TEST_ID
            );
            expect(nextTitleEditor).not.toBe(previousTitleEditor);
            expect(nextTitleEditor).toHaveTextContent('A title');
        });
        expect(
            within(screen.getByTestId(BLOCK_TITLE_TEST_ID)).queryByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).not.toBeInTheDocument();
        expect(
            appBridge.updateBlockSettings.calledWith({ title: convertToRteValue(TextStyles.imageTitle, 'A title') })
        ).toBe(true);
    });

    it('should not add the file name to the title when the title is not empty', async () => {
        renderAudioBlock({ editorState: true, blockSettings: { title: Title } });

        await userEvent.click(screen.getByTestId(UPLOAD_PLACEHOLDER_TEST_ID));
        const uploadMenuItems = await screen.findAllByTestId(UPLOAD_MENU_TEST_ID);
        await userEvent.click(uploadMenuItems[1]);

        await waitFor(() => {
            expect(screen.getByTestId(AUDIO_TAG_TEST_ID)).toBeInTheDocument();
        });
        expect(screen.getByTestId(BLOCK_TITLE_TEST_ID)).toHaveTextContent('Audio Title');
        expect(screen.getByTestId(BLOCK_TITLE_TEST_ID)).not.toHaveTextContent('A title');
    });
});
