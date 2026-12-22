/* (c) Copyright Frontify Ltd., all rights reserved. */

import { withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { BorderStyle, GutterSpacing, Radius, TextStyles, convertToRteValue } from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AnimationCurveBlock } from './AnimationCurveBlock';
import { type AnimationCurve, AnimationCurveType, defaultAnimationCurveTypeValues } from './types';

const BLOCK_TEST_ID = 'animation-curve-block';
const CARD_TEST_ID = 'animation-curve-card';
const CARD_DURATION_TEST_ID = 'animation-curve-card-duration';
const CARD_PARAMETERS_TEST_ID = 'animation-curve-card-parameters';
const BLANK_SLATE_TEST_ID = 'blank-slate';
const BLANK_SLATE_BUTTON_TEST_ID = 'block-inject-button';
const CANVAS_GRID_TEST_ID = 'animation-curves-grid';
const CANVAS_LINE_TEST_ID = 'animation-curves-line';
const CANVAS_ENDPOINT_TEST_ID = 'animation-canvas-endpoint';
const CANVAS_WRAPPER_TEST_ID = 'animation-curves-canvas-wrapper';
const CANVAS_PATH_TEST_ID = 'animation-curves-canvas-path';
const BLOCK_ITEM_WRAPPER_TEST_ID = 'block-item-wrapper';
const TOOLBAR_BUTTON_TEST_ID = 'block-item-wrapper-toolbar-btn';
const BUTTON_TEST_ID = 'fondue-button';
const SELECT_TEST_ID = 'fondue-select';
const CSS_VALUE_TEST_ID = 'css-value-display';
const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const DEFAULT_CANVAS_TITLE = 'Animation Curve';

class AnimationCurveDummy {
    static with(id = '1'): AnimationCurve {
        return {
            id,
            title: convertToRteValue(TextStyles.heading3, `Animation Title ${id}`),
            description: convertToRteValue('p', `Animation Description ${id}`),
            animationFunction: {
                type: AnimationCurveType.EaseIn,
                parameters: { x1: 0.42, y1: 0, x2: 1, y2: 1 },
                duration: 10,
            },
        };
    }
}

const RED = { red: 255, green: 0, blue: 0 };
const RED_HEX = '#ff0000';
const RICH_TEXT_SAVE_WAIT_MS = 600;

const renderAnimationCurveBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [AnimationCurveBlockWithStubs, appBridge] = withAppBridgeBlockStubs(AnimationCurveBlock, appBridgeProps);
    const utils = render(<AnimationCurveBlockWithStubs />);
    return { ...utils, appBridge };
};

const getCardToolbar = (cardIndex: number) => {
    const blockItemWrapper = screen.getAllByTestId(BLOCK_ITEM_WRAPPER_TEST_ID)[cardIndex];
    const [dragHandle, deleteButton, editButton] = within(blockItemWrapper).getAllByTestId(TOOLBAR_BUTTON_TEST_ID);
    return { dragHandle, deleteButton, editButton };
};

const openBlankSlateFlyout = async () => {
    await userEvent.click(screen.getByTestId(BLANK_SLATE_BUTTON_TEST_ID));
    return screen.findByRole('dialog');
};

const getFlyoutButtons = (flyout: HTMLElement) => {
    const [cancelButton, saveButton] = within(flyout).getAllByTestId(BUTTON_TEST_ID);
    return { cancelButton, saveButton };
};

const getParameterInputs = (flyout: HTMLElement) => {
    const [x1Input, y1Input, x2Input, y2Input] = within(flyout).getAllByRole('spinbutton');
    return { x1Input, y1Input, x2Input, y2Input };
};

const selectCurveFromDropdown = async (flyout: HTMLElement, curveTitle: string) => {
    await userEvent.click(within(flyout).getByTestId(SELECT_TEST_ID));
    await userEvent.click(await screen.findByRole('option', { name: curveTitle }));
};

const typeIntoInput = async (input: HTMLElement, value: string) => {
    await userEvent.clear(input);
    await userEvent.type(input, value);
};

// user-event neither steps number inputs on ArrowDown nor keeps a leading '-' typed into a controlled number input.
const pasteNegativeValue = async (input: HTMLElement) => {
    await userEvent.tripleClick(input);
    await userEvent.paste('-1');
};

const stubReactiveIsEditing = (appBridge: ReturnType<typeof withAppBridgeBlockStubs>[1], initial: boolean) => {
    let isEditing = initial;
    const listeners = new Set<() => void>();

    appBridge.context.withArgs('isEditing').callsFake(() => {
        return {
            get: () => isEditing,
            subscribe: (listener: () => void) => {
                listeners.add(listener);

                return () => {
                    listeners.delete(listener);
                };
            },
        };
    });

    return (next: boolean) => {
        isEditing = next;

        for (const listener of listeners) {
            listener();
        }
    };
};

const curveWithTitle = (title: string, description = ''): AnimationCurve => {
    return {
        ...AnimationCurveDummy.with(),
        title,
        description,
    };
};

const curveWithRuntimeTitle = (title: unknown, description: string) => {
    return {
        ...AnimationCurveDummy.with(),
        title,
        description,
    };
};

const titleJson = (children: unknown[]) => {
    return JSON.stringify([{ type: 'heading3', children }]);
};

// The rich text editor saves after a debounce, so wait it out inside the act scope.
const waitForRichTextSave = () => new Promise((resolve) => setTimeout(resolve, RICH_TEXT_SAVE_WAIT_MS));

const listItemContent = (text: string) => ({ type: 'lic', children: [{ text }] });
const listItem = (text: string) => ({ type: 'li', children: [listItemContent(text)] });

const getWindowPointerListenerCalls = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.filter(([type]) => type === 'pointermove' || type === 'pointerup');

const getCard = () => screen.getByTestId(CARD_TEST_ID);

const canvasTitle = (card: HTMLElement) => within(card).getByRole('img');

const findEditableField = (card: HTMLElement, placeholder: string) => {
    return waitFor(() => {
        const field = card.querySelector<HTMLElement>(`[aria-placeholder="${placeholder}"]`);

        if (!field) {
            throw new Error(`Field "${placeholder}" is missing`);
        }

        return field;
    });
};

const findTitleField = (card: HTMLElement) => findEditableField(card, 'Add a title');

const findDescriptionField = (card: HTMLElement) => findEditableField(card, 'Add a description');

const isUnknownArray = (value: unknown): value is readonly unknown[] => {
    return Array.isArray(value);
};

const readSavedText = (settings: unknown, field: 'title' | 'description'): string | undefined => {
    if (typeof settings !== 'object' || settings === null || !('content' in settings)) {
        return undefined;
    }

    if (!isUnknownArray(settings.content)) {
        return undefined;
    }

    const [curve] = settings.content;

    if (typeof curve !== 'object' || curve === null) {
        return undefined;
    }

    if (field === 'title' && 'title' in curve && typeof curve.title === 'string') {
        return curve.title;
    }

    if (field === 'description' && 'description' in curve && typeof curve.description === 'string') {
        return curve.description;
    }

    return undefined;
};

describe('AnimationCurve Block', () => {
    beforeEach(() => {
        stubIntersectingObserver();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should render an animation curve block with the default values', () => {
        renderAnimationCurveBlock();
        expect(screen.getByTestId(BLOCK_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(CSS_VALUE_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render an animation curve block in edit mode only showing blank slate', () => {
        renderAnimationCurveBlock({ editorState: true });
        expect(screen.getByTestId(BLANK_SLATE_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(CARD_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render in a 4 col grid', () => {
        renderAnimationCurveBlock({ blockSettings: { columns: 4 } });
        // The column count per width is driven by container queries, which happy-dom can't evaluate.
        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveClass(
            'tw-grid-cols-1',
            '@xs:tw-grid-cols-2',
            '@sm:tw-grid-cols-3',
            '@md:tw-grid-cols-4'
        );
    });

    it('should render with a large spacing', () => {
        renderAnimationCurveBlock({ blockSettings: { columns: 2, spacingChoice: GutterSpacing.L } });
        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveStyle({ gap: '50px' });
    });

    it('should render with a custom spacing of 42px', () => {
        renderAnimationCurveBlock({
            blockSettings: { columns: 2, hasCustomSpacing: true, spacingCustom: '42px' },
        });
        expect(screen.getByTestId(BLOCK_TEST_ID)).toHaveStyle({ gap: '42px' });
    });

    it('should render two animation curves with a curve', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with(), AnimationCurveDummy.with('2')] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
    });

    it('should render with the duration on the card', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasDuration: true },
        });
        expect(screen.getByTestId(CARD_DURATION_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the duration on the card', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasDuration: false },
        });
        expect(screen.queryByTestId(CARD_DURATION_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render with the parameter on the card', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasParameter: true },
        });
        expect(screen.getByTestId(CARD_PARAMETERS_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the parameter on the card', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasParameter: false },
        });
        expect(screen.queryByTestId(CARD_PARAMETERS_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render one animation curve with a background color with padding', () => {
        renderAnimationCurveBlock({
            blockSettings: {
                content: [AnimationCurveDummy.with()],
                hasBackground: true,
                backgroundColor: RED,
            },
        });
        const canvasWrapper = screen.getByTestId(CANVAS_WRAPPER_TEST_ID);
        expect(canvasWrapper).toHaveClass('tw-px-5', 'tw-py-4');
        expect(canvasWrapper).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    });

    it('should render one animation curve with a dashed border, padding', () => {
        renderAnimationCurveBlock({
            blockSettings: {
                content: [AnimationCurveDummy.with()],
                hasBorder: true,
                borderStyle: BorderStyle.Dashed,
                borderColor: RED,
                borderWidth: 2,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({
            borderStyle: 'dashed',
            borderWidth: '2px',
            borderColor: 'rgb(255, 0, 0)',
        });
        expect(screen.getByTestId(CANVAS_WRAPPER_TEST_ID)).toHaveClass('tw-px-5', 'tw-py-4');
    });

    it('should render one animation curve with a solid border, radius, padding', () => {
        renderAnimationCurveBlock({
            blockSettings: {
                content: [AnimationCurveDummy.with()],
                hasBorder: true,
                borderStyle: BorderStyle.Dashed,
                borderColor: RED,
                borderWidth: 2,
                radiusChoice: Radius.Large,
            },
        });
        const card = screen.getByTestId(CARD_TEST_ID);
        expect(card).toHaveStyle({ borderStyle: 'dashed', borderWidth: '2px', borderColor: 'rgb(255, 0, 0)' });
        expect(card).toHaveStyle({ borderRadius: '12px' });
        expect(screen.getByTestId(CANVAS_WRAPPER_TEST_ID)).toHaveClass('tw-px-5', 'tw-py-4');
    });

    it('should render one animation curve with a solid border, custom radius, padding', () => {
        renderAnimationCurveBlock({
            blockSettings: {
                content: [AnimationCurveDummy.with()],
                hasBorder: true,
                borderStyle: BorderStyle.Dashed,
                borderColor: RED,
                borderWidth: 2,
                hasRadius: true,
                radiusValue: '42px',
            },
        });
        const card = screen.getByTestId(CARD_TEST_ID);
        expect(card).toHaveStyle({ borderStyle: 'dashed', borderWidth: '2px', borderColor: 'rgb(255, 0, 0)' });
        expect(card).toHaveStyle({ borderRadius: '42px' });
        expect(screen.getByTestId(CANVAS_WRAPPER_TEST_ID)).toHaveClass('tw-px-5', 'tw-py-4');
    });

    it('should render the animation curve block with background, border radius and no border, the card and the canvas wrapper should have the border radius', () => {
        renderAnimationCurveBlock({
            blockSettings: {
                content: [AnimationCurveDummy.with()],
                hasBackground: true,
                backgroundColor: RED,
                hasBorder: false,
                hasRadius: true,
                radiusValue: '42px',
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ borderRadius: '42px' });
        expect(screen.getByTestId(CANVAS_WRAPPER_TEST_ID)).toHaveStyle({ borderRadius: '42px' });
    });

    it('should render one animation curve with a red line', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], lineColor: RED },
        });
        expect(screen.getByTestId(CANVAS_PATH_TEST_ID)).toHaveAttribute('stroke', RED_HEX);
    });

    it('should render one animation curve without the grid', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasGrid: false },
        });
        expect(screen.queryByTestId(CANVAS_GRID_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render one animation curve with endpoints', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasEndpoints: true, endpointsColor: RED },
        });
        const endpoints = screen.getAllByTestId(CANVAS_ENDPOINT_TEST_ID);
        expect(endpoints).toHaveLength(2);
        for (const endpoint of endpoints) {
            expect(endpoint).toHaveAttribute('fill', RED_HEX);
        }
    });

    it('should render one animation curve with a grid and custom grid color', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasGrid: true, gridColor: RED },
        });
        expect(screen.getByTestId(CANVAS_GRID_TEST_ID)).toBeInTheDocument();
        for (const line of screen.getAllByTestId(CANVAS_LINE_TEST_ID)) {
            expect(line).toHaveAttribute('stroke', RED_HEX);
        }
    });

    it('should render one animation with motions', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], hasMotion: true },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveAttribute('data-motion');
        expect(screen.getByTestId(CANVAS_PATH_TEST_ID)).toHaveClass('animation-curve-path');
    });

    it.each([true, false])('should not re-render on hover when hasMotion is %s', async (hasMotion) => {
        const [AnimationCurveBlockWithStubs] = withAppBridgeBlockStubs(AnimationCurveBlock, {
            blockSettings: { content: [AnimationCurveDummy.with()], hasMotion },
        });
        const onRender = vi.fn();
        render(
            <Profiler id="animation-curve-block" onRender={onRender}>
                <AnimationCurveBlockWithStubs />
            </Profiler>
        );
        const card = screen.getByTestId(CARD_TEST_ID);
        await screen.findAllByTestId('rte-content-html');
        onRender.mockClear();

        await userEvent.hover(card);
        await userEvent.unhover(card);

        expect(onRender).not.toHaveBeenCalled();
        if (hasMotion) {
            expect(card).toHaveAttribute('data-motion');
        } else {
            expect(card).not.toHaveAttribute('data-motion');
        }
    });

    it('should render in edit mode with the blank slate button height of 82px', () => {
        renderAnimationCurveBlock({ editorState: true });
        expect(screen.getByTestId(BLANK_SLATE_BUTTON_TEST_ID).parentElement).toHaveStyle({ height: '82px' });
    });

    it('should delete the last animation curve', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: {
                content: [AnimationCurveDummy.with(), AnimationCurveDummy.with('2'), AnimationCurveDummy.with('3')],
            },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(3);

        await userEvent.click(getCardToolbar(2).deleteButton);

        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
        });
    });

    it('should keep both deletions when two cards are deleted before a re-render', () => {
        const { appBridge } = renderAnimationCurveBlock({
            editorState: true,
            blockSettings: {
                content: [AnimationCurveDummy.with(), AnimationCurveDummy.with('2'), AnimationCurveDummy.with('3')],
            },
        });
        const { deleteButton: deleteFirst } = getCardToolbar(0);
        const { deleteButton: deleteSecond } = getCardToolbar(1);

        act(() => {
            fireEvent.click(deleteFirst);
            fireEvent.click(deleteSecond);
        });

        expect(appBridge.updateBlockSettings.lastCall.args[0]).toEqual({ content: [AnimationCurveDummy.with('3')] });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);
    });

    // TODO(vitest-migration): 'should have an animation curve that is draggable' dropped — dnd-kit pointer drag needs real layout (getBoundingClientRect) for collision detection.
    // TODO(vitest-migration): 'should move the first animation curve to fourth position by keyboard' and 'should move the fourth animation curve to first position by keyboard' dropped — dnd-kit's keyboard sensor computes the next position from measured element rects, which are all zero in happy-dom.

    it('should add a new animation curve', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);

        const flyout = await openBlankSlateFlyout();
        await userEvent.click(getFlyoutButtons(flyout).saveButton);

        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
        });
    });

    it('should not add an animation curve after pressing cancel', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);

        const flyout = await openBlankSlateFlyout();
        await userEvent.click(getFlyoutButtons(flyout).cancelButton);

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);
    });

    it('should add a custom animation curve', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);

        const flyout = await openBlankSlateFlyout();
        await selectCurveFromDropdown(flyout, 'Custom');
        await userEvent.click(getFlyoutButtons(flyout).saveButton);

        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
        });
    });

    it('should update the input fields when a curve is selected from the dropdown', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);

        const flyout = await openBlankSlateFlyout();
        await selectCurveFromDropdown(flyout, 'Ease in (Sine)');

        const { x1, y1, x2, y2 } = defaultAnimationCurveTypeValues[AnimationCurveType.EaseInSine];
        const { x1Input, y1Input, x2Input, y2Input } = getParameterInputs(flyout);
        expect(x1Input).toHaveValue(x1);
        expect(y1Input).toHaveValue(y1);
        expect(x2Input).toHaveValue(x2);
        expect(y2Input).toHaveValue(y2);
    });

    it('should edit an existing animation curve so that it is a custom animation curve', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);

        await userEvent.click(getCardToolbar(0).editButton);
        const flyout = await screen.findByRole('dialog');
        await selectCurveFromDropdown(flyout, 'Custom');
        await userEvent.click(getFlyoutButtons(flyout).saveButton);

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(1);
    });

    it.each([false, true])(
        'should not attach window pointer listeners while no handle is dragged (edit mode: %s)',
        async (editorState) => {
            const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
            renderAnimationCurveBlock({
                editorState,
                blockSettings: { content: [AnimationCurveDummy.with(), AnimationCurveDummy.with('2')] },
            });

            if (editorState) {
                await userEvent.click(getCardToolbar(0).editButton);
                await screen.findByRole('dialog');
            }

            expect(getWindowPointerListenerCalls(addEventListenerSpy)).toHaveLength(0);
        }
    );

    it.each([
        { handle: 'startPoint', expected: { x1: 0.2, y1: 0.25, x2: 1, y2: 1 }, movedInput: 'x1Input' },
        { handle: 'endpoint', expected: { x1: 0.42, y1: 0, x2: 0.2, y2: 0.25 }, movedInput: 'x2Input' },
    ] as const)(
        'should attach window pointer listeners only while the $handle handle is dragged',
        async ({ handle, expected, movedInput }) => {
            vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
                DOMRect.fromRect({ x: 0, y: 0, width: 450, height: 200 })
            );
            const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
            const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
            renderAnimationCurveBlock({
                editorState: true,
                blockSettings: { content: [AnimationCurveDummy.with()] },
            });

            await userEvent.click(getCardToolbar(0).editButton);
            const flyout = await screen.findByRole('dialog');

            fireEvent.pointerDown(within(flyout).getByTestId(handle));
            expect(getWindowPointerListenerCalls(addEventListenerSpy)).toHaveLength(2);

            fireEvent.pointerMove(window, { clientX: 225, clientY: 50 });
            fireEvent.pointerMove(window, { clientX: 90, clientY: 150 });
            expect(getWindowPointerListenerCalls(addEventListenerSpy)).toHaveLength(2);

            const inputs = getParameterInputs(flyout);
            await waitFor(() => {
                expect(inputs[movedInput]).toHaveValue(0.2);
            });
            expect(inputs.x1Input).toHaveValue(expected.x1);
            expect(inputs.y1Input).toHaveValue(expected.y1);
            expect(inputs.x2Input).toHaveValue(expected.x2);
            expect(inputs.y2Input).toHaveValue(expected.y2);

            fireEvent.pointerUp(window);
            await waitFor(() => {
                expect(getWindowPointerListenerCalls(removeEventListenerSpy)).toHaveLength(2);
            });
            expect(getWindowPointerListenerCalls(addEventListenerSpy)).toHaveLength(2);

            fireEvent.pointerMove(window, { clientX: 450, clientY: 0 });
            expect(inputs[movedInput]).toHaveValue(0.2);
        }
    );

    it('should add two animation curves and delete one of them', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });

        await userEvent.click(getFlyoutButtons(await openBlankSlateFlyout()).saveButton);
        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
        });

        await userEvent.click(getFlyoutButtons(await openBlankSlateFlyout()).saveButton);
        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(3);
        });

        await userEvent.click(getCardToolbar(2).deleteButton);
        await waitFor(() => {
            expect(screen.getAllByTestId(CARD_TEST_ID)).toHaveLength(2);
        });
    });

    it('should not allow saving an animation curve with x1 or x2 outside of 0 to 1', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });

        await userEvent.click(getCardToolbar(0).editButton);
        const flyout = await screen.findByRole('dialog');
        const { saveButton } = getFlyoutButtons(flyout);
        const { x1Input, x2Input } = getParameterInputs(flyout);

        await typeIntoInput(x1Input, '1.1');
        expect(saveButton).toBeDisabled();
        await typeIntoInput(x1Input, '0.25');
        expect(saveButton).not.toBeDisabled();
        await pasteNegativeValue(x1Input);
        expect(saveButton).toBeDisabled();
        await typeIntoInput(x1Input, '0.25');
        expect(saveButton).not.toBeDisabled();

        await typeIntoInput(x2Input, '1.1');
        expect(saveButton).toBeDisabled();
        await typeIntoInput(x2Input, '0.25');
        expect(saveButton).not.toBeDisabled();
        await pasteNegativeValue(x2Input);
        expect(saveButton).toBeDisabled();
    });

    it('should show the correct cubic-bezier values of an ease in animation curve', () => {
        renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()], displayCss: true },
        });
        const cssValues = screen.getAllByTestId(CSS_VALUE_TEST_ID);
        expect(cssValues).toHaveLength(1);
        expect(cssValues[0]).toHaveTextContent('cubic-bezier(0.42, 0, 1, 1)');
    });

    it('should render the title and description in view mode and hide them when both are empty', () => {
        const { unmount } = renderAnimationCurveBlock({
            blockSettings: { content: [AnimationCurveDummy.with()] },
        });
        const card = getCard();
        const content = within(card).getAllByTestId(RTE_CONTENT_HTML_TEST_ID);

        expect(content).toHaveLength(2);
        expect(content[0]).toHaveTextContent('Animation Title 1');
        expect(content[1]).toHaveTextContent('Animation Description 1');
        expect(within(card).queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
        expect(canvasTitle(card)).toHaveAccessibleName('Animation Title 1');

        unmount();
        renderAnimationCurveBlock({
            blockSettings: { content: [curveWithTitle('')] },
        });

        expect(screen.queryByTestId(RTE_CONTENT_HTML_TEST_ID)).not.toBeInTheDocument();
        expect(canvasTitle(getCard())).toHaveAccessibleName(DEFAULT_CANVAS_TITLE);
    });

    it('should mount title and description editors with placeholders when the card text is empty', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [curveWithTitle('')] },
        });
        const card = getCard();

        expect(await within(card).findAllByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveLength(2);
        expect(card.querySelector('[aria-placeholder="Add a title"]')).toBeInTheDocument();
        expect(card.querySelector('[aria-placeholder="Add a description"]')).toBeInTheDocument();
        expect(within(card).queryByTestId(RTE_CONTENT_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should save a blurred title and show it on the canvas', async () => {
        const { appBridge } = renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [curveWithTitle('')] },
        });
        const card = getCard();
        const titleField = await findTitleField(card);

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(titleField);
        await userEvent.type(titleField, 'Ease In');
        expect(appBridge.updateBlockSettings.called).toBe(false);

        titleField.blur();

        await waitFor(() => {
            expect(readSavedText(appBridge.updateBlockSettings.lastCall.args[0], 'title')).toContain('Ease In');
        });
        expect(canvasTitle(card)).toHaveAccessibleName('Ease In');
    });

    it('should convert typographic shortcuts typed in the title to an em dash', async () => {
        const { appBridge } = renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [curveWithTitle('')] },
        });
        const card = getCard();
        const titleField = await findTitleField(card);

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(titleField);
        await userEvent.type(titleField, 'a -- b');

        titleField.blur();

        await waitFor(() => {
            expect(readSavedText(appBridge.updateBlockSettings.lastCall.args[0], 'title')).toContain('—');
        });
        expect(readSavedText(appBridge.updateBlockSettings.lastCall.args[0], 'title')).not.toContain('--');
    });

    it('should save both the title and the description when editing ends', async () => {
        const [AnimationCurveBlockWithStubs, appBridge] = withAppBridgeBlockStubs(AnimationCurveBlock, {
            editorState: true,
            blockSettings: { content: [curveWithTitle('')] },
        });
        const setEditing = stubReactiveIsEditing(appBridge, true);
        render(<AnimationCurveBlockWithStubs />);
        const card = getCard();
        const titleField = await findTitleField(card);
        const descriptionField = await findDescriptionField(card);

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(titleField);
        await userEvent.type(titleField, 'Ease Out');

        // One act scope defers re-renders, so both saves are built from the same render-time content.
        await act(async () => {
            await userEvent.click(descriptionField);
            await userEvent.type(descriptionField, 'Slow end');
            setEditing(false);
        });

        await waitFor(() => {
            expect(appBridge.updateBlockSettings.called).toBe(true);
        });
        const lastSettings = appBridge.updateBlockSettings.lastCall.args[0];
        expect(readSavedText(lastSettings, 'title')).toContain('Ease Out');
        expect(readSavedText(lastSettings, 'description')).toContain('Slow end');
        // Queried again because view mode replaces the card element.
        expect(canvasTitle(getCard())).toHaveAccessibleName('Ease Out');
    });

    it('should show the saved title on the drag overlay when a drag starts in the same batch', async () => {
        const [AnimationCurveBlockWithStubs] = withAppBridgeBlockStubs(AnimationCurveBlock, {
            editorState: true,
            blockSettings: { content: [curveWithTitle(''), AnimationCurveDummy.with('2')] },
        });
        render(<AnimationCurveBlockWithStubs />);
        const [firstCard] = screen.getAllByTestId(CARD_TEST_ID);
        const titleField = await findTitleField(firstCard);

        await userEvent.click(titleField);
        await userEvent.type(titleField, 'New');

        // The save lands inside this act scope before the drag starts, so the drag must read the saved title.
        await act(async () => {
            titleField.blur();
            await waitForRichTextSave();
            fireEvent.keyDown(getCardToolbar(0).dragHandle, { code: 'Space' });
        });

        // The drag overlay renders after the two sortable cards.
        const [, , overlayCard] = screen.getAllByTestId(CARD_TEST_ID);
        expect(canvasTitle(overlayCard)).toHaveAccessibleName('New');

        fireEvent.keyDown(getCardToolbar(0).dragHandle, { code: 'Escape' });
    });

    it.each([
        ['list', [{ type: 'ul', children: [listItem('alpha'), listItem('beta')] }], ['alpha', 'beta']],
        [
            'list without item wrappers',
            [{ type: 'ul', children: [listItemContent('alpha'), listItemContent('beta')] }],
            ['alpha', 'beta'],
        ],
        ['ticked to-do', [{ type: 'checkbox-item', checked: true, children: [{ text: 'ticked' }] }], ['ticked']],
    ])('should keep all text of a stored %s title when the author types', async (_label, nodes, texts) => {
        const { appBridge } = renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [curveWithTitle(JSON.stringify(nodes))] },
        });
        const titleField = await findTitleField(getCard());

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(titleField);
        await userEvent.type(titleField, 'Z');
        titleField.blur();

        await waitFor(() => {
            expect(readSavedText(appBridge.updateBlockSettings.lastCall.args[0], 'title')).toContain('Z');
        });
        const savedTitle = readSavedText(appBridge.updateBlockSettings.lastCall.args[0], 'title');

        for (const text of texts) {
            expect(savedTitle).toContain(text);
        }
    });

    it('should name the title and description editors in edit mode', async () => {
        renderAnimationCurveBlock({
            editorState: true,
            blockSettings: { content: [curveWithTitle('')] },
        });
        const card = getCard();

        expect(await within(card).findByRole('textbox', { name: 'Animation curve title' })).toBeInTheDocument();
        expect(await within(card).findByRole('textbox', { name: 'Animation curve description' })).toBeInTheDocument();
    });

    it.each([
        ['malformed JSON', '{', DEFAULT_CANVAS_TITLE],
        ['a null title', null, DEFAULT_CANVAS_TITLE],
        ['empty JSON', '[]', DEFAULT_CANVAS_TITLE],
        ['non-array JSON', '{"text":"Hi"}', DEFAULT_CANVAS_TITLE],
        ['a plain title', titleJson([{ text: 'Ease In' }]), 'Ease In'],
        ['an empty first leaf', titleJson([{ text: '  ' }, { text: 'Ease In' }]), DEFAULT_CANVAS_TITLE],
    ])('should render %s as the canvas title without throwing', (_label, title, expectedTitle) => {
        expect(() => {
            renderAnimationCurveBlock({
                blockSettings: {
                    content: [curveWithRuntimeTitle(title, convertToRteValue('p', 'Still visible'))],
                },
            });
        }).not.toThrow();

        const card = getCard();
        expect(canvasTitle(card)).toHaveAccessibleName(expectedTitle);
        expect(
            within(card)
                .getAllByTestId(RTE_CONTENT_HTML_TEST_ID)
                .some((content) => content.textContent?.includes('Still visible'))
        ).toBe(true);
    });
});
