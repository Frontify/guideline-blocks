/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useBlockSettings } from '@frontify/app-bridge';
import { type BlockProps, joinClassNames, toRgbaString } from '@frontify/guideline-blocks-settings';
import { StyleProvider } from '@frontify/guideline-blocks-shared';

import blockScope from '../block-scope.json';

import { DEFAULTS } from './settings';
import css from './styles.module.css';
import {
    DividerStyle,
    type Settings,
    dividerAlignmentClasses,
    dividerHeightValues,
    dividerStyleClasses,
} from './types';

export const DividerBlock = ({ appBridge }: BlockProps) => {
    const [blockSettings] = useBlockSettings<Settings>(appBridge);

    return (
        <StyleProvider scope={blockScope.scope}>
            <div
                data-test-id="divider-block"
                className={joinClassNames([
                    'tw-flex',
                    css.dividerBlock,
                    dividerAlignmentClasses[blockSettings.alignment ?? DEFAULTS.alignment],
                ])}
            >
                <div
                    data-test-id="divider-wrapper"
                    className="tw-flex tw-items-center tw-transition-all"
                    style={{
                        width: blockSettings.isWidthCustom ? blockSettings.widthCustom : blockSettings.widthSimple,
                        height: blockSettings.isHeightCustom
                            ? blockSettings.heightCustom
                            : dividerHeightValues[blockSettings.heightSimple ?? DEFAULTS.heightSimple],
                    }}
                >
                    <hr
                        data-test-id="divider-line"
                        className={joinClassNames([
                            'tw-border-t tw-m-0 tw-w-full',
                            dividerStyleClasses[
                                blockSettings.isLine === DividerStyle.Solid
                                    ? (blockSettings.style ?? DEFAULTS.style)
                                    : DividerStyle.NoLine
                            ],
                        ])}
                        style={{
                            borderTopWidth: blockSettings.thickness,
                            borderTopColor: blockSettings.color
                                ? toRgbaString(blockSettings.color)
                                : toRgbaString(DEFAULTS.color),
                        }}
                    />
                </div>
            </div>
        </StyleProvider>
    );
};
