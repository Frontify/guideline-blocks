/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Asset,
    AssetChooserObjectType,
    type FileExtension,
    FileExtensionSets,
    useAssetChooser,
    useAssetUpload,
    useBlockAssets,
    useBlockSettings,
    useEditorState,
    useFileInput,
} from '@frontify/app-bridge';
import {
    AttachmentOperationsProvider,
    type BlockProps,
    TextStyles,
    convertToRteValue,
    hasRichTextValue,
    joinClassNames,
    useBlockPrivacySettings,
} from '@frontify/guideline-blocks-settings';
import {
    AllTextStylePlugins,
    RichTextEditor,
    getDefaultPluginsWithLinkChooser,
    getTitlePlugins,
} from '@frontify/guideline-blocks-settings/rich-text-editor';
import { DownloadButton, generateRandomId, StyleProvider } from '@frontify/guideline-blocks-shared';
import { useCallback, useEffect, useMemo, useState } from 'react';

import blockScope from '../block-scope.json';

import { AudioPlayer, BlockAttachments, UploadPlaceholder } from './components';
import { ATTACHMENTS_ASSET_ID, AUDIO_ID } from './settings';
import { type BlockSettings, TextPosition } from './types';

const TITLE_PLUGINS = getTitlePlugins();
const TITLE_LABEL = 'Audio title';
const DESCRIPTION_LABEL = 'Audio description';
const DEFAULT_CONTENT_TITLE = convertToRteValue(TextStyles.imageTitle);
const DEFAULT_CONTENT_DESCRIPTION = convertToRteValue(TextStyles.imageCaption);

export const AudioBlock = ({ appBridge }: BlockProps) => {
    const [isLoading, setIsLoading] = useState(false);
    // oxlint-disable-next-line @eslint-react/use-state
    const [titleKey, setTitleKey] = useState(generateRandomId());
    const isEditing = useEditorState(appBridge);
    const [blockSettings, setBlockSettings] = useBlockSettings<BlockSettings>(appBridge);
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);
    const blockAssetsBundle = useBlockAssets(appBridge);
    const { blockAssets, deleteAssetIdsFromKey, updateAssetIdsFromKey } = blockAssetsBundle;
    const [openFileDialog, { selectedFiles }] = useFileInput({ accept: 'audio/*' });
    const { assetDownloadEnabled } = useBlockPrivacySettings(appBridge, { downloadableId: 'downloadable' });
    const audio = blockAssets?.[AUDIO_ID]?.[0];

    const [uploadFile, { results: uploadResults, doneAll }] = useAssetUpload(appBridge, {
        onUploadProgress: () => !isLoading && setIsLoading(true),
    });

    const onRemoveAsset = () => deleteAssetIdsFromKey(AUDIO_ID, [audio?.id]);
    const updateAudioAsset = async (audio: Asset) => {
        if (!hasRichTextValue(blockSettings.title)) {
            await onTitleChange(convertToRteValue(TextStyles.imageTitle, audio.title));
            setTitleKey(generateRandomId());
        }
        await updateAssetIdsFromKey(AUDIO_ID, [audio.id]);
        setIsLoading(false);
    };

    const onOpenAssetChooser = () => {
        openAssetChooser(
            // oxlint-disable-next-line typescript/no-misused-promises, typescript/require-await
            async (result) => {
                setIsLoading(true);
                // oxlint-disable-next-line typescript/no-floating-promises
                updateAudioAsset(result[0]);
                closeAssetChooser();
            },
            {
                selectedValueId: blockAssets[AUDIO_ID]?.[0]?.id,
                objectTypes: [AssetChooserObjectType.File],
                extensions: FileExtensionSets.Audio,
            }
        );
    };

    const onFilesDrop = (files: FileList) => {
        if (files) {
            const droppedFileExtension = files[0].name.split('.').pop()?.toLocaleLowerCase() as FileExtension;
            if (FileExtensionSets.Audio.includes(droppedFileExtension)) {
                setIsLoading(true);
                uploadFile(files[0]);
            }
        }
    };

    // RichTextEditor only reports changed values, so these don't need to compare against the current settings.
    const onTitleChange = useCallback((title: string) => setBlockSettings({ title }), [setBlockSettings]);

    const onDescriptionChange = useCallback(
        (description: string) => setBlockSettings({ description }),
        [setBlockSettings]
    );

    const descriptionPlugins = useMemo(
        () => getDefaultPluginsWithLinkChooser(appBridge, AllTextStylePlugins),
        [appBridge]
    );

    useEffect(() => {
        if (selectedFiles) {
            setIsLoading(true);
            uploadFile(selectedFiles[0]);
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [selectedFiles]);

    useEffect(() => {
        if (doneAll && uploadResults) {
            // oxlint-disable-next-line typescript/no-floating-promises
            updateAudioAsset(uploadResults[0]);
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [doneAll, uploadResults]);

    const titleValue = blockSettings.title ?? DEFAULT_CONTENT_TITLE;
    const descriptionValue = blockSettings.description ?? DEFAULT_CONTENT_DESCRIPTION;

    return (
        <AttachmentOperationsProvider
            blockAssetBundle={blockAssetsBundle}
            assetId={ATTACHMENTS_ASSET_ID}
            appBridge={appBridge}
        >
            <StyleProvider scope={blockScope.scope}>
                <div
                    data-test-id="audio-block"
                    className={joinClassNames([
                        'tw-flex tw-gap-3',
                        blockSettings.positioning === TextPosition.Below ? 'tw-flex-col' : 'tw-flex-col-reverse',
                    ])}
                >
                    {audio ? (
                        <AudioPlayer
                            audio={audio}
                            isEditing={isEditing}
                            isLoading={isLoading}
                            openFileDialog={openFileDialog}
                            openAssetChooser={onOpenAssetChooser}
                            onRemoveAsset={onRemoveAsset}
                        />
                    ) : (
                        isEditing && (
                            <UploadPlaceholder
                                onUploadClick={openFileDialog}
                                onAssetChooseClick={onOpenAssetChooser}
                                onFilesDrop={onFilesDrop}
                                loading={isLoading}
                            />
                        )
                    )}
                    <div className="tw-flex tw-gap-4 tw-justify-between tw-w-full tw-relative">
                        <div className="tw-flex-1">
                            <div className="tw-flow-root" data-test-id="block-title">
                                <RichTextEditor
                                    key={titleKey}
                                    plugins={TITLE_PLUGINS}
                                    isEditing={isEditing}
                                    onTextChange={onTitleChange}
                                    value={titleValue}
                                    placeholder="Asset name"
                                    showSerializedText={hasRichTextValue(titleValue)}
                                    aria-label={TITLE_LABEL}
                                />
                            </div>

                            <div data-test-id="block-description">
                                <RichTextEditor
                                    plugins={descriptionPlugins}
                                    isEditing={isEditing}
                                    onTextChange={onDescriptionChange}
                                    value={descriptionValue}
                                    placeholder="Add a description here"
                                    showSerializedText={hasRichTextValue(descriptionValue)}
                                    aria-label={DESCRIPTION_LABEL}
                                />
                            </div>
                        </div>
                        {audio && !isEditing && (
                            <div className="tw-flex tw-gap-2 tw-leading-normal" data-test-id="view-mode-addons">
                                {assetDownloadEnabled && (
                                    <DownloadButton
                                        onDownload={() => appBridge.dispatch({ name: 'downloadAsset', payload: audio })}
                                    />
                                )}
                                <BlockAttachments appBridge={appBridge} />
                            </div>
                        )}
                    </div>
                </div>
            </StyleProvider>
        </AttachmentOperationsProvider>
    );
};
