/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DndContext, type DragEndEvent, DragOverlay, closestCenter } from '@dnd-kit/core';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';
import {
    type Asset,
    AssetChooserObjectType,
    FileExtensionSets,
    useAssetChooser,
    useAssetViewer,
    useBlockAssets,
    useBlockSettings,
    useEditorState,
} from '@frontify/app-bridge';
import { type BlockProps, gutterSpacingStyleMap, useBlockPrivacySettings } from '@frontify/guideline-blocks-settings';
import { generateRandomId, StyleProvider, useDndSensors } from '@frontify/guideline-blocks-shared';
import { useCallback, useEffect, useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { Grid, Item, SortableItem } from './components/';
import { getThumbnailStyles } from './helper';
import { type Settings, type Thumbnail, type ThumbnailPatch } from './types';

const needsPlaceholder = (items: Thumbnail[], blockAssets: Record<string, Asset[]>) => {
    const lastItem = items[items.length - 1];
    return !lastItem || !!lastItem.title || !!lastItem.description || !!blockAssets[lastItem.id]?.[0];
};

const withPlaceholder = (items: Thumbnail[], blockAssets: Record<string, Asset[]>) => {
    if (!needsPlaceholder(items, blockAssets)) {
        return items;
    }

    return [...items, { id: generateRandomId() }];
};

export const ThumbnailGridBlock = ({ appBridge }: BlockProps) => {
    const isEditing = useEditorState(appBridge);
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const [itemsState, setItemsState] = useState(blockSettings.items ?? []);
    const [draggedItem, setDraggedItem] = useState<Thumbnail | undefined>(undefined);
    const { blockAssets, updateAssetIdsFromKey, deleteAssetIdsFromKey } = useBlockAssets(appBridge);
    const isMountedRef = useRef(true);
    const latestStateRef = useRef({ items: itemsState, blockAssets, isEditing });
    const [uploadingItemIds, setUploadingItemIds] = useState<Record<string, string[]>>({});
    const { assetViewerEnabled: isAssetViewerEnabled } = useBlockPrivacySettings(appBridge, {
        assetViewerId: 'assetViewerEnabled',
    });
    const { open: openAssetInAssetViewer } = useAssetViewer(appBridge);
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);

    const addNewItemsIfNeeded = (assetsToAdd: Asset[] | FileList) => {
        const [, ...newAssets] = Array.from(assetsToAdd as Asset[]);
        const newItemsToAdd: Thumbnail[] = (newAssets || []).map((asset) => ({
            id: generateRandomId(),
            altText: asset.title || asset.fileName,
        }));
        addItems(newItemsToAdd);

        return newItemsToAdd;
    };

    const onAssetsSelected = async (selectedAssets: Asset[], itemId: string) => {
        if (selectedAssets.length === 0) {
            return;
        }
        const newItemsToAdd = addNewItemsIfNeeded(selectedAssets);
        const uploadingIdsForItem = [itemId, ...newItemsToAdd.map((item) => item.id)];
        setUploadingItemIds((previous) => ({ ...previous, [itemId]: uploadingIdsForItem }));
        const updateAssetIdPromises = uploadingIdsForItem.map((uploadingItemId, i) =>
            updateAssetIdsFromKey(uploadingItemId, [selectedAssets[i].id])
        );
        await Promise.all(updateAssetIdPromises);
        setItemsState((prev) =>
            prev.map((item) =>
                item.id === itemId ? { ...item, altText: selectedAssets[0].title || selectedAssets[0].fileName } : item
            )
        );
        setUploadingItemIds((previous) => ({ ...previous, [itemId]: [] }));
    };

    const onOpenAssetChooser = (itemId: string) => {
        openAssetChooser(
            (assets) => {
                // oxlint-disable-next-line typescript/no-floating-promises
                onAssetsSelected(assets, itemId);
                closeAssetChooser();
            },
            {
                multiSelection: true,
                selectedValueId: blockAssets[itemId]?.[0]?.id,
                objectTypes: [AssetChooserObjectType.ImageVideo],
                extensions: FileExtensionSets.Images,
            }
        );
    };

    const onFilesSelected = (files: FileList, itemId: string) => {
        if (files.length > 0) {
            const newItemsToAdd = addNewItemsIfNeeded(files);
            setUploadingItemIds((previous) => ({
                ...previous,
                [itemId]: [itemId, ...newItemsToAdd.map((item) => item.id)],
            }));
        }
    };

    const onFilesUploaded = async (uploadedAssets: Asset[], itemId: string) => {
        if (!uploadingItemIds[itemId]) {
            return;
        }
        if (uploadedAssets.length === 0) {
            setUploadingItemIds((previous) => ({ ...previous, [itemId]: [] }));
            return;
        }

        const updateAssetIdPromises = uploadingItemIds[itemId].map((uploadingItemId, i) =>
            uploadedAssets[i] ? updateAssetIdsFromKey(uploadingItemId, [uploadedAssets[i].id]) : Promise.resolve()
        );
        await Promise.all(updateAssetIdPromises);
        setItemsState((prev) =>
            prev.map((item) =>
                item.id === itemId ? { ...item, altText: uploadedAssets[0].title || uploadedAssets[0].fileName } : item
            )
        );
        setUploadingItemIds((previous) => ({ ...previous, [itemId]: [] }));
    };

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        latestStateRef.current = { items: itemsState, blockAssets, isEditing };
    }, [blockAssets, isEditing, itemsState]);

    useEffect(() => {
        if (blockSettings.items !== itemsState && isEditing && !needsPlaceholder(itemsState, blockAssets)) {
            // oxlint-disable-next-line typescript/no-floating-promises
            setBlockSettings({ items: itemsState });
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [itemsState]);

    // Functional updates keep these callbacks stable, so editing one item doesn't re-render every item's editors.
    const addItems = useCallback((items: Thumbnail[]) => {
        setItemsState((prev) => [...prev, ...items]);
    }, []);

    const updateItems = useCallback(
        (updatedItems: ThumbnailPatch[]) => {
            const mergePatch = (item: Thumbnail) => {
                const patch = updatedItems.find((updatedItem) => updatedItem.id === item.id);

                if (!patch) {
                    return item;
                }

                return { ...item, ...patch };
            };

            if (!isMountedRef.current) {
                if (!latestStateRef.current.isEditing) {
                    return;
                }

                const nextItems = withPlaceholder(
                    latestStateRef.current.items.map(mergePatch),
                    latestStateRef.current.blockAssets
                );

                latestStateRef.current.items = nextItems;
                // oxlint-disable-next-line typescript/no-floating-promises
                setBlockSettings({ items: nextItems });
                return;
            }

            setItemsState((prev) => prev.map(mergePatch));
        },
        [setBlockSettings]
    );

    const updateItem = useCallback(
        (item: ThumbnailPatch) => {
            updateItems([item]);
        },
        [updateItems]
    );

    const onRemoveItem = async (itemId: string) => {
        if ((blockAssets[itemId] || []).length > 0) {
            await deleteAssetIdsFromKey(
                itemId,
                blockAssets[itemId].map((asset) => asset.id)
            );
        }
        setUploadingItemIds((previous) => ({ ...previous, [itemId]: [] }));
        setItemsState((prev) => prev.filter((item) => item.id !== itemId));
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = itemsState.findIndex((i) => i.id === active.id);
            const newIndex = itemsState.findIndex((i) => i.id === over.id);
            const sortedItems = arrayMove(itemsState, oldIndex, newIndex);
            setItemsState(sortedItems);
            setDraggedItem(undefined);
        }
    };
    const handleDragStart = (event: DragEndEvent) => {
        const { active } = event;
        setDraggedItem(itemsState.find(({ id }) => id === active.id));
    };

    useEffect(() => {
        const placeholders = withPlaceholder(itemsState, blockAssets).slice(itemsState.length);

        if (placeholders.length > 0) {
            addItems(placeholders);
        }
    }, [blockAssets, itemsState, addItems]);

    const thumbnailStyles = getThumbnailStyles(blockSettings);
    const thumbnailProps = {
        isEditing,
        thumbnailStyles,
        showGrabHandle: isEditing && itemsState.length > 1,
        onFilesSelected,
        onFilesUploaded,
        onRemoveItem,
        onOpenAssetChooser,
        updateItem,
        appBridge,
    };

    const gap = blockSettings.hasCustomSpacing
        ? blockSettings.spacingCustom
        : gutterSpacingStyleMap[blockSettings.spacingChoice];

    const sensors = useDndSensors(parseInt(gap), parseInt(gap));
    const getIsItemUploading = (itemId: string) => {
        return Object.entries(uploadingItemIds).some((entry) => entry[1].includes(itemId));
    };

    return (
        <StyleProvider scope={blockScope.scope}>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
                onDragStart={handleDragStart}
                modifiers={[restrictToParentElement]}
            >
                <SortableContext items={itemsState} strategy={rectSortingStrategy}>
                    <div className="tw-@container tw-translate-x-0 tw-isolate">
                        <Grid columnCount={blockSettings.columnCount} gap={gap}>
                            {itemsState.map((item, i) => (
                                <SortableItem
                                    key={item.id}
                                    item={item}
                                    itemNumber={i + 1}
                                    isAssetViewerEnabled={isAssetViewerEnabled}
                                    image={blockAssets?.[item.id]?.[0]}
                                    isLoading={getIsItemUploading(item.id)}
                                    showDeleteButton={i !== itemsState.length - 1}
                                    openAssetInAssetViewer={openAssetInAssetViewer}
                                    {...thumbnailProps}
                                />
                            ))}
                        </Grid>
                    </div>
                    <DragOverlay>
                        {draggedItem && (
                            <Item
                                key={draggedItem.id}
                                item={draggedItem}
                                itemNumber={itemsState.findIndex(({ id }) => id === draggedItem.id) + 1}
                                image={blockAssets?.[draggedItem.id]?.[0]}
                                isLoading={getIsItemUploading(draggedItem.id)}
                                isDragging
                                showDeleteButton={itemsState[itemsState.length - 1]?.id !== draggedItem.id}
                                {...thumbnailProps}
                            />
                        )}
                    </DragOverlay>
                </SortableContext>
            </DndContext>
        </StyleProvider>
    );
};
