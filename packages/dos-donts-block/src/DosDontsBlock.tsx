/* (c) Copyright Frontify Ltd., all rights reserved. */

import { arrayMove } from '@dnd-kit/sortable';
import {
    type Asset,
    AssetChooserObjectType,
    useAssetChooser,
    useAssetUpload,
    useBlockSettings,
    useEditorState,
    useFileInput,
} from '@frontify/app-bridge';
import { Button, Dialog } from '@frontify/fondue/components';
import { IconCheckMarkCircle, IconCrossCircle, IconPlus } from '@frontify/fondue/icons';
import {
    BlockInjectButton,
    type BlockProps,
    FileExtensionSets,
    joinClassNames,
} from '@frontify/guideline-blocks-settings';
import { generateRandomId, StyleProvider } from '@frontify/guideline-blocks-shared';
import throttle from 'lodash-es/throttle';
import { type FC, useCallback, useContext, useEffect, useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { AssetsContext, AssetsProvider } from './AssetsProvider';
import { AddDoDontButtons } from './components/AddDoDontButtons';
import { SortableDoDontGrid } from './components/SortableDoDontGrid';
import { CONTAINER_SMALL_LIMIT, DONT_ICON_ASSET_KEY, DO_ICON_ASSET_KEY } from './const';
import { getDoDontContainerStyle } from './helpers/getDoDontContainerStyle';
import { getDoDontGridStyle } from './helpers/getDoDontGridStyle';
import { useDoDontColorStyle } from './hooks/useDoDontColorStyle';
import { useStableColor } from './hooks/useStableColor';
import { DEFAULTS } from './settings';
import {
    BlockMode,
    type ChangeType,
    DoDontType,
    GroupArrangement,
    type Item,
    type Settings,
    type ValueType,
} from './types';

export const DosDontsBlockWrapper = ({ appBridge }: BlockProps) => {
    const [blockSettings] = useBlockSettings<Settings>(appBridge);

    const shouldFetchAssets =
        blockSettings.mode === BlockMode.TEXT_AND_IMAGE ||
        blockSettings.hasCustomDoIcon ||
        blockSettings.hasCustomDontIcon;

    return shouldFetchAssets ? (
        <AssetsProvider appBridge={appBridge}>
            <DosDontsBlock appBridge={appBridge} />
        </AssetsProvider>
    ) : (
        <DosDontsBlock appBridge={appBridge} />
    );
};

const placeholderItems = [
    {
        id: generateRandomId(),
        body: '',
        title: '',
        type: DoDontType.Do,
    },
    {
        id: generateRandomId(),
        body: '',
        title: '',
        type: DoDontType.Dont,
    },
];

// Dos come first: on top when stacked, in the left column when side by side.
const GROUPS = [
    { type: DoDontType.Do, label: 'Dos', testId: 'dos-donts-group-do', sideBySideClassName: 'tw-col-start-1' },
    { type: DoDontType.Dont, label: "Don'ts", testId: 'dos-donts-group-dont', sideBySideClassName: 'tw-col-start-2' },
];

export const DosDontsBlock: FC<BlockProps> = ({ appBridge }) => {
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const { blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey } = useContext(AssetsContext);
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);
    const isEditing = useEditorState(appBridge);
    const [isUploadLoading, setIsUploadLoading] = useState(false);
    const [selectedType, setSelectedType] = useState<DoDontType | undefined>();
    const [selectedAssets, setSelectedAssets] = useState<Asset[] | undefined>();
    const [openFileDialog, { selectedFiles: filesFromInput }] = useFileInput({
        multiple: true,
        accept: 'image/*',
    });
    const [selectedFiles, setSelectedFiles] = useState<FileList | null>(filesFromInput);
    const [uploadFile, { results: uploadResults, doneAll }] = useAssetUpload(appBridge, {
        onUploadProgress: () => !isUploadLoading && setIsUploadLoading(true),
    });
    const {
        items = [],
        doColor: customDoColor,
        dontColor: customDontColor,
        style,
        hasCustomDoIcon,
        doIconChoice,
        hasCustomDontIcon,
        dontIconChoice,
        hasStrikethrough,
        columns,
        isGroupedByType = DEFAULTS.isGroupedByType,
        groupArrangement = DEFAULTS.groupArrangement,
        isCustomImageHeight,
        customImageHeightValue,
        imageDisplay,
        imageHeightChoice,
        mode,
    } = blockSettings;
    const { doColor, dontColor, resolvedDoColor, resolvedDontColor } = useDoDontColorStyle(blockSettings);
    const { columnGap, rowGap, gridClassName } = getDoDontGridStyle(blockSettings);
    const {
        borderWidth,
        borderStyle,
        hasBackground,
        hasBorder,
        hasRadius,
        radiusChoice,
        radiusValue,
        resolvedBackgroundColor,
        resolvedBorderColor,
    } = getDoDontContainerStyle(blockSettings);
    const backgroundColor = useStableColor(resolvedBackgroundColor);
    const borderColor = useStableColor(resolvedBorderColor);

    const doIconAsset = blockAssets?.[DO_ICON_ASSET_KEY];
    const dontIconAsset = blockAssets?.[DONT_ICON_ASSET_KEY];
    const [localItems, setLocalItems] = useState<Item[]>(items.length === 0 ? placeholderItems : items);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isContainerSmall, setIsContainerSmall] = useState<boolean>(false);

    const saveItems = useCallback(
        (newItems: Item[]) => {
            setBlockSettings({
                items: newItems,
                ...(!customDoColor && !customDontColor
                    ? {
                          doColor,
                          dontColor,
                      }
                    : {}),
            }).catch(console.error);
        },
        [setBlockSettings, customDoColor, customDontColor, doColor, dontColor]
    );

    const setAndSaveItems = useCallback(
        (newItems: Item[]) => {
            setLocalItems(newItems);
            saveItems(newItems);
        },
        [saveItems]
    );

    const batchAddItems = useCallback(
        (assets: Asset[]) => {
            if (!selectedType) {
                return;
            }

            const newItems: Item[] = [];
            setIsUploadLoading(true);

            for (const image of assets) {
                const itemId = generateRandomId();

                newItems.push({
                    id: itemId,
                    body: '',
                    title: '',
                    type: selectedType,
                    alt: image.title || image.fileName || '',
                });

                if (addAssetIdsToKey) {
                    addAssetIdsToKey(itemId, [image.id]).catch(console.error);
                }
            }

            setAndSaveItems([...localItems, ...newItems]);
            setIsUploadLoading(false);
            setSelectedType(undefined);
            setSelectedAssets(undefined);
            setSelectedFiles(null);
        },
        [addAssetIdsToKey, localItems, selectedType, setAndSaveItems]
    );

    useEffect(() => {
        setSelectedFiles(filesFromInput);
    }, [filesFromInput]);

    // uploadFile and batchAddItems change identity on every render. Keep them out of the effect deps below,
    // otherwise any re-render while uploading sends the same files to the uploader again.
    const uploadFileRef = useRef(uploadFile);
    const batchAddItemsRef = useRef(batchAddItems);
    useEffect(() => {
        uploadFileRef.current = uploadFile;
        batchAddItemsRef.current = batchAddItems;
    });

    useEffect(() => {
        if (selectedFiles && selectedType) {
            setIsUploadLoading(true);
            uploadFileRef.current(selectedFiles);
        } else if (selectedAssets && selectedType) {
            batchAddItemsRef.current(selectedAssets);
        }
    }, [selectedFiles, selectedType, selectedAssets]);

    useEffect(() => {
        if (doneAll) {
            batchAddItemsRef.current(uploadResults);
        }
    }, [doneAll, uploadResults]);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) {
            return;
        }

        const throttledFn = throttle((entries: ResizeObserverEntry[]) => {
            const lastEntry = entries[entries.length - 1];
            const isSmall = lastEntry?.contentRect?.width < CONTAINER_SMALL_LIMIT;

            setIsContainerSmall(isSmall);
        }, 200);

        const observer = new ResizeObserver(throttledFn);

        observer.observe(container);

        return () => {
            observer.disconnect();
            throttledFn.cancel();
        };
    }, []);

    const addItem = (type: DoDontType) => {
        const newItems: Item[] = [...localItems, { id: generateRandomId(), body: '', title: '', type }];
        setAndSaveItems(newItems);
    };

    const removeItemById = useCallback(
        (itemId: string) => {
            setLocalItems((prevItems) => {
                const updatedItems = prevItems.filter((item) => item.id !== itemId);

                setBlockSettings({ items: updatedItems }).catch(console.error);

                if (blockAssets && deleteAssetIdsFromKey) {
                    const asset = blockAssets[itemId]?.[0];
                    const assetId = asset?.id;

                    if (assetId) {
                        deleteAssetIdsFromKey(itemId, [assetId]).catch(console.error);
                    }
                }

                return updatedItems;
            });
        },
        [blockAssets, deleteAssetIdsFromKey, setBlockSettings]
    );

    const onChangeLocalItem = useCallback((itemId: string, value: ValueType, type: ChangeType) => {
        setLocalItems((previousItems) =>
            previousItems.map((item) => (item.id === itemId ? { ...item, [type]: value } : item))
        );
    }, []);

    const onChangeItem = useCallback(
        (itemId: string, change: Partial<Record<ChangeType, ValueType>>) => {
            setLocalItems((previousItems) => {
                const newItems = previousItems.map((item) =>
                    item.id === itemId ? ({ ...item, ...change } as Item) : item
                );

                setBlockSettings({
                    items: newItems,
                }).catch(console.error);

                return newItems;
            });
        },
        [setBlockSettings]
    );

    const handleDragStart = () => saveItems(localItems);

    // Grouped items are sorted in the one `items` array as well: moving an item to the position of an item of
    // the same type reorders its group and leaves the order of the other group untouched.
    const handleSort = (activeId: string, overId: string) => {
        const oldIndex = localItems.findIndex((i) => i.id === activeId);
        const newIndex = localItems.findIndex((i) => i.id === overId);
        const sortedItems = arrayMove(localItems, oldIndex, newIndex);

        setLocalItems(sortedItems);

        setBlockSettings({
            items: sortedItems,
        }).catch(console.error);
    };

    const getDoDontItemProps = (item: Item) => ({
        id: item.id,
        onChangeItem,
        onChangeLocalItem,
        onRemoveSelf: removeItemById,
        title: item.title,
        body: item.body,
        type: item.type,
        style,
        doColor: resolvedDoColor,
        linkedImage: blockAssets?.[item.id]?.[0],
        dontColor: resolvedDontColor,
        editing: isEditing,
        hasCustomDoIcon,
        doIconChoice,
        doIconAsset,
        hasCustomDontIcon,
        dontIconChoice,
        alt: item.alt,
        dontIconAsset,
        mode,
        columns,
        appBridge,
        isCustomImageHeight,
        customImageHeightValue,
        imageDisplay,
        imageHeightChoice,
        hasStrikethrough,
        backgroundColor,
        borderColor,
        borderStyle,
        hasBackground,
        hasBorder,
        hasRadius,
        radiusChoice,
        radiusValue,
        borderWidth,
        updateAssetIdsFromKey,
    });

    const onOpenAssetChooser = () => {
        openAssetChooser(
            (result) => {
                setSelectedAssets(result);
                closeAssetChooser();
            },
            {
                multiSelection: true,
                objectTypes: [AssetChooserObjectType.ImageVideo],
                extensions: FileExtensionSets.Images,
            }
        );
    };

    const closeDialog = () => {
        setSelectedAssets(undefined);
        setSelectedFiles(null);
        setSelectedType(undefined);
    };

    const gridProps = {
        getItemProps: getDoDontItemProps,
        columnGap,
        rowGap,
        onDragStart: handleDragStart,
        onSort: handleSort,
    };

    // Grouping is a render-time view on `items`; a group without items is not rendered at all.
    const groups = GROUPS.map((group) => ({
        ...group,
        items: localItems.filter((item) => item.type === group.type),
    })).filter((group) => group.items.length > 0);
    const isSideBySide = groupArrangement === GroupArrangement.SideBySide;
    const sideBySideRowCount = Math.max(1, ...groups.map((group) => group.items.length));

    return (
        <StyleProvider scope={blockScope.scope}>
            <div ref={containerRef} className="tw-@container">
                {isGroupedByType ? (
                    <div
                        data-test-id="dos-donts-block"
                        className={isSideBySide ? 'tw-grid tw-grid-cols-2' : 'tw-flex tw-flex-col'}
                        style={
                            isSideBySide
                                ? { columnGap, rowGap, gridTemplateRows: `repeat(${sideBySideRowCount}, auto)` }
                                : { rowGap }
                        }
                    >
                        {groups.map((group) => (
                            <SortableDoDontGrid
                                key={group.type}
                                {...gridProps}
                                items={group.items}
                                label={group.label}
                                testId={group.testId}
                                // Side by side, both columns take their rows from the wrapper, so the nth Do and
                                // the nth Don't start at the same height whatever their content.
                                className={joinClassNames(
                                    isSideBySide
                                        ? [
                                              'tw-grid tw-grid-cols-1 tw-grid-rows-subgrid tw-row-span-full',
                                              group.sideBySideClassName,
                                          ]
                                        : ['tw-grid', gridClassName]
                                )}
                                style={isSideBySide ? { rowGap } : { columnGap, rowGap }}
                            />
                        ))}
                    </div>
                ) : (
                    <SortableDoDontGrid
                        {...gridProps}
                        items={localItems}
                        testId="dos-donts-block"
                        className={joinClassNames(['tw-grid', gridClassName])}
                        style={{ columnGap, rowGap }}
                    />
                )}
                {isEditing && (
                    <div className="tw-w-full tw-flex tw-gap-3 tw-mt-9 tw-flex-wrap">
                        {mode === BlockMode.TEXT_AND_IMAGE && (
                            <div className="tw-flex tw-flex-wrap tw-w-full tw-gap-3 tw-justify-center">
                                <BlockInjectButton
                                    label="Add images"
                                    secondaryLabel="Or drop them here"
                                    icon={<IconPlus size={20} />}
                                    onUploadClick={openFileDialog}
                                    onAssetChooseClick={onOpenAssetChooser}
                                    onDrop={setSelectedFiles}
                                    isLoading={isUploadLoading}
                                />
                            </div>
                        )}
                        <AddDoDontButtons isContainerSmall={isContainerSmall} onAddItem={addItem} />
                    </div>
                )}
                <Dialog.Root
                    open={(!!selectedAssets?.[0] || !!selectedFiles) && !selectedType}
                    onOpenChange={(isOpen) => {
                        if (!isOpen) {
                            closeDialog();
                        }
                    }}
                >
                    <Dialog.Content padding="comfortable" showUnderlay>
                        <Dialog.SideContent>
                            <div
                                aria-hidden="true"
                                className="tw-h-full sm:tw-max-w-60 tw-overflow-hidden tw-bg-[radial-gradient(circle_at_1px_1px,var(--color-success-default)1px,transparent_0)] tw-bg-[length:16px_16px]"
                            />
                        </Dialog.SideContent>
                        <Dialog.Header>
                            <span className="tw-font-bold">What should be the type of those images?</span>
                        </Dialog.Header>
                        <Dialog.Body>
                            <div>You can always change the type later on each item.</div>
                        </Dialog.Body>
                        <Dialog.Footer>
                            <div className="tw-flex tw-gap-3 tw-flex-wrap">
                                <Button onPress={closeDialog} emphasis="weak">
                                    Cancel
                                </Button>
                                <Button onPress={() => setSelectedType(DoDontType.Do)} emphasis="default">
                                    <IconCheckMarkCircle size={20} /> Add as Do
                                </Button>
                                <Button onPress={() => setSelectedType(DoDontType.Dont)} emphasis="default">
                                    <IconCrossCircle size={20} /> Add as Don&apos;t
                                </Button>
                            </div>
                        </Dialog.Footer>
                    </Dialog.Content>
                </Dialog.Root>
            </div>
        </StyleProvider>
    );
};
