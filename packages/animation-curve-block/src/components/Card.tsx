/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useSortable } from '@dnd-kit/sortable';
import { IconArrowMove, IconDotsHorizontal, IconTrashBin } from '@frontify/fondue/icons';
import {
    BlockItemWrapper,
    getBackgroundColorStyles,
    getBorderStyles,
    getRadiusStyles,
    hasRichTextValue,
    joinClassNames,
} from '@frontify/guideline-blocks-settings';
import { CssValueDisplay } from '@frontify/guideline-blocks-shared';
import { type CSSProperties, forwardRef, useCallback, useState } from 'react';

import {
    DEFAULT_ANIMATION_CANVAS_VIEWBOX,
    DEFAULT_BACKGROUND_COLOR,
    DEFAULT_BORDER_COLOR,
    DEFAULT_GRID_COLOR,
    DEFAULT_LINE_COLOR,
} from '../constants';
import { type AnimationCurve, type CardProps, type SortableCardProps } from '../types';

import { AnimationCanvas, AnimationCurveFlyout, CardText } from './';

const DEFAULT_CANVAS_TITLE = 'Animation Curve';

const isObject = (value: unknown): value is object => {
    return typeof value === 'object' && value !== null;
};

const isUnknownArray = (value: unknown): value is readonly unknown[] => {
    return Array.isArray(value);
};

const hasChildren = (value: unknown): value is { children: readonly unknown[] } => {
    return isObject(value) && 'children' in value && isUnknownArray(value.children);
};

const hasText = (value: unknown): value is { text: string } => {
    return isObject(value) && 'text' in value && typeof value.text === 'string';
};

const parseStoredJson: (text: string) => unknown = JSON.parse;

const getCanvasTitle = (title: string): string => {
    let parsed: unknown;

    try {
        parsed = parseStoredJson(title);
    } catch {
        return DEFAULT_CANVAS_TITLE;
    }

    if (!isUnknownArray(parsed)) {
        return DEFAULT_CANVAS_TITLE;
    }

    const [firstBlock] = parsed;

    if (!hasChildren(firstBlock)) {
        return DEFAULT_CANVAS_TITLE;
    }

    const [firstLeaf] = firstBlock.children;

    if (!hasText(firstLeaf) || firstLeaf.text.trim() === '') {
        return DEFAULT_CANVAS_TITLE;
    }

    return firstLeaf.text;
};

export const Card = forwardRef<HTMLDivElement, CardProps>(
    (
        {
            appBridge,
            animationCurve,
            isEditing,
            blockSettings,
            onUpdate,
            onDelete,
            setCanvasHeight,
            transformStyle = {},
            draggableProps = {},
            setActivatorNodeRef,
            isDragging = false,
            replaceWithPlaceholder = false,
        },
        ref
    ) => {
        const [isEditFlyoutOpen, setIsEditFlyoutOpen] = useState(false);
        const initialAnimationCurve = animationCurve;
        const [localAnimationCurve, setLocalAnimationCurve] = useState<AnimationCurve>(initialAnimationCurve);
        const {
            hasBorder,
            backgroundColor,
            borderStyle,
            borderWidth,
            borderColor,
            hasRadius,
            radiusChoice,
            radiusValue,
            hasGrid,
            hasEndpoints,
            lineColor,
            endpointsColor,
            gridColor,
            hasMotion,
            hasParameter,
            hasDuration,
            hasBackground,
            displayCss,
        } = blockSettings;

        const { title, description, animationFunction } = localAnimationCurve;
        const { parameters, duration } = animationFunction;

        const onTitleChange = useCallback(
            (title: string) => {
                setLocalAnimationCurve((current) => ({ ...current, title }));
                onUpdate(animationCurve.id, { title });
            },
            [animationCurve.id, onUpdate]
        );
        const onDescriptionChange = useCallback(
            (description: string) => {
                setLocalAnimationCurve((current) => ({ ...current, description }));
                onUpdate(animationCurve.id, { description });
            },
            [animationCurve.id, onUpdate]
        );

        const parametersString = `${parameters.x1}, ${parameters.y1}, ${parameters.x2}, ${parameters.y2}`;

        const textShown = hasRichTextValue(title) || hasRichTextValue(description) || isEditing;

        return (
            <div
                ref={ref}
                className={isDragging ? 'tw-bg-surface' : ''}
                style={{ ...transformStyle, ...(!isDragging ? { zIndex: undefined } : {}) }}
            >
                <BlockItemWrapper
                    isDragging={isDragging}
                    shouldHideWrapper={replaceWithPlaceholder || !isEditing}
                    shouldHideComponent={replaceWithPlaceholder}
                    toolbarItems={[
                        { type: 'dragHandle', icon: <IconArrowMove size={16} />, draggableProps, setActivatorNodeRef },
                        {
                            type: 'button',
                            icon: <IconTrashBin size={16} />,
                            tooltip: 'Delete Item',
                            onClick: () => onDelete(animationCurve.id),
                        },
                        {
                            type: 'button',
                            icon: <IconDotsHorizontal size={16} />,
                            tooltip: 'Edit Item',
                            onClick: () => setIsEditFlyoutOpen(true),
                        },
                    ]}
                    shouldBeShown={isEditFlyoutOpen || isDragging}
                >
                    <div
                        data-test-id="animation-curve-card"
                        data-motion={hasMotion && !isEditFlyoutOpen ? '' : undefined}
                        className={joinClassNames([
                            'animation-curve-card',
                            (textShown || hasParameter) && 'tw-pb-4',
                            'tw-flex tw-flex-col tw-relative',
                        ])}
                        style={{
                            ...(hasMotion &&
                                ({
                                    '--curve-duration': `${duration}s`,
                                    '--curve-easing': `cubic-bezier(${parametersString})`,
                                } as CSSProperties)),
                            ...(hasBorder &&
                                getBorderStyles(borderStyle, borderWidth, borderColor || DEFAULT_BORDER_COLOR)),
                            ...getRadiusStyles(radiusChoice, hasRadius, radiusValue),
                        }}
                    >
                        <AnimationCurveFlyout
                            animationCurve={localAnimationCurve}
                            initialAnimationFunction={initialAnimationCurve.animationFunction}
                            isFlyoutOpen={isEditFlyoutOpen}
                            onSave={(id) => {
                                onUpdate(id, localAnimationCurve);
                                setIsEditFlyoutOpen(false);
                            }}
                            onCancel={() => {
                                setLocalAnimationCurve(initialAnimationCurve);
                                setIsEditFlyoutOpen(false);
                            }}
                            onOpenChange={setIsEditFlyoutOpen}
                            onAnimationCurveChange={setLocalAnimationCurve}
                        />
                        <div
                            data-test-id="animation-curves-canvas-wrapper"
                            className={joinClassNames([
                                (hasBorder || hasBackground) && 'tw-px-5 tw-py-4',
                                hasBorder && '!tw-rounded-b-none',
                            ])}
                            style={{
                                ...(hasBackground && {
                                    ...getBackgroundColorStyles(backgroundColor || DEFAULT_BACKGROUND_COLOR),
                                    ...getRadiusStyles(radiusChoice, hasRadius, radiusValue),
                                }),
                            }}
                        >
                            <AnimationCanvas
                                animationFunction={animationFunction}
                                showGrid={hasGrid}
                                showEndPoints={hasEndpoints}
                                lineColor={lineColor || DEFAULT_LINE_COLOR}
                                endpointColor={endpointsColor || DEFAULT_LINE_COLOR}
                                gridColor={gridColor || DEFAULT_GRID_COLOR}
                                viewBox={DEFAULT_ANIMATION_CANVAS_VIEWBOX}
                                setCanvasHeight={setCanvasHeight}
                                title={getCanvasTitle(title ?? '')}
                            />
                        </div>
                        {textShown && (
                            <CardText
                                appBridge={appBridge}
                                title={title ?? ''}
                                description={description ?? ''}
                                hasBorder={hasBorder}
                                setTitle={onTitleChange}
                                setDescription={onDescriptionChange}
                                isEditing={isEditing}
                            />
                        )}
                        <div className={joinClassNames([hasBorder && 'tw-px-4', 'tw-text-small tw-text-primary'])}>
                            {hasParameter && (
                                <p
                                    data-test-id="animation-curve-card-parameters"
                                    className={joinClassNames([
                                        'tw-flex tw-items-center tw-my-0.5',
                                        !textShown && 'tw-mt-4',
                                    ])}
                                >
                                    {parametersString}
                                </p>
                            )}
                            {hasDuration && <p data-test-id="animation-curve-card-duration">Duration: {duration} s</p>}
                        </div>

                        {displayCss && <CssValueDisplay cssValue={`cubic-bezier(${parametersString})`} />}
                    </div>
                </BlockItemWrapper>
                <div
                    className={joinClassNames([
                        !replaceWithPlaceholder && 'tw-hidden',
                        'tw-absolute tw-h-full tw-left-0 tw-top-0 tw-w-full tw-border-2 tw-border-highlight tw-border-dashed tw-rounded-[4px] tw-bg-container-highlight-hover',
                    ])}
                />
            </div>
        );
    }
);

Card.displayName = 'Card';

export const SortableCard = (props: SortableCardProps) => {
    const { animationCurve, isEditing } = props;
    const { id } = animationCurve;
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    const transformStyle = {
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : '',
        transition,
        zIndex: isDragging ? 2 : 1,
    };

    const draggableProps = isEditing ? { ...attributes, ...listeners } : {};

    return (
        <Card
            ref={setNodeRef}
            {...props}
            isDragging={isDragging}
            setActivatorNodeRef={setActivatorNodeRef}
            replaceWithPlaceholder={isDragging}
            transformStyle={transformStyle}
            draggableProps={draggableProps}
        />
    );
};
