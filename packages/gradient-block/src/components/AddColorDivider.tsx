/* (c) Copyright Frontify Ltd., all rights reserved. */

import { Divider } from '@frontify/fondue/components';
import { type MouseEvent, useState } from 'react';

import { type AddColorDividerProps } from '../types';

import { AddColorButton } from './AddColorButton';

const ADD_BUTTON_HALF_WIDTH = 16 / 2;

export const AddColorDivider = ({
    blockWidth,
    showColorModal,
    setShowColorModal,
    setCurrentlyEditingPosition,
}: AddColorDividerProps) => {
    const [addButtonPositionLeft, setAddButtonPositionLeft] = useState<number>(0);
    const [showAddButton, setShowAddButton] = useState<boolean>(false);

    const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
        if (showColorModal) {
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const { clientX } = event.nativeEvent;
        const relativeMouseX = clientX - rect.x;

        if (relativeMouseX >= 0 && relativeMouseX <= rect.width) {
            setAddButtonPositionLeft(relativeMouseX - ADD_BUTTON_HALF_WIDTH);
            setShowAddButton(true);
        } else {
            setShowAddButton(false);
        }
    };

    return (
        <div className="tw-relative">
            <div
                data-test-id="gradient-block-divider"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setShowAddButton(false)}
            >
                <Divider />
                {showAddButton && blockWidth > 0 && (
                    <AddColorButton
                        blockWidth={blockWidth}
                        positionLeft={addButtonPositionLeft}
                        setShowColorModal={setShowColorModal}
                        setCurrentlyEditingPosition={setCurrentlyEditingPosition}
                    />
                )}
            </div>
        </div>
    );
};
