/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useBlockSettings, useEditorState } from '@frontify/app-bridge';
import { type BlockProps } from '@frontify/guideline-blocks-settings';
import { CssValueDisplay, StyleProvider, useElementWidth } from '@frontify/guideline-blocks-shared';
import { type ReactElement, useState } from 'react';

import blockScope from '../block-scope.json';

import { AddColorDivider, ColorFlyout, ColorTooltip, SquareBadgesRow } from './components';
import { parseGradientColorsToCss, toHex6or8String } from './helpers';
import { DEFAULTS } from './settings';
import { type GradientColor, type Settings, gradientHeightValues, gradientOrientationValues } from './types';

export const GradientBlock = ({ appBridge }: BlockProps): ReactElement => {
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const isEditing = useEditorState(appBridge);
    const {
        isOrientationCustom,
        orientationCustom,
        orientationSimple,
        isHeightCustom,
        heightCustom,
        heightSimple,
        displayCss,
    } = blockSettings;
    const gradientColors = blockSettings.gradientColors ?? DEFAULTS.gradientColors;
    const { ref: gradientBlockRef, width: blockWidth } = useElementWidth<HTMLDivElement>();
    const [currentlyEditingPosition, setCurrentlyEditingPosition] = useState<number>(0);
    const [showColorModal, setShowColorModal] = useState<boolean>(false);

    const setGradientColors = (colors: GradientColor[]) => {
        // oxlint-disable-next-line typescript/no-floating-promises
        setBlockSettings({
            gradientColors: colors,
        });
    };

    const gradientOrientation = isOrientationCustom
        ? orientationCustom
        : gradientOrientationValues[orientationSimple ?? DEFAULTS.orientationSimple];

    const gradientBlockHeight = isHeightCustom
        ? heightCustom
        : gradientHeightValues[heightSimple ?? DEFAULTS.heightSimple];

    const cssValue = parseGradientColorsToCss(gradientColors, gradientOrientation);

    return (
        <StyleProvider scope={blockScope.scope}>
            <div data-test-id="gradient-block" ref={gradientBlockRef}>
                <div className="tw-border tw-border-line-strong tw-rounded-medium tw-p-0.5">
                    <div
                        data-test-id="gradient-block-display"
                        className="tw-w-full tw-h-4 tw-rounded-medium"
                        style={{
                            height: gradientBlockHeight,
                            background: cssValue,
                        }}
                    />
                </div>
                {isEditing ? (
                    <div>
                        <AddColorDivider
                            blockWidth={blockWidth}
                            showColorModal={showColorModal}
                            setShowColorModal={setShowColorModal}
                            setCurrentlyEditingPosition={setCurrentlyEditingPosition}
                        />
                        {showColorModal && (
                            <ColorFlyout
                                appBridge={appBridge}
                                currentlyEditingPosition={currentlyEditingPosition}
                                gradientColors={gradientColors}
                                showColorModal={showColorModal}
                                setColors={setGradientColors}
                                setShowColorModal={setShowColorModal}
                            />
                        )}

                        {gradientColors.map((gradientColor) => (
                            <ColorTooltip
                                key={toHex6or8String(gradientColor.color) + gradientColor.position}
                                gradientColor={gradientColor}
                                gradientColors={gradientColors}
                                showColorModal={showColorModal}
                                setColors={setGradientColors}
                                setShowColorModal={setShowColorModal}
                                setCurrentlyEditingPosition={setCurrentlyEditingPosition}
                            />
                        ))}
                    </div>
                ) : (
                    blockWidth > 0 && (
                        <SquareBadgesRow
                            blockWidth={blockWidth}
                            gradientColors={gradientColors}
                            gradientOrientation={gradientOrientation}
                        />
                    )
                )}
                {displayCss && <CssValueDisplay cssValue={cssValue} placeholder="<add colors to generate CSS code>" />}
            </div>
        </StyleProvider>
    );
};
