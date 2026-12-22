/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useBlockAssets, useBlockSettings, useEditorState } from '@frontify/app-bridge';
import { type BlockProps, hasRichTextValue, joinClassNames, radiusStyleMap } from '@frontify/guideline-blocks-settings';
import { RichTextEditor, getDefaultPluginsWithLinkChooser } from '@frontify/guideline-blocks-settings/rich-text-editor';
import { StyleProvider } from '@frontify/guideline-blocks-shared';
import { type ReactElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { CalloutIcon } from './components/CalloutIcon';
import { computeStyles } from './helpers/color';
import { getOverwrittenThemeSettings } from './helpers/theme-settings';
import { ICON_ASSET_ID } from './settings';
import { Appearance, type BlockSettings, Icon, Width, alignmentMap, outerWidthMap, paddingMap } from './types';

const EDITOR_LABEL = 'Callout text';

export const CalloutBlock = ({ appBridge }: BlockProps): ReactElement => {
    const [backgroundColor, setBackgroundColor] = useState<string>('');
    const [textColor, setTextColor] = useState<string>('');
    const [blockSettings, setBlockSettings] = useBlockSettings<BlockSettings>(appBridge);
    const { type } = blockSettings;
    const isEditing = useEditorState(appBridge);
    // Older blocks can store an appearance outside the enum (e.g. a hub appearance).
    const hasValidAppearance =
        blockSettings.appearance === Appearance.Strong || blockSettings.appearance === Appearance.Light;
    const appearance = hasValidAppearance ? blockSettings.appearance : Appearance.Light;
    const hostElement = useRef<HTMLDivElement>(null);

    const { blockAssets, deleteAssetIdsFromKey } = useBlockAssets(appBridge);
    const customIcon = blockAssets?.[ICON_ASSET_ID]?.[0];

    const sectionStyleTagRef = useRef<HTMLElement | null>(null);

    const updateStyles = useCallback(() => {
        const { backgroundColor: newBgColor, textColor: newTextColor } = computeStyles(
            type,
            appearance,
            hostElement.current
        );

        setBackgroundColor((prev) => (prev !== newBgColor ? newBgColor : prev));
        setTextColor((prev) => (prev !== newTextColor ? newTextColor : prev));
    }, [type, appearance]);

    useEffect(() => {
        if (!blockSettings.iconSwitch && customIcon && isEditing) {
            // oxlint-disable-next-line typescript/no-floating-promises
            deleteAssetIdsFromKey(ICON_ASSET_ID, [customIcon.id]);
        }
    }, [blockSettings.iconSwitch, customIcon, deleteAssetIdsFromKey, isEditing]);

    useEffect(() => {
        if (isEditing && !hasValidAppearance) {
            // oxlint-disable-next-line typescript/no-floating-promises
            setBlockSettings({ appearance: Appearance.Light });
        }
    }, [hasValidAppearance, isEditing, setBlockSettings]);

    useLayoutEffect(() => {
        if (!sectionStyleTagRef.current && hostElement.current) {
            sectionStyleTagRef.current = hostElement.current.closest('[data-section]')?.firstChild as HTMLElement;
        }

        updateStyles();

        if (!sectionStyleTagRef.current) {
            return;
        }

        const styleChangeObserver = new MutationObserver(() => updateStyles());

        styleChangeObserver.observe(sectionStyleTagRef.current, { attributes: true });

        return () => {
            styleChangeObserver.disconnect();
        };
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [updateStyles]);

    const handleTextChange = useCallback((textValue: string) => setBlockSettings({ textValue }), [setBlockSettings]);

    const plugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    const containerDivClassNames = joinClassNames([
        outerWidthMap[blockSettings.width],
        blockSettings.width === Width.HugContents && alignmentMap[blockSettings.alignment],
        !blockSettings.hasCustomPadding && paddingMap[blockSettings.paddingChoice],
    ]);

    const textDivClassNames = joinClassNames([
        'tw-flex tw-items-center tw-min-h-5',
        // The editor exposes no stable class on its view container yet, so these selectors rely on its test ids.
        '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div>*:first-child]:tw-mt-0',
        '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div>*:last-child]:tw-mb-0',
        '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]>*:first-child]:tw-mt-0',
        '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]>*:last-child]:tw-mb-0',
        // List markers take the inherited colour, so the editor document must not set its own.
        '[&>[data-test-id=rich-text-editor-container]>[data-test-id=rte-content-html]>div]:tw-text-inherit',
        '[&>[data-test-id=rich-text-editor-container]_[data-rte-editable]]:tw-text-inherit',
    ]);

    const customPaddingStyle = {
        padding: blockSettings.hasCustomPadding
            ? `${blockSettings.paddingTop} ${blockSettings.paddingRight} ${blockSettings.paddingBottom} ${blockSettings.paddingLeft}`
            : '',
    };

    const customCornerRadiusStyle = {
        borderRadius: blockSettings.hasExtendedCustomRadius
            ? `${blockSettings.extendedRadiusTopLeft} ${blockSettings.extendedRadiusTopRight} ${blockSettings.extendedRadiusBottomRight} ${blockSettings.extendedRadiusBottomLeft}`
            : radiusStyleMap[blockSettings.extendedRadiusChoice],
    };

    const iconType = blockSettings.iconSwitch ? Icon.Custom : blockSettings.iconType;

    const overwrittenThemeSettings = getOverwrittenThemeSettings(textColor, iconType);

    return (
        <StyleProvider scope={blockScope.scope}>
            <div ref={hostElement}>
                <div
                    data-test-id="callout-block"
                    style={{
                        ...overwrittenThemeSettings,
                        backgroundColor,
                        ...customPaddingStyle,
                        ...customCornerRadiusStyle,
                    }}
                    className={containerDivClassNames}
                >
                    <div data-test-id="callout-content" className={textDivClassNames}>
                        {iconType !== Icon.None && (
                            <CalloutIcon
                                isActive={hasRichTextValue(blockSettings.textValue)}
                                iconType={iconType}
                                customIcon={customIcon}
                                color={textColor}
                            />
                        )}
                        <RichTextEditor
                            isEditing={isEditing}
                            onTextChange={handleTextChange}
                            placeholder="Type your text here"
                            value={blockSettings.textValue}
                            plugins={plugins}
                            aria-label={EDITOR_LABEL}
                        />
                    </div>
                </div>
            </div>
        </StyleProvider>
    );
};
