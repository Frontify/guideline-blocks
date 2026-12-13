/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, closestCenter } from '@dnd-kit/core';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';
import { useBlockSettings, useEditorState } from '@frontify/app-bridge';
import { type BlockProps, gutterSpacingStyleMap } from '@frontify/guideline-blocks-settings';
import { StyleProvider, useDndSensors } from '@frontify/guideline-blocks-shared';
import { useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { BlankSlate, Card, SortableCard } from './components';
import { gridClasses } from './constants';
import { type AnimationCurve, type AnimationCurvePatch, type Settings } from './types';

export const AnimationCurveBlock = ({ appBridge }: BlockProps) => {
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const [activeItem, setActiveItem] = useState<AnimationCurve | null>(null);
    const [canvasHeight, setCanvasHeight] = useState(0);
    const { content, hasCustomSpacing, spacingCustom, spacingChoice, columns, hasBorder } = blockSettings;
    const [localItems, setLocalItems] = useState<AnimationCurve[]>(content ?? []);
    const localItemsRef = useRef(localItems);
    const isEditing = useEditorState(appBridge);
    const gap = hasCustomSpacing ? spacingCustom : gutterSpacingStyleMap[spacingChoice];
    const gapNumber = Number.parseInt(gap ?? '0');
    const sensors = useDndSensors(gapNumber, gapNumber);

    const replaceLocalItems = (items: AnimationCurve[]) => {
        localItemsRef.current = items;
        setLocalItems(items);
    };

    const deleteAnimationCurve = (id: string) => {
        const newContent = localItemsRef.current.filter((animationCurve) => animationCurve.id !== id);
        replaceLocalItems(newContent);
        // oxlint-disable-next-line typescript/no-floating-promises
        setBlockSettings({ content: newContent });
    };

    const updateAnimationCurve = (id: string, animationCurvePatch: AnimationCurvePatch): void => {
        const updatedContent = localItemsRef.current.map((item) => {
            if (item.id !== id) {
                return item;
            }

            return { ...item, ...animationCurvePatch };
        });
        replaceLocalItems(updatedContent);
        // oxlint-disable-next-line typescript/no-floating-promises
        setBlockSettings({ content: updatedContent });
    };

    const handleDragStart = (event: DragStartEvent) => {
        const activeCard = localItemsRef.current.find((item) => item.id === event.active.id);
        setActiveItem(activeCard ?? null);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = localItemsRef.current.findIndex((i) => i.id === active.id);
            const newIndex = localItemsRef.current.findIndex((i) => i.id === over.id);
            const content = arrayMove(localItemsRef.current, oldIndex, newIndex);
            replaceLocalItems(content);
            setActiveItem(null);
            // oxlint-disable-next-line typescript/no-floating-promises
            setBlockSettings({ content });
        }
    };

    return (
        <StyleProvider scope={blockScope.scope}>
            <div className="tw-@container">
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                    onDragStart={handleDragStart}
                    modifiers={[restrictToParentElement]}
                >
                    <div
                        data-test-id="animation-curve-block"
                        className={`tw-grid tw-auto-rows-auto ${gridClasses[columns]}`}
                        style={{
                            gap,
                        }}
                    >
                        <SortableContext items={localItems} strategy={rectSortingStrategy}>
                            {localItems?.map((animationCurve) => (
                                <SortableCard
                                    appBridge={appBridge}
                                    key={animationCurve.id}
                                    animationCurve={animationCurve}
                                    isEditing={isEditing}
                                    blockSettings={blockSettings}
                                    onDelete={deleteAnimationCurve}
                                    onUpdate={updateAnimationCurve}
                                    setCanvasHeight={setCanvasHeight}
                                />
                            ))}
                            <DragOverlay>
                                {activeItem && (
                                    <Card
                                        appBridge={appBridge}
                                        key={activeItem.id}
                                        animationCurve={activeItem}
                                        isEditing={isEditing}
                                        isDragging
                                        blockSettings={blockSettings}
                                        onDelete={deleteAnimationCurve}
                                        onUpdate={updateAnimationCurve}
                                        setCanvasHeight={setCanvasHeight}
                                    />
                                )}
                            </DragOverlay>
                        </SortableContext>
                        {isEditing && (
                            <BlankSlate
                                key={localItems.length}
                                appBridge={appBridge}
                                content={localItems}
                                hasBorder={hasBorder}
                                setLocalItems={replaceLocalItems}
                                setBlockSettings={setBlockSettings}
                                canvasHeight={canvasHeight}
                            />
                        )}
                    </div>
                </DndContext>
            </div>
        </StyleProvider>
    );
};
