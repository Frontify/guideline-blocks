/* (c) Copyright Frontify Ltd., all rights reserved. */

import { toHexString } from '@frontify/guideline-blocks-settings';
import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { DEFAULT_LINE_COLOR } from '../constants';
import { type AnimationCanvasProps, AnimationCurveType, ControlPoint, type Point, type Size } from '../types';

import { AnimationCurveCanvasGrid, Circle, Line } from './';

import '../styles.css';
export const getPositionWithinViewBoxFromAnimationPoint = (viewBox: Size, animationPoint: Point): Point => {
    return {
        x: viewBox.width * animationPoint.x,
        y: viewBox.height - animationPoint.y * viewBox.height,
    };
};

export const AnimationCanvas = ({
    animationFunction,
    lineColor = DEFAULT_LINE_COLOR,
    endpointColor,
    gridColor,
    showGrid,
    showEndPoints,
    showHandles = false,
    viewBox,
    title,
    setCanvasHeight,
    setAnimationFunction,
}: AnimationCanvasProps) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const animationCurvePathRef = useRef<SVGPathElement>(null);
    const [animationCurvePathLength, setAnimationCurvePathLength] = useState(0);
    const [scale, setScale] = useState(1);
    const [draggingPoint, setDraggingPoint] = useState<ControlPoint | null>(null);

    const handleColor = {
        red: 113,
        green: 89,
        blue: 215,
    };
    const startPoint: Point = { x: 0.0, y: viewBox.height };
    const startHandlePoint: Point = getPositionWithinViewBoxFromAnimationPoint(viewBox, {
        x: animationFunction.parameters.x1,
        y: animationFunction.parameters.y1,
    });

    const endPoint: Point = { x: viewBox.width, y: 0.0 };
    const endHandlePoint: Point = getPositionWithinViewBoxFromAnimationPoint(viewBox, {
        x: animationFunction.parameters.x2,
        y: animationFunction.parameters.y2,
    });

    const cubicBezier = `M ${startPoint.x}, ${startPoint.y} C ${startHandlePoint.x},${startHandlePoint.y} ${endHandlePoint.x},${endHandlePoint.y} ${endPoint.x}, ${endPoint.y}`;
    const animationCurvePathStyle = { '--curve-length': animationCurvePathLength } as CSSProperties;

    const updateScale = useCallback(() => {
        const svg = svgRef.current;

        if (svg) {
            setScale(svg.getBoundingClientRect().width / viewBox.width);
        }
    }, [viewBox.width]);

    useEffect(() => {
        const animationCurvePath = animationCurvePathRef.current;

        if (!animationCurvePath) {
            return;
        }

        setAnimationCurvePathLength(animationCurvePath.getTotalLength() * scale);
    }, [scale, animationFunction]);

    useEffect(() => {
        updateScale();
    }, [updateScale, viewBox.width, viewBox.height]);

    const latestRef = useRef({ animationFunction, setAnimationFunction, viewBox });
    useLayoutEffect(() => {
        latestRef.current = { animationFunction, setAnimationFunction, viewBox };
    });

    useEffect(() => {
        if (!draggingPoint) {
            return;
        }

        const handleMovePoint = (event: PointerEvent) => {
            const svg = svgRef.current;
            if (!svg) {
                return;
            }

            const { animationFunction, setAnimationFunction, viewBox } = latestRef.current;
            const svgBoundingBox = svg.getBoundingClientRect();

            const positionWithinViewBox: Point = {
                x: ((event.clientX - svgBoundingBox.left) * viewBox.width) / svgBoundingBox.width,
                y: ((event.clientY - svgBoundingBox.top) * viewBox.height) / svgBoundingBox.height,
            };

            const animationValues: Point = {
                x: Math.round(Math.max(Math.min(positionWithinViewBox.x / viewBox.width, 1), 0) * 100) / 100,
                y: Math.round((1 - positionWithinViewBox.y / viewBox.height) * 100) / 100,
            };

            setAnimationFunction?.({
                ...animationFunction,
                type: AnimationCurveType.Custom,
                parameters: {
                    ...animationFunction.parameters,
                    ...(draggingPoint === ControlPoint.Start
                        ? { x1: animationValues.x, y1: animationValues.y }
                        : { x2: animationValues.x, y2: animationValues.y }),
                },
            });
        };

        const handleDragEnd = () => {
            const { animationFunction, setAnimationFunction } = latestRef.current;
            setAnimationFunction?.(animationFunction);
            setDraggingPoint(null);
        };

        window.addEventListener('pointermove', handleMovePoint);
        window.addEventListener('pointerup', handleDragEnd);

        return () => {
            window.removeEventListener('pointermove', handleMovePoint);
            window.removeEventListener('pointerup', handleDragEnd);
        };
    }, [draggingPoint]);

    useEffect(() => {
        const svgNode = svgRef.current;
        if (!svgNode) {
            return;
        }
        const parentNode = svgNode.parentElement;

        const resizeObserver = new ResizeObserver(() => {
            updateScale();
            if (setCanvasHeight && parentNode) {
                setCanvasHeight(parentNode.getBoundingClientRect().height);
            }
        });

        resizeObserver.observe(svgNode);
        if (setCanvasHeight && parentNode) {
            resizeObserver.observe(parentNode, { box: 'border-box' });
        }

        return () => {
            resizeObserver.disconnect();
        };
    }, [updateScale, setCanvasHeight]);

    return (
        <svg
            viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
            ref={svgRef}
            className="tw-overflow-visible tw-w-full tw-select-none"
            role="img"
        >
            <title>{title ? title : 'Animation Curve'}</title>
            {showGrid && gridColor && <AnimationCurveCanvasGrid viewBox={viewBox} lineColor={gridColor} />}

            <path
                data-test-id="animation-curves-canvas-path"
                ref={animationCurvePathRef}
                className="animation-curve-path"
                style={animationCurvePathStyle}
                d={cubicBezier}
                fill="none"
                stroke={toHexString(lineColor || DEFAULT_LINE_COLOR)}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
            />

            {showHandles && (
                <>
                    <Line start={startPoint} end={startHandlePoint} dashed strokeColor={handleColor} />

                    <Circle
                        testId="startPoint"
                        center={startHandlePoint}
                        radius={5}
                        scale={scale}
                        isDraggable
                        fillColor={handleColor}
                        onPointerDown={() => setDraggingPoint(ControlPoint.Start)}
                    />

                    <Line start={endPoint} end={endHandlePoint} dashed strokeColor={handleColor} />

                    <Circle
                        testId="endpoint"
                        center={endHandlePoint}
                        radius={5}
                        scale={scale}
                        isDraggable
                        fillColor={handleColor}
                        onPointerDown={() => setDraggingPoint(ControlPoint.End)}
                    />
                </>
            )}

            {showEndPoints && endpointColor && (
                <>
                    <Circle
                        testId="animation-canvas-endpoint"
                        center={startPoint}
                        radius={3}
                        scale={scale}
                        fillColor={endpointColor}
                    />
                    <Circle
                        testId="animation-canvas-endpoint"
                        center={endPoint}
                        radius={3}
                        scale={scale}
                        fillColor={endpointColor}
                    />
                </>
            )}
        </svg>
    );
};
