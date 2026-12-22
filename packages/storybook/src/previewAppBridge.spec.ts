/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Asset, openAssetChooser, useBlockAssets } from '@frontify/app-bridge';
import { AssetDummy, getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AssetFixture } from './fixtures';
import { preparePreviewAppBridge } from './previewAppBridge';

const KEY = 'image';
const PLACEHOLDER_URL = 'https://preview.url';

const getPreviewAppBridge = (blockAssets: Record<string, Asset[]> = { [KEY]: [AssetFixture.image(1, 1)] }) => {
    const appBridge = getAppBridgeBlockStub({ blockAssets });
    preparePreviewAppBridge(appBridge);
    return appBridge;
};

describe('preparePreviewAppBridge', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should return the same assets object while the assets are unchanged', () => {
        const appBridge = getPreviewAppBridge();

        const first = appBridge.context('assets').get();

        expect(appBridge.context('assets').get()).toBe(first);
    });

    it('should return a new assets object after the assets changed', async () => {
        const appBridge = getPreviewAppBridge();
        const before = appBridge.context('assets').get();

        await appBridge.addAssetIdsToBlockAssetKey(KEY, [42]);
        const after = appBridge.context('assets').get();

        expect(after).not.toBe(before);
        expect(after?.[KEY].map((asset) => asset.id)).toEqual([1, 42]);
        expect(appBridge.context('assets').get()).toBe(after);
    });

    it('should hand subscribers the same object that get returns', async () => {
        const appBridge = getPreviewAppBridge();
        const listener = vi.fn();
        appBridge.context('assets').subscribe(listener);

        await appBridge.addAssetIdsToBlockAssetKey(KEY, [42]);

        expect(listener).toHaveBeenCalledOnce();
        expect(listener.mock.calls[0][0]).toBe(appBridge.context('assets').get());
    });

    it('should swap placeholder assets for ones that load', async () => {
        const appBridge = getPreviewAppBridge({ [KEY]: [AssetDummy.with(7)] });

        expect(appBridge.context('assets').get()?.[KEY][0]).toEqual(AssetFixture.photo(7));

        await appBridge.addAssetIdsToBlockAssetKey(KEY, [8]);
        const previewUrls = appBridge
            .context('assets')
            .get()
            ?.[KEY].map((asset) => asset.previewUrl);

        expect(previewUrls).toHaveLength(2);
        expect(previewUrls).not.toContain(PLACEHOLDER_URL);
    });

    it('should swap a placeholder for the asset the chooser handed out, also when it was read before', async () => {
        vi.useFakeTimers();
        const appBridge = getPreviewAppBridge({ [KEY]: [AssetDummy.with(9000)] });
        const before = appBridge.context('assets').get();
        const onAssetsChosen = vi.fn();
        appBridge.subscribe('assetsChosen', onAssetsChosen);

        await appBridge.dispatch(openAssetChooser({}));
        vi.runAllTimers();
        const chosenAsset = (onAssetsChosen.mock.calls[0][0] as { assets: Asset[] }).assets[0];
        const after = appBridge.context('assets').get();

        expect(chosenAsset.id).toBe(9000);
        expect(after).not.toBe(before);
        expect(after?.[KEY][0]).toBe(chosenAsset);
        expect(appBridge.context('assets').get()).toBe(after);
    });

    it('should let useBlockAssets render and follow asset changes', async () => {
        const appBridge = getPreviewAppBridge();

        const { result } = renderHook(() => useBlockAssets(appBridge));
        expect(result.current.blockAssets[KEY].map((asset) => asset.id)).toEqual([1]);

        await act(() => result.current.addAssetIdsToKey(KEY, [42]));

        expect(result.current.blockAssets[KEY].map((asset) => asset.id)).toEqual([1, 42]);
        expect(result.current.blockAssets[KEY][1].previewUrl).not.toBe(PLACEHOLDER_URL);
    });
});
