/* (c) Copyright Frontify Ltd., all rights reserved. */

import { withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ColorTooltip } from './components';
import { HEIGHT_OF_SQUARE_BADGE } from './constants';
import { GradientBlock } from './GradientBlock';
import {
    HEIGHT_CUSTOM_ID,
    HEIGHT_SIMPLE_ID,
    IS_CUSTOM_HEIGHT_ID,
    IS_CUSTOM_ORIENTATION_ID,
    ORIENTATION_CUSTOM_ID,
    ORIENTATION_SIMPLE_ID,
} from './settings';
import { GradientHeight, GradientOrientation } from './types';

import type * as Components from './components';

vi.mock('./components', async (importOriginal) => {
    const actual = await importOriginal<typeof Components>();
    return { ...actual, ColorTooltip: vi.fn(actual.ColorTooltip) };
});

const ADD_COLOR_BUTTON_TEST_ID = 'add-color-button';
const COLOR_TOOLTIP_TEST_ID = 'color-tooltip';
const COLOR_POINTS_TEST_ID = 'color-points';
const COLOR_PICKER_FORM_TEST_ID = 'color-picker-form';
const CSS_VALUE_DISPLAY_TEST_ID = 'css-value-display';
const CSS_COPY_BUTTON_TEST_ID = 'css-value-display-copy-button';
const EDIT_AND_DELETE_COLOR_BOX_TEST_ID = 'edit-and-delete-color-box';
const GRADIENT_BLOCK_DISPLAY_TEST_ID = 'gradient-block-display';
const GRADIENT_BLOCK_DIVIDER_TEST_ID = 'gradient-block-divider';
const SQUARE_BADGE_TEST_ID = 'square-badge';
const SQUARE_BADGE_CHECKMARK_TEST_ID = 'square-badge-checkmark';
const SQUARE_BADGE_CLIPBOARD_TEST_ID = 'square-badge-clipboard';
const SQUARE_BADGE_LIVE_REGION_TEST_ID = 'square-badge-live-region';
const EDIT_COLOR_LABEL = 'Edit color';
const DELETE_COLOR_LABEL = 'Delete color';
const SELECT_COLOR_LABEL = 'Select Color';
const BLOCK_WIDTH = 800;
const ADD_COLOR_MOUSE_X = 400;

const HORIZONTAL_GRADIENT = 'linear-gradient(90deg, #ffffff 0%, #000000 25%, #ffffff 100%)';
const HORIZONTAL_GRADIENT_WITH_OPACITY = 'linear-gradient(90deg, #ffffff 0%, #00000080 25%, #ffffff 100%)';
const HORIZONTAL_GRADIENT_AFTER_DELETE = 'linear-gradient(90deg, #ffffff 0%, #ffffff 100%)';
const VERTICAL_GRADIENT = 'linear-gradient(0deg, #ffffff 0%, #000000 25%, #ffffff 100%)';
const DEFAULT_GRADIENT_CSS = 'linear-gradient(90deg, #d9d9d5 0%, #ffffff 100%)';
const CUSTOM_ORIENTATION_GRADIENT = 'linear-gradient(45deg, #ffffff 0%, #000000 25%, #ffffff 100%)';

const gradientColors = [
    {
        color: { red: 255, green: 255, blue: 255, alpha: 1 },
        position: 0,
    },
    {
        color: { red: 0, green: 0, blue: 0, alpha: 1 },
        position: 25,
    },
    {
        color: { red: 255, green: 255, blue: 255, alpha: 1 },
        position: 100,
    },
];

const namedGradientColors = [
    {
        color: { red: 255, green: 255, blue: 255, alpha: 1, name: 'White' },
        position: 0,
    },
    {
        color: { red: 0, green: 0, blue: 0, alpha: 1, name: 'Black' },
        position: 100,
    },
];

const gradientColorsWithOpacity = [
    {
        color: { red: 255, green: 255, blue: 255, alpha: 1 },
        position: 0,
    },
    {
        color: { red: 0, green: 0, blue: 0, alpha: 0.5 },
        position: 25,
    },
    {
        color: { red: 255, green: 255, blue: 255, alpha: 1 },
        position: 100,
    },
];

const multiLevelGradientColors = [
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 0 },
    { color: { red: 0, green: 0, blue: 0, alpha: 1 }, position: 1 },
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 2 },
    { color: { red: 0, green: 0, blue: 0, alpha: 1 }, position: 3 },
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 4 },
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 20 },
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 21 },
    { color: { red: 255, green: 255, blue: 255, alpha: 1 }, position: 95 },
    { color: { red: 0, green: 0, blue: 0, alpha: 1 }, position: 100 },
];

const targetForMultiLevelGradient = [0, 1, 2, 3, 4, 0, 1, 0, 1];

// Renders once on purpose: the badges used to be gated on `ref.current`, which is null during the
// first render, so a second render here would hide that regression from every test below.
const isColorChooserOpened = (appBridge: ReturnType<typeof renderGradientBlock>['appBridge']): boolean =>
    appBridge.dispatch.getCalls().some((call) => call.args[0]?.name === 'openColorChooser');

const renderGradientBlock = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) => {
    const [GradientBlockWithStubs, appBridge] = withAppBridgeBlockStubs(GradientBlock, appBridgeProps);
    const utils = render(<GradientBlockWithStubs />);
    return { ...utils, appBridge };
};

const expectedBackground = (cssValue: string) => ({ background: cssValue });

describe('Gradient Block', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal('navigator', {
        clipboard: { writeText },
    });

    beforeEach(() => {
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(BLOCK_WIDTH);
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
            x: 0,
            y: 0,
            width: BLOCK_WIDTH,
            height: 40,
            top: 0,
            left: 0,
            right: BLOCK_WIDTH,
            bottom: 40,
            toJSON: () => ({}),
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should render a gradient block', () => {
        renderGradientBlock({
            blockSettings: { gradientColors },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(expectedBackground(HORIZONTAL_GRADIENT));
    });

    it('should render the default gradient without saving it when no colors are stored', () => {
        const [GradientBlockWithStubs, appBridge] = withAppBridgeBlockStubs(GradientBlock, { editorState: true });
        const { rerender } = render(<GradientBlockWithStubs />);
        rerender(<GradientBlockWithStubs />);

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(
            expectedBackground(DEFAULT_GRADIENT_CSS)
        );
        expect(appBridge.updateBlockSettings.called).toBe(false);
    });

    it('should render the default gradient in view mode without saving it', () => {
        const { appBridge } = renderGradientBlock();

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(
            expectedBackground(DEFAULT_GRADIENT_CSS)
        );
        expect(appBridge.updateBlockSettings.called).toBe(false);
    });

    it('should render three square badges', async () => {
        renderGradientBlock({
            blockSettings: { gradientColors: gradientColorsWithOpacity },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        expect(badges).toHaveLength(3);
        expect(badges[0]).toHaveTextContent('#ffffff');
        expect(badges[1]).toHaveTextContent('#00000080');
        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(
            expectedBackground(HORIZONTAL_GRADIENT_WITH_OPACITY)
        );
    });

    it('should pin a square badge that would overflow the block to the right edge', async () => {
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
        renderGradientBlock({
            blockSettings: { gradientColors: gradientColorsWithOpacity },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        expect(badges[0]).toHaveStyle({ left: '0%' });
        expect(badges[2]).toHaveStyle({ left: 'auto', right: '0%' });
    });

    it('should stack square badges on multiple levels', async () => {
        renderGradientBlock({
            blockSettings: { gradientColors: multiLevelGradientColors },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        for (const [index, badge] of badges.entries()) {
            expect(badge).toHaveStyle({
                top: `${targetForMultiLevelGradient[index] * HEIGHT_OF_SQUARE_BADGE}px`,
            });
        }
    });

    it('should render a CSS value display', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                displayCss: true,
            },
        });

        expect(screen.getByTestId(CSS_VALUE_DISPLAY_TEST_ID)).toBeInTheDocument();
    });

    it('should copy the CSS value in view mode', async () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                displayCss: true,
            },
        });

        await userEvent.click(screen.getByTestId(CSS_COPY_BUTTON_TEST_ID));
        expect(screen.getByTestId(CSS_COPY_BUTTON_TEST_ID)).toHaveTextContent('Copied');
    });

    it('should render three color points in edit mode', () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        expect(screen.getAllByTestId(COLOR_POINTS_TEST_ID)).toHaveLength(3);
    });

    it('should change the square badge icon after copy', async () => {
        renderGradientBlock({
            blockSettings: { gradientColors },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        const badge = badges[0];
        expect(badge.querySelector(`[data-test-id="${SQUARE_BADGE_CLIPBOARD_TEST_ID}"]`)).toBeInTheDocument();

        await userEvent.click(badge.querySelector('button') as HTMLElement);

        await waitFor(() => {
            expect(badge.querySelector(`[data-test-id="${SQUARE_BADGE_CHECKMARK_TEST_ID}"]`)).toBeInTheDocument();
        });
    });

    it('should announce the copy action on the square badge', async () => {
        renderGradientBlock({
            blockSettings: { gradientColors: namedGradientColors },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        const button = badges[0].querySelector('button') as HTMLElement;

        expect(button).toHaveAccessibleName('Copy color White #ffffff');
    });

    it('should announce the copied color in a live region', async () => {
        renderGradientBlock({
            blockSettings: { gradientColors: namedGradientColors },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        const badge = badges[0];
        const liveRegion = badge.querySelector(`[data-test-id="${SQUARE_BADGE_LIVE_REGION_TEST_ID}"]`) as HTMLElement;

        expect(liveRegion).toHaveAttribute('aria-live', 'polite');
        expect(liveRegion).toBeEmptyDOMElement();

        await userEvent.click(badge.querySelector('button') as HTMLElement);

        await waitFor(() => {
            expect(liveRegion).toHaveTextContent('Copied color White #ffffff to clipboard');
        });
    });

    it('should not open the color chooser in view mode', () => {
        const { appBridge } = renderGradientBlock({
            blockSettings: { gradientColors },
        });

        expect(isColorChooserOpened(appBridge)).toBe(false);
    });

    it('should not open the color chooser on render', () => {
        const { appBridge } = renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        expect(isColorChooserOpened(appBridge)).toBe(false);
    });

    it('should show the add color button on hover', () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        fireEvent.mouseMove(screen.getByTestId(GRADIENT_BLOCK_DIVIDER_TEST_ID), {
            clientX: ADD_COLOR_MOUSE_X,
            clientY: 10,
        });

        expect(screen.getByTestId(ADD_COLOR_BUTTON_TEST_ID)).toBeInTheDocument();
    });

    it('should not re-render the color tooltips when the mouse moves over the divider', () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });
        const divider = screen.getByTestId(GRADIENT_BLOCK_DIVIDER_TEST_ID);
        vi.mocked(ColorTooltip).mockClear();

        for (const clientX of [100, 200, 300, 400]) {
            fireEvent.mouseMove(divider, { clientX, clientY: 10 });
        }

        expect(screen.getByTestId(ADD_COLOR_BUTTON_TEST_ID)).toHaveStyle({ left: '392px' });
        expect(ColorTooltip).not.toHaveBeenCalled();
    });

    it('should open the color flyout at the hovered position when the add color button is clicked', async () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        fireEvent.mouseMove(screen.getByTestId(GRADIENT_BLOCK_DIVIDER_TEST_ID), {
            clientX: ADD_COLOR_MOUSE_X,
            clientY: 10,
        });
        fireEvent.click(screen.getByTestId(ADD_COLOR_BUTTON_TEST_ID));

        expect(await screen.findByRole('spinbutton', { name: 'Stop' })).toHaveValue(50);
    });

    it('should open the color chooser when the color input in the color flyout is opened', async () => {
        const { appBridge } = renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        await userEvent.click(screen.getAllByLabelText(EDIT_COLOR_LABEL)[0]);
        expect(screen.getByTestId(COLOR_PICKER_FORM_TEST_ID)).toBeInTheDocument();
        expect(isColorChooserOpened(appBridge)).toBe(false);

        await userEvent.click(screen.getByLabelText(SELECT_COLOR_LABEL));

        await waitFor(() => {
            expect(isColorChooserOpened(appBridge)).toBe(true);
        });
    });

    it('should label the stop input in the color flyout', async () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        await userEvent.click(screen.getAllByLabelText(EDIT_COLOR_LABEL)[0]);

        expect(await screen.findByRole('spinbutton', { name: 'Stop' })).toHaveValue(0);
    });

    it('should show the error helper text when the stop input is cleared', async () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        await userEvent.click(screen.getAllByLabelText(EDIT_COLOR_LABEL)[0]);
        const stopInput = await screen.findByRole('spinbutton', { name: 'Stop' });

        expect(screen.queryByText('Add unique color stops from 0-100.')).not.toBeInTheDocument();

        await userEvent.clear(stopInput);

        expect(screen.getByText('Add unique color stops from 0-100.')).toBeInTheDocument();
    });

    // TODO(vitest-migration): picking a brand/custom color inside the nested Fondue flyout needs real browser events, which happy-dom can't simulate.

    it('should show a tooltip on a color point', () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        expect(screen.getAllByTestId(COLOR_TOOLTIP_TEST_ID)[0]).toBeInTheDocument();
        expect(screen.getAllByTestId(EDIT_AND_DELETE_COLOR_BOX_TEST_ID)[0]).toBeInTheDocument();
    });

    it('should delete an existing color', async () => {
        renderGradientBlock({
            editorState: true,
            blockSettings: { gradientColors },
        });

        await userEvent.click(screen.getAllByLabelText(DELETE_COLOR_LABEL)[1]);

        expect(screen.getAllByTestId(COLOR_POINTS_TEST_ID)).toHaveLength(2);
        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(
            expectedBackground(HORIZONTAL_GRADIENT_AFTER_DELETE)
        );
    });

    it('should save the remaining default color when a color of the default gradient is deleted', async () => {
        const { appBridge } = renderGradientBlock({ editorState: true });

        await userEvent.click(screen.getAllByLabelText(DELETE_COLOR_LABEL)[1]);

        expect(appBridge.updateBlockSettings.callCount).toBe(1);
        expect(appBridge.updateBlockSettings.firstCall.args[0]).toEqual({
            gradientColors: [{ color: { red: 217, green: 217, blue: 213, alpha: 1, name: 'Light gray' }, position: 0 }],
        });
    });

    it('should show the CSS placeholder when every color is deleted', () => {
        renderGradientBlock({
            blockSettings: { gradientColors: [], displayCss: true },
        });

        expect(screen.getByTestId(CSS_VALUE_DISPLAY_TEST_ID)).toHaveTextContent('<add colors to generate CSS code>');
    });

    it('should use the small gradient height', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [HEIGHT_SIMPLE_ID]: GradientHeight.Small,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle({ height: '48px' });
    });

    it('should use the medium gradient height', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [HEIGHT_SIMPLE_ID]: GradientHeight.Medium,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle({ height: '72px' });
    });

    it('should use the large gradient height', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [HEIGHT_SIMPLE_ID]: GradientHeight.Large,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle({ height: '96px' });
    });

    it('should use a custom gradient height', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [IS_CUSTOM_HEIGHT_ID]: true,
                [HEIGHT_CUSTOM_ID]: 300,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle({ height: '300px' });
    });

    it('should use a horizontal gradient orientation', () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [ORIENTATION_SIMPLE_ID]: GradientOrientation.Horizontal,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(expectedBackground(HORIZONTAL_GRADIENT));
    });

    it('should use a vertical gradient orientation', async () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [ORIENTATION_SIMPLE_ID]: GradientOrientation.Vertical,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(expectedBackground(VERTICAL_GRADIENT));

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        for (const [index, badge] of badges.entries()) {
            expect(badge).toHaveStyle({
                left: '0%',
                top: `${index * HEIGHT_OF_SQUARE_BADGE}px`,
            });
        }
    });

    it('should use a custom gradient orientation', async () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors,
                [IS_CUSTOM_ORIENTATION_ID]: true,
                [ORIENTATION_CUSTOM_ID]: 45,
            },
        });

        expect(screen.getByTestId(GRADIENT_BLOCK_DISPLAY_TEST_ID)).toHaveStyle(
            expectedBackground(CUSTOM_ORIENTATION_GRADIENT)
        );

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        for (const [index, badge] of badges.entries()) {
            expect(badge).toHaveStyle({
                left: '0%',
                top: `${index * HEIGHT_OF_SQUARE_BADGE}px`,
            });
        }
    });

    it('should not overlay the gradient block if just one color is present', async () => {
        renderGradientBlock({
            blockSettings: {
                gradientColors: [
                    {
                        color: { red: 255, green: 255, blue: 255, alpha: 1 },
                        position: 0,
                    },
                ],
            },
        });

        const badges = await screen.findAllByTestId(SQUARE_BADGE_TEST_ID);
        expect(badges).toHaveLength(1);
        expect(badges[0]).toHaveStyle({ top: '0px' });
    });
});
