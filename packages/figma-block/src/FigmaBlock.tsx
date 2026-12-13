/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type Asset,
    AssetChooserObjectType,
    AssetChooserProjectType,
    useAssetChooser,
    useBlockAssets,
    useBlockSettings,
    useEditorState,
} from '@frontify/app-bridge';
import { type BlockProps } from '@frontify/guideline-blocks-settings';
import { StyleProvider } from '@frontify/guideline-blocks-shared';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { FigmaImagePreview } from './components/FigmaImagePreview';
import { FigmaLiveModal } from './components/FigmaLiveModal';
import { FigmaLivePreview } from './components/FigmaLivePreview';
import { FigmaEmptyBlock } from './FigmaEmptyBlock';
import ReferenceErrorMessage from './ReferenceErrorMessage';
import { ASSET_ID, DEFAULTS, heights } from './settings';
import { BlockPreview, HeightChoices, type Settings } from './types';

const MOBILE_MEDIA_QUERY = '(max-width: 767.98px)';

export const FigmaBlock = ({ appBridge }: BlockProps): ReactElement => {
    const [showFigmaLiveModal, setShowFigmaLiveModal] = useState<boolean>(false);
    const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_MEDIA_QUERY).matches);
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);
    const [blockSettings] = useBlockSettings<Settings>(appBridge);
    const { blockAssets, updateAssetIdsFromKey } = useBlockAssets(appBridge);
    const isInEditMode = useEditorState(appBridge);
    const asset = blockAssets?.[ASSET_ID]?.[0];
    const ref = useRef<HTMLDivElement>(null);
    // externalURL is types as Nullable<string>, but in the case of figma files it always exists
    const safeExternalUrl = typeof asset?.externalUrl === 'string' ? asset.externalUrl : undefined;

    const {
        figmaPreviewId = DEFAULTS.figmaPreviewId,
        hasBorder = true,
        isCustomHeight = DEFAULTS.isCustomHeight,
        heightValue = DEFAULTS.heightValue,
        heightChoice = HeightChoices.Small,
        showFigmaLink = DEFAULTS.showFigmaLink,
        hasBackground = DEFAULTS.hasBackground,
        hasLimitedOptions = DEFAULTS.hasLimitedOptions,
        borderColor = { red: 0, green: 0, blue: 0, name: 'black' },
        borderStyle = DEFAULTS.borderStyle,
        borderWidth = DEFAULTS.borderWidth,
        backgroundColor = { red: 0, green: 0, blue: 0, name: 'black' },
        hasRadius,
        radiusValue,
        radiusChoice,
        allowFullScreen,
        allowZooming,
    } = blockSettings;

    const isLivePreview = figmaPreviewId === BlockPreview.Live;

    const referenceUrl = useMemo(() => {
        return (
            (
                document.querySelector(`[data-block="${String(appBridge.context('blockId').get())}"].referenced`) as
                    | HTMLDivElement
                    | undefined
            )?.dataset.referenceUrl || ''
        );
    }, [appBridge]);

    useEffect(() => {
        const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
        const onChange = () => setIsMobile(mediaQuery.matches);
        mediaQuery.addEventListener('change', onChange);

        return () => {
            mediaQuery.removeEventListener('change', onChange);
        };
    }, []);

    const onOpenAssetChooser = () => {
        openAssetChooser(
            (result: Asset[]) => {
                const resultId = result[0].id;
                updateAssetIdsFromKey(ASSET_ID, [resultId])
                    .then(() => closeAssetChooser())
                    .catch(console.error);
            },
            {
                selectedValueId: asset?.id,
                projectTypes: [AssetChooserProjectType.Workspace],
                objectTypes: [AssetChooserObjectType.Url],
                urlContains: 'https://www.figma',
            }
        );
    };

    return (
        <StyleProvider scope={blockScope.scope}>
            <div ref={ref} data-test-id="figma-block">
                {referenceUrl ? (
                    <ReferenceErrorMessage originalUrl={referenceUrl} />
                ) : (
                    <>
                        {isInEditMode && !asset && <FigmaEmptyBlock onOpenAssetChooser={onOpenAssetChooser} />}

                        {asset &&
                            (isLivePreview ? (
                                <FigmaLivePreview
                                    assetExternalUrl={safeExternalUrl}
                                    allowFullScreen={allowFullScreen}
                                    isMobile={isMobile}
                                    onOpenFullScreen={() => setShowFigmaLiveModal(true)}
                                    hasBorder={hasBorder}
                                    borderStyle={borderStyle}
                                    borderWidth={borderWidth}
                                    borderColor={borderColor}
                                    height={isCustomHeight ? heightValue : heights[heightChoice]}
                                />
                            ) : (
                                <FigmaImagePreview
                                    title={asset.title}
                                    url={asset.previewUrl}
                                    assetExternalUrl={safeExternalUrl ?? ''}
                                    assetId={asset.id}
                                    assetStatus={asset.status}
                                    appBridge={appBridge}
                                    hasLimitedOptions={hasLimitedOptions}
                                    height={isCustomHeight ? heightValue : heights[heightChoice]}
                                    hasBorder={hasBorder}
                                    borderStyle={borderStyle}
                                    borderColor={borderColor}
                                    borderWidth={borderWidth}
                                    isMobile={isMobile}
                                    hasBackground={hasBackground}
                                    backgroundColor={backgroundColor}
                                    hasRadius={hasRadius}
                                    radiusValue={radiusValue}
                                    radiusChoice={radiusChoice}
                                    allowFullScreen={allowFullScreen}
                                    allowZooming={allowZooming}
                                    showFigmaLink={showFigmaLink}
                                />
                            ))}

                        {showFigmaLiveModal && asset && (
                            <FigmaLiveModal
                                assetExternalUrl={safeExternalUrl}
                                title={asset.title}
                                onClose={() => setShowFigmaLiveModal(false)}
                            />
                        )}
                    </>
                )}
            </div>
        </StyleProvider>
    );
};
