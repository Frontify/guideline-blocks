/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock, type Asset, useBlockAssets } from '@frontify/app-bridge';
import { type ReactNode, createContext, useMemo } from 'react';

type AssetsProviderProps = {
    appBridge: AppBridgeBlock;
    children: ReactNode;
};

type AssetsContext = {
    blockAssets?: Record<string, Asset[]>;
    addAssetIdsToKey?: (key: string, assetIds: number[]) => Promise<void>;
    deleteAssetIdsFromKey?: (key: string, assetIds: number[]) => Promise<void>;
    updateAssetIdsFromKey?: (key: string, assetIds: number[]) => Promise<void>;
};

export const AssetsContext = createContext<AssetsContext>({});
AssetsContext.displayName = 'AssetsContext';

export const AssetsProvider = ({ appBridge, children }: AssetsProviderProps) => {
    const { blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey } = useBlockAssets(appBridge);
    const value = useMemo(
        () => ({ blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey }),
        [blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey]
    );

    return <AssetsContext.Provider value={value}>{children}</AssetsContext.Provider>;
};
