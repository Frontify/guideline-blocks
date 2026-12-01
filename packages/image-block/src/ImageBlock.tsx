/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Asset,
    getMimeType,
    useAssetChooser,
    useAssetUpload,
    useBlockAssets,
    useBlockSettings,
    useEditorState,
    useFileInput,
} from '@frontify/app-bridge';
import { LoadingCircle } from '@frontify/fondue/components';
import { IconArrowCircleUp, IconImageStack, IconTrashBin } from '@frontify/fondue/icons';
import { merge } from '@frontify/fondue/rte';
import {
    AttachmentOperationsProvider,
    BlockItemWrapper,
    type BlockProps,
    TextStyles,
    convertToRteValue,
    hasRichTextValue,
    toColorObject,
    useBlockPrivacySettings,
} from '@frontify/guideline-blocks-settings';
import { StyleProvider, generateRandomId, getEditAltTextToolbarButton } from '@frontify/guideline-blocks-shared';
import { useEffect, useState } from 'react';

import blockScope from '../block-scope.json';

import { DownloadAndAttachments } from './components/DownloadAndAttachments';
import { Image } from './components/Image';
import { ImageCaption } from './components/ImageCaption';
import { UploadPlaceholder } from './components/UploadPlaceholder';
import { getDownloadAriaLabel } from './helpers/getDownloadAriaLabel';
import { ALLOWED_EXTENSIONS, ATTACHMENTS_ASSET_ID, DEFAULTS, IMAGE_ID } from './settings';
import { CaptionPosition, type Settings, imageRatioValues, mapCaptionPositionClasses } from './types';

const COMPONENT_DEFAULTS = {
    backgroundColor: DEFAULTS.backgroundColor,
    borderColor: DEFAULTS.borderColor,
    hasBackground: DEFAULTS.hasBackground,
    hasCustomPadding: DEFAULTS.hasCustomPadding,
    paddingChoice: DEFAULTS.paddingChoice,
    positioning: DEFAULTS.positioning,
    ratio: DEFAULTS.ratio,
    hasCustomRatio: DEFAULTS.hasCustomRatio,
    ratioChoice: DEFAULTS.ratioChoice,
    autosizing: DEFAULTS.autosizing,
    alignment: DEFAULTS.alignment,
    horizontalAlignment: DEFAULTS.horizontalAlignment,
    hasLink: DEFAULTS.hasLink,
};

export const ImageBlock = ({ appBridge }: BlockProps) => {
    const { assetViewerEnabled: isAssetViewerEnabled, assetDownloadEnabled: isAssetDownloadable } =
        useBlockPrivacySettings(appBridge, { assetViewerId: 'assetViewerEnabled', downloadableId: 'downloadable' });
    const [_blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const blockSettings = { ...COMPONENT_DEFAULTS, ..._blockSettings };
    // oxlint-disable-next-line @eslint-react/use-state
    const [titleKey, setTitleKey] = useState(generateRandomId());
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);
    const isEditing = useEditorState(appBridge);
    const { altText, name, positioning, ratio, description, hasLink } = blockSettings;
    const [localAltText, setLocalAltText] = useState<string | undefined>(altText);
    const [isLoading, setIsLoading] = useState(false);
    const blockAssetsBundle = useBlockAssets(appBridge);
    const { blockAssets, deleteAssetIdsFromKey, updateAssetIdsFromKey } = blockAssetsBundle;
    const image = blockAssets?.[IMAGE_ID]?.[0];
    const attachmentCount = blockAssets[ATTACHMENTS_ASSET_ID]?.length || 0;

    const [openFileDialog, { selectedFiles }] = useFileInput({
        accept: getMimeType(ALLOWED_EXTENSIONS).join(','),
    });
    const [uploadFile, { results: uploadResults, doneAll }] = useAssetUpload(appBridge, {
        onUploadProgress: () => !isLoading && setIsLoading(true),
    });

    const updateImage = async (newImage: Asset) => {
        const settings: Partial<Settings> = {};
        const isFirstImageUpload = !image;

        if (isFirstImageUpload) {
            const defaultImageName = newImage?.title ?? newImage?.fileName ?? '';

            settings.altText = newImage?.alternativeText ?? '';
            setLocalAltText(newImage?.alternativeText ?? '');

            const hasManuallyEditedName = hasRichTextValue(name);
            if (!hasManuallyEditedName) {
                settings.name = convertToRteValue(TextStyles.imageTitle, defaultImageName, 'center');
            }
        }

        if (newImage.backgroundColor) {
            settings.backgroundColor = toColorObject(String(newImage.backgroundColor));
            settings.hasBackground = true;
        }

        if (Object.keys(settings).length > 0) {
            await setBlockSettings(settings);
        }

        await updateAssetIdsFromKey(IMAGE_ID, [newImage.id]);

        if (settings.name) {
            setTitleKey(generateRandomId());
        }

        setIsLoading(false);
    };

    const onOpenAssetChooser = () => {
        openAssetChooser(
            // oxlint-disable-next-line typescript/no-misused-promises, typescript/require-await
            async (result) => {
                setIsLoading(true);
                // oxlint-disable-next-line typescript/no-floating-promises
                updateImage(result[0]);
                closeAssetChooser();
            },
            {
                selectedValueId: blockAssets[IMAGE_ID]?.[0]?.id,
                extensions: ALLOWED_EXTENSIONS,
            }
        );
    };

    const onFilesDrop = (files: FileList) => {
        setIsLoading(true);
        uploadFile(files[0]);
    };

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
            updateImage(uploadResults[0]);
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [doneAll, uploadResults]);

    const onRemoveAsset = () => {
        // oxlint-disable-next-line typescript/no-floating-promises
        setBlockSettings({ altText: undefined });
        setLocalAltText(undefined);
        // oxlint-disable-next-line typescript/no-floating-promises
        deleteAssetIdsFromKey(IMAGE_ID, [image?.id]);
    };

    const ariaLabel = getDownloadAriaLabel(isAssetViewerEnabled, hasLink, altText, image?.title);

    const shouldHideBlock = !isEditing && !image && attachmentCount === 0;

    if (shouldHideBlock) {
        return null;
    }
    return (
        <AttachmentOperationsProvider
            blockAssetBundle={blockAssetsBundle}
            assetId={ATTACHMENTS_ASSET_ID}
            appBridge={appBridge}
        >
            <StyleProvider scope={blockScope.scope}>
                <div className="tw-@container">
                    <div
                        data-test-id="image-block"
                        className={`tw-flex tw-h-auto ${mapCaptionPositionClasses[positioning]}`}
                    >
                        <div
                            className={merge([
                                'tw-relative',
                                attachmentCount > 0 && 'tw-min-h-11',
                                [CaptionPosition.Above, CaptionPosition.Below].includes(positioning)
                                    ? 'tw-w-full'
                                    : imageRatioValues[ratio],
                            ])}
                        >
                            <DownloadAndAttachments
                                appBridge={appBridge}
                                blockSettings={blockSettings}
                                image={image}
                                ariaLabel={ariaLabel}
                                isAssetDownloadable={isAssetDownloadable}
                                isEditing={isEditing}
                            />
                            {image ? (
                                <BlockItemWrapper
                                    shouldHideWrapper={!isEditing}
                                    showAttachments
                                    toolbarItems={[
                                        image
                                            ? getEditAltTextToolbarButton({
                                                  localAltText,
                                                  setLocalAltText,
                                                  blockSettings,
                                                  setBlockSettings,
                                              })
                                            : undefined,
                                        {
                                            type: 'menu',
                                            items: [
                                                [
                                                    {
                                                        title: 'Replace with upload',
                                                        icon: <IconArrowCircleUp size={20} />,
                                                        onClick: openFileDialog,
                                                    },
                                                    {
                                                        title: 'Replace with asset',
                                                        icon: <IconImageStack size={20} />,
                                                        onClick: onOpenAssetChooser,
                                                    },
                                                ],
                                                [
                                                    {
                                                        title: 'Delete',
                                                        icon: <IconTrashBin size={20} />,
                                                        style: 'danger',
                                                        onClick: onRemoveAsset,
                                                    },
                                                ],
                                            ],
                                        },
                                    ]}
                                >
                                    {isLoading ? (
                                        <div className="tw-flex tw-items-center tw-justify-center tw-h-64">
                                            <LoadingCircle />
                                        </div>
                                    ) : (
                                        <Image
                                            appBridge={appBridge}
                                            blockSettings={blockSettings}
                                            isEditing={isEditing}
                                            image={image}
                                            isDownloadable={isAssetDownloadable}
                                            isAssetViewerEnabled={isAssetViewerEnabled}
                                        />
                                    )}
                                </BlockItemWrapper>
                            ) : (
                                isEditing && (
                                    <BlockItemWrapper
                                        shouldHideWrapper={attachmentCount === 0}
                                        showAttachments
                                        toolbarItems={[]}
                                    >
                                        <UploadPlaceholder
                                            loading={isLoading}
                                            onUploadClick={openFileDialog}
                                            onFilesDrop={onFilesDrop}
                                            onAssetChooseClick={onOpenAssetChooser}
                                        />
                                    </BlockItemWrapper>
                                )
                            )}
                        </div>
                        <ImageCaption
                            titleKey={titleKey}
                            isEditing={isEditing}
                            description={description}
                            name={name}
                            positioning={positioning}
                            appBridge={appBridge}
                            ratio={ratio}
                            setBlockSettings={setBlockSettings}
                        />
                    </div>
                </div>
            </StyleProvider>
        </AttachmentOperationsProvider>
    );
};
