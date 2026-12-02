/* (c) Copyright Frontify Ltd., all rights reserved. */

import { DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, closestCenter } from '@dnd-kit/core';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useDndSensors } from '@frontify/guideline-blocks-shared';
import { type CSSProperties, useState } from 'react';

import { DoDontItem, SortableDoDontItem } from '../DoDontItem';
import { type Item, type SortableDoDontItemProps } from '../types';

type SortableDoDontGridProps = {
    items: Item[];
    getItemProps: (item: Item) => SortableDoDontItemProps;
    columnGap: string;
    rowGap: string;
    className: string;
    style?: CSSProperties;
    testId: string;
    /** Names the grid for assistive technology and turns it into a `group`. Set it when the grid shows one type. */
    label?: string;
    onDragStart: () => void;
    onSort: (activeId: string, overId: string) => void;
};

// The "Auto" gutter is stored as `normal`, which has no pixel value.
const toPixels = (gap: string) => parseInt(gap, 10) || 0;

/**
 * A grid of items with its own drag context, so an item can only be sorted among the items of the same grid,
 * by pointer and by keyboard.
 */
export const SortableDoDontGrid = ({
    items,
    getItemProps,
    columnGap,
    rowGap,
    className,
    style,
    testId,
    label,
    onDragStart,
    onSort,
}: SortableDoDontGridProps) => {
    const [activeId, setActiveId] = useState<string | undefined>(undefined);
    const sensors = useDndSensors(toPixels(columnGap), toPixels(rowGap));
    const activeItem = items.find((item) => item.id === activeId);

    const handleDragStart = ({ active }: DragStartEvent) => {
        onDragStart();
        setActiveId(active.id as string);
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (over && active.id !== over.id) {
            onSort(active.id as string, over.id as string);
        }

        setActiveId(undefined);
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            modifiers={[restrictToParentElement]}
        >
            <SortableContext items={items} strategy={rectSortingStrategy}>
                <div
                    data-test-id={testId}
                    role={label ? 'group' : undefined}
                    aria-label={label}
                    className={className}
                    style={style}
                >
                    {items.map((item) => (
                        <SortableDoDontItem key={item.id} {...getItemProps(item)} />
                    ))}
                </div>
            </SortableContext>
            {activeItem ? (
                <DragOverlay>
                    <DoDontItem key={activeItem.id} isDragging {...getItemProps(activeItem)} />
                </DragOverlay>
            ) : null}
        </DndContext>
    );
};
