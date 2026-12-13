/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FigmaBlock } from './FigmaBlock';
import { ASSET_ID } from './settings';
import { BlockPreview, HeightChoices } from './types';

import type * as GuidelineBlocksShared from '@frontify/guideline-blocks-shared';

const MAIN_BLOCK_TEST_ID = 'figma-block';
const EMPTY_BLOCK_TEST_ID = 'figma-empty-block';
const IMAGE_PREVIEW_TEST_ID = 'figma-image-preview';
const LIVE_PREVIEW_TEST_ID = 'figma-live-preview';
const FULL_SCREEN_TEST_ID = 'figma-full-screen';
const CONTAINER_WIDTH = 400;

vi.mock('@frontify/guideline-blocks-shared', async (importOriginal) => ({
    ...(await importOriginal<typeof GuidelineBlocksShared>()),
    useImageContainer: () => ({ containerWidth: CONTAINER_WIDTH, setContainerRef: vi.fn() }),
}));

describe('Figma Block', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renders a Figma block', () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock);

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(MAIN_BLOCK_TEST_ID)).toBeInTheDocument();
    });

    it('renders a Figma empty block on edit', () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, { editorState: true });

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(EMPTY_BLOCK_TEST_ID)).toBeInTheDocument();
    });

    it('triggers openAssetChooser mock', async () => {
        const [FigmaBlockWithStubs, appBridge] = withAppBridgeBlockStubs(FigmaBlock, { editorState: true });
        const dispatchSpy = vi.spyOn(appBridge, 'dispatch');
        const user = userEvent.setup();

        render(<FigmaBlockWithStubs />);

        await user.click(screen.getByTestId(EMPTY_BLOCK_TEST_ID));

        expect(dispatchSpy).toHaveBeenCalledWith({
            name: 'openAssetChooser',
            payload: {
                selectedValueId: undefined,
                projectTypes: ['Workspace'],
                objectTypes: ['URL'],
                urlContains: 'https://www.figma',
            },
        });
    });

    it('renders a Figma image preview', () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://picsum.photos/200/200' }],
            },
            editorState: true,
        });

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(IMAGE_PREVIEW_TEST_ID)).toBeInTheDocument();
    });

    it('should load the Figma image preview lazily in the size the block is displayed at', () => {
        vi.stubGlobal('devicePixelRatio', 2);
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [
                    {
                        ...AssetDummy.with(345),
                        externalUrl: 'https://picsum.photos/200/200',
                        previewUrl: 'https://preview.url/frame?width={width}',
                    },
                ],
            },
            blockSettings: { hasLimitedOptions: true },
        });

        render(<FigmaBlockWithStubs />);

        const image = within(screen.getByTestId(IMAGE_PREVIEW_TEST_ID)).getByRole('img');
        expect(image).toHaveAttribute('src', 'https://preview.url/frame?width=800&format=webp&quality=75');
        expect(image).toHaveAttribute('loading', 'lazy');
    });

    it('renders a Figma Live iframe preview', () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://picsum.photos/200/200' }],
            },
            blockSettings: { figmaPreviewId: BlockPreview.Live },
            editorState: true,
        });

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toBeInTheDocument();
    });

    it('should only load the Figma Live iframe once it gets near the viewport', () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://picsum.photos/200/200' }],
            },
            blockSettings: { figmaPreviewId: BlockPreview.Live },
        });

        render(<FigmaBlockWithStubs />);

        expect(within(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).getByTitle('figma-iframe')).toHaveAttribute(
            'loading',
            'lazy'
        );
    });

    it('should use the mobile height on the first render on a phone', () => {
        vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://picsum.photos/200/200' }],
            },
            blockSettings: { figmaPreviewId: BlockPreview.Live, heightChoice: HeightChoices.Small },
        });

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toHaveStyle({ height: '200px' });
    });

    it('should switch to the mobile height when the window narrows to a phone width', () => {
        const mediaQuery = Object.assign(new EventTarget(), { matches: false });
        vi.stubGlobal('matchMedia', () => mediaQuery);
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://picsum.photos/200/200' }],
            },
            blockSettings: { figmaPreviewId: BlockPreview.Live, heightChoice: HeightChoices.Small },
        });

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toHaveStyle({ height: '400px' });

        act(() => {
            mediaQuery.matches = true;
            mediaQuery.dispatchEvent(new Event('change'));
        });

        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toHaveStyle({ height: '200px' });
    });

    it('toggles Figma Live preview Full screen', async () => {
        const [FigmaBlockWithStubs] = withAppBridgeBlockStubs(FigmaBlock, {
            blockAssets: {
                [ASSET_ID]: [{ ...AssetDummy.with(345), externalUrl: 'https://example.invalid' }],
            },
            blockSettings: { figmaPreviewId: BlockPreview.Live, allowFullScreen: true },
            editorState: true,
        });
        const user = userEvent.setup();

        render(<FigmaBlockWithStubs />);

        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toBeInTheDocument();

        await user.click(within(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).getByRole('button'));

        expect(screen.getByTestId(FULL_SCREEN_TEST_ID)).toBeInTheDocument();

        await user.click(within(screen.getByTestId(FULL_SCREEN_TEST_ID)).getByRole('button'));

        expect(screen.queryByTestId(FULL_SCREEN_TEST_ID)).not.toBeInTheDocument();
        expect(screen.getByTestId(LIVE_PREVIEW_TEST_ID)).toBeInTheDocument();
    });
});
