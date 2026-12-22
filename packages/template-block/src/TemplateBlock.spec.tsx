/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type TemplateLegacy } from '@frontify/app-bridge';
import {
    AssetDummy,
    TemplateDummy,
    getAppBridgeBlockStub,
    withAppBridgeBlockStubs,
} from '@frontify/app-bridge/testing';
import {
    BorderStyle,
    Padding,
    Radius,
    TextStyles,
    convertToRteValue,
    hasRichTextValue,
    toRgbaString,
} from '@frontify/guideline-blocks-settings';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TemplateBlock } from './TemplateBlock';
import {
    AnchoringType,
    PreviewDisplayType,
    PreviewHeightType,
    TemplateEditing,
    TextPositioningType,
    TextRatioType,
    horizontalAlignmentToCtaSelfAlign,
    horizontalAlignmentToTextAlign,
    paddingStyleMap,
    previewDisplayValues,
    previewHeightValues,
    textPositioningToContentFlexDirection,
    textRatioToInverseFlexBasis,
    verticalAlignmentToItemAlign,
} from './types';

import type * as GuidelineBlocksShared from '@frontify/guideline-blocks-shared';

const CONTAINER_TEST_ID = 'container';
const CARD_TEST_ID = 'card';
const CONTENT_TEST_ID = 'content';
const PREVIEW_WRAPPER_TEST_ID = 'preview-wrapper';
const PREVIEW_TEST_ID = 'preview';
const PREVIEW_IMAGE_TEST_ID = 'preview-img';
const TEXT_CTA_WRAPPER_TEST_ID = 'text-cta-wrapper';
const TEXT_TEST_ID = 'text';
const CTA_TEST_ID = 'cta';
const PAGE_COUNT_TEST_ID = 'page-count';
const CTA_BUTTON_TEST_ID = 'cta-button';
const TITLE_TEST_ID = 'title';
const DESCRIPTION_TEST_ID = 'description';
const RICH_TEXT_EDITOR_CONTAINER_TEST_ID = 'rich-text-editor-container';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const RTE_CONTENT_HTML_TEST_ID = 'rte-content-html';
const TITLE_PLACEHOLDER = 'Add a title';
const DESCRIPTION_PLACEHOLDER = 'Add a description for your template';
const DEFAULT_BUTTON_LABEL = 'Use this Template';
const EDITED_MARK = 'QX';
const THEME_TEXT_STYLES = [
    'heading1',
    'heading2',
    'heading3',
    'heading4',
    'custom1',
    'custom2',
    'custom3',
    'body',
    'quote',
] as const;

const TEMPLATE_ID = 13;
const ASSET_ID = 35;
const PREVIEW_CUSTOM_SETTING_ID = 'previewCustom';
const PREVIEW_MODE_NONE = 'none';
const PREVIEW_MODE_CUSTOM = 'custom';
const PREVIEW_MODE_TEMPLATE = 'template';
const COLOR_RED = { red: 255, green: 0, blue: 0 };

const getTemplateDummyWithPages = () => {
    const templateDummy = TemplateDummy.with(TEMPLATE_ID);
    templateDummy.name = 'Template with two pages';
    templateDummy.pages = [
        {
            previewUrl: 'url-1',
            width: 1920,
            height: 1080,
        },
        {
            previewUrl: 'url-2',
            width: 1080,
            height: 1920,
        },
    ];
    return templateDummy;
};

const CONTAINER_WIDTH = 300;

vi.mock('@frontify/guideline-blocks-shared', async (importOriginal) => ({
    ...(await importOriginal<typeof GuidelineBlocksShared>()),
    useImageContainer: () => ({ containerWidth: CONTAINER_WIDTH, setContainerRef: vi.fn() }),
}));

type RenderTemplateBlockOptions = {
    hasChooser?: boolean;
};

const renderTemplateBlock = (
    appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {},
    { hasChooser = true }: RenderTemplateBlockOptions = {}
) => {
    const [TemplateBlockWithStubs, appBridge] = withAppBridgeBlockStubs(TemplateBlock, appBridgeProps);

    if (!hasChooser) {
        appBridge.subscribe.callsFake(() => () => {});
    }

    const utils = render(<TemplateBlockWithStubs />);
    return { ...utils, appBridge };
};

// The stub fires templateChosen as soon as the block subscribes, which races editor mounts and saves.
const renderTemplateBlockWithoutChooser = (appBridgeProps: Parameters<typeof withAppBridgeBlockStubs>[1] = {}) =>
    renderTemplateBlock(appBridgeProps, { hasChooser: false });

const requireElement = (element: Element | null, message: string): HTMLElement => {
    if (!(element instanceof HTMLElement)) {
        throw new Error(message);
    }

    return element;
};

const getContentEditable = async (containerTestId: string) => {
    const editor = await within(screen.getByTestId(containerTestId)).findByTestId(RICH_TEXT_EDITOR_TEST_ID);

    return waitFor(() =>
        requireElement(
            editor.querySelector('[contenteditable="true"]'),
            `Expected an editable surface in ${containerTestId}`
        )
    );
};

const expectSavedSlateBlock = (
    appBridge: ReturnType<typeof renderTemplateBlock>['appBridge'],
    field: 'title' | 'description' | 'buttonText',
    text: string,
    blockType: string
) => {
    expect(appBridge.updateBlockSettings.calledOnce).toBe(true);

    const saved = appBridge.updateBlockSettings.lastCall.args[0] as Record<typeof field, string>;
    const slate = JSON.parse(saved[field]) as Array<{ type: string; children: Array<{ text: string }> }>;

    expect(slate[0]?.type).toBe(blockType);
    expect(slate.flatMap((node) => node.children)).toContainEqual({ text });
};

const getLastSavedButtonText = (appBridge: ReturnType<typeof renderTemplateBlock>['appBridge']) => {
    const saved = appBridge.updateBlockSettings.lastCall.args[0] as { buttonText: string };

    return saved.buttonText;
};

const emptyButtonLabel = async (appBridge: ReturnType<typeof renderTemplateBlock>['appBridge']) => {
    const editable = await getContentEditable(CTA_BUTTON_TEST_ID);

    appBridge.updateBlockSettings.resetHistory();
    await userEvent.click(editable);
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}');
    await waitFor(() => {
        expect(appBridge.updateBlockSettings.called).toBe(true);
        expect(hasRichTextValue(getLastSavedButtonText(appBridge))).toBe(false);
    });

    return editable;
};

const themeMargin = (element: HTMLElement, style: (typeof THEME_TEXT_STYLES)[number], edge: 'top' | 'bottom') =>
    element.style.getPropertyValue(`--f-theme-settings-${style}-margin-${edge}`);

describe('Template Block', () => {
    beforeEach(() => {
        stubIntersectingObserver();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render an empty slate if no template provided', () => {
        renderTemplateBlock();
        expect(screen.getByTestId(CONTAINER_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(CARD_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a block if template provided', async () => {
        renderTemplateBlock({
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(CARD_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(PREVIEW_IMAGE_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(PAGE_COUNT_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(CTA_BUTTON_TEST_ID)).toBeInTheDocument();
    });

    it('should not render a block if the user is not authenticated', () => {
        renderTemplateBlock({
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
            isAuthenticated: false,
        });
        expect(screen.getByTestId(CONTAINER_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(CARD_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a block if template provided and block is in edit mode', () => {
        renderTemplateBlock({
            editorState: true,
        });
        expect(screen.getByTestId(CONTAINER_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(CARD_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(CTA_BUTTON_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(CTA_BUTTON_TEST_ID)).toBeDisabled();
        expect(screen.getByTestId(PAGE_COUNT_TEST_ID)).toBeInTheDocument();
    });

    it('should render title and description RTEs if the block is in edit mode', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
        });
        await waitFor(() => {
            expect(
                within(screen.getByTestId(TITLE_TEST_ID)).getByTestId(RICH_TEXT_EDITOR_CONTAINER_TEST_ID)
            ).toBeInTheDocument();
        });
        await waitFor(() => {
            expect(
                within(screen.getByTestId(DESCRIPTION_TEST_ID)).getByTestId(RICH_TEXT_EDITOR_CONTAINER_TEST_ID)
            ).toBeInTheDocument();
        });
    });

    it('should not render page count if the setting is disabled', () => {
        renderTemplateBlock({
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
            blockSettings: {
                hasPageCount: false,
            },
        });
        expect(screen.queryByTestId(PAGE_COUNT_TEST_ID)).not.toBeInTheDocument();
    });

    it('should not render page count in edit mode if the setting is disabled', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasPageCount: false,
            },
        });
        expect(screen.queryByTestId(PAGE_COUNT_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render page count "0" in edit mode if no template is selected', () => {
        renderTemplateBlock({
            editorState: true,
        });
        expect(screen.getByTestId(PAGE_COUNT_TEST_ID)).toHaveTextContent('0 pages');
    });

    it("should render the template's preview in the size it is displayed at if preview mode is set to template", async () => {
        const templateDummy = { ...getTemplateDummyWithPages(), previewUrl: 'https://preview.url/?width={width}' };
        const appBridge = getAppBridgeBlockStub({
            blockTemplates: { template: [templateDummy] },
            blockSettings: { preview: PREVIEW_MODE_TEMPLATE },
        });
        // The stub picks a template of its own as soon as the block subscribes to the template chooser.
        appBridge.subscribe.callsFake(() => () => {});
        render(<TemplateBlock appBridge={appBridge} />);

        const previewImage = await screen.findByTestId(PREVIEW_IMAGE_TEST_ID);
        expect(previewImage).toHaveAttribute(
            'src',
            `https://preview.url/?width=${CONTAINER_WIDTH}&format=webp&quality=80`
        );
        expect(previewImage).toHaveAttribute('loading', 'lazy');
    });

    it('should save an empty description if the chosen template has none', async () => {
        const template: TemplateLegacy = {
            id: TEMPLATE_ID,
            title: 'Template without description',
            description: null,
            previewUrl: 'https://preview.url',
            projectId: 1,
            height: 1080,
            width: 1920,
            published: true,
        };
        const appBridge = getAppBridgeBlockStub({ editorState: true });
        appBridge.subscribe.callsFake((eventName, callback) => {
            if (eventName === 'templateChosen') {
                (callback as (event: { template: TemplateLegacy }) => void)({ template });
            }
            return () => {};
        });
        render(<TemplateBlock appBridge={appBridge} />);

        await waitFor(() => {
            expect(
                appBridge.updateBlockSettings.calledWithMatch({ description: convertToRteValue(TextStyles.p, '') })
            ).toBe(true);
        });
    });

    it('should subscribe to the template chooser once, also after a template is chosen', async () => {
        const template: TemplateLegacy = {
            id: TEMPLATE_ID,
            title: 'Chosen template',
            description: 'Chosen description',
            previewUrl: 'https://preview.url',
            projectId: 1,
            height: 1080,
            width: 1920,
            published: true,
        };
        const appBridge = getAppBridgeBlockStub({ editorState: true });
        appBridge.subscribe.callsFake((eventName, callback) => {
            if (eventName === 'templateChosen' && appBridge.subscribe.withArgs('templateChosen').callCount === 1) {
                (callback as (event: { template: TemplateLegacy }) => void)({ template });
            }
            return () => {};
        });
        const { rerender } = render(<TemplateBlock appBridge={appBridge} />);

        await waitFor(() => {
            expect(
                appBridge.updateBlockSettings.calledWithMatch({
                    description: convertToRteValue(TextStyles.p, template.description ?? ''),
                })
            ).toBe(true);
        });
        rerender(<TemplateBlock appBridge={appBridge} />);
        rerender(<TemplateBlock appBridge={appBridge} />);

        await waitFor(() => {
            expect(appBridge.dispatch.called).toBe(true);
        });
        expect(appBridge.subscribe.withArgs('templateChosen').callCount).toBe(1);
    });

    it('should render a custom preview image in the size it is displayed at if preview mode is set to custom', async () => {
        const asset = { ...AssetDummy.with(ASSET_ID), previewUrl: 'https://preview.url/?width={width}', width: 1200 };
        const expectedPreviewUrl = `https://preview.url/?width=${CONTAINER_WIDTH}&format=webp&quality=80`;
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                preview: PREVIEW_MODE_CUSTOM,
            },
            blockAssets: {
                [PREVIEW_CUSTOM_SETTING_ID]: [asset],
            },
        });
        const previewImage = await screen.findByTestId(PREVIEW_IMAGE_TEST_ID);
        expect(previewImage).toHaveAttribute('src', expectedPreviewUrl);
        expect(previewImage).toHaveAttribute('loading', 'lazy');
    });

    it('should not render a preview but lay out text and CTA side by side if preview is set to none', async () => {
        renderTemplateBlock({
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
            blockSettings: {
                preview: PREVIEW_MODE_NONE,
            },
        });
        expect(await screen.findByTestId(TEXT_CTA_WRAPPER_TEST_ID)).toHaveClass('@sm:tw-flex-row');
        expect(screen.queryByTestId(PREVIEW_IMAGE_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a new publication button with RTE in edit mode', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
        });
        await waitFor(() => {
            expect(
                within(screen.getByTestId(CTA_BUTTON_TEST_ID)).getByTestId(RICH_TEXT_EDITOR_CONTAINER_TEST_ID)
            ).toBeInTheDocument();
        });
    });

    it('should render block card with no padding', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                paddingChoice_blockCard: Padding.None,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ padding: paddingStyleMap[Padding.None] });
    });

    it('should render block card with small padding', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBorder_blockCard: true,
                paddingChoice_blockCard: Padding.Small,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ padding: paddingStyleMap[Padding.Small] });
    });

    it('should render block card with medium padding even with disabled border', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBorder_blockCard: false,
                paddingChoice_blockCard: Padding.Medium,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ padding: paddingStyleMap[Padding.Medium] });
    });

    it('should render block card with large padding even with disabled background', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBackground: false,
                paddingChoice_blockCard: Padding.Large,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ padding: paddingStyleMap[Padding.Large] });
    });

    it('should render block content in columns when text is positioned right', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Right,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...textPositioningToContentFlexDirection[TextPositioningType.Right].split(' ')
        );
    });

    it('should render block content in reverse columns when text is positioned left', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Left,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...textPositioningToContentFlexDirection[TextPositioningType.Left].split(' ')
        );
    });

    it('should respect 3/4 text ratio setting when block is in right mode', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Right,
                textRatio: TextRatioType.ThreeQuarters,
            },
        });
        expect(screen.getByTestId(PREVIEW_TEST_ID)).toHaveClass(
            ...textRatioToInverseFlexBasis[TextRatioType.ThreeQuarters].split(' ')
        );
    });

    it('should respect 1/3 text ratio setting when block is in left mode', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Right,
                textRatio: TextRatioType.OneThird,
            },
        });
        expect(screen.getByTestId(PREVIEW_TEST_ID)).toHaveClass(
            ...textRatioToInverseFlexBasis[TextRatioType.OneThird].split(' ')
        );
    });

    it('should render block content in rows when text is positioned on bottom', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Bottom,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...textPositioningToContentFlexDirection[TextPositioningType.Bottom].split(' ')
        );
    });

    it('should render block content in reverse rows when text is positioned on top', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Top,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...textPositioningToContentFlexDirection[TextPositioningType.Top].split(' ')
        );
    });

    it('should render block text top anchored', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Left,
                textAnchoringVertical: AnchoringType.Start,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...verticalAlignmentToItemAlign[AnchoringType.Start].split(' ')
        );
    });

    it('should render block text center anchored', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Right,
                textAnchoringVertical: AnchoringType.Center,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).toHaveClass(
            ...verticalAlignmentToItemAlign[AnchoringType.Center].split(' ')
        );
    });

    it('should not apply vertical alignment when text is not aligned left or right', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Top,
                textAnchoringVertical: AnchoringType.Center,
            },
        });
        expect(screen.getByTestId(CONTENT_TEST_ID)).not.toHaveClass(
            ...verticalAlignmentToItemAlign[AnchoringType.Center].split(' ')
        );
    });

    it('should render block text and CTA right anchored', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Bottom,
                textAnchoringHorizontal: AnchoringType.End,
            },
        });
        expect(screen.getByTestId(TEXT_TEST_ID)).toHaveClass(
            ...horizontalAlignmentToTextAlign[AnchoringType.End].split(' ')
        );
        expect(screen.getByTestId(CTA_TEST_ID)).toHaveClass(
            ...horizontalAlignmentToCtaSelfAlign[AnchoringType.End].split(' ')
        );
    });

    it('should not apply horizontal alignment when text is not aligned top or bottom', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                textPositioning: TextPositioningType.Left,
                textAnchoringVertical: AnchoringType.Center,
            },
        });
        expect(screen.getByTestId(TEXT_TEST_ID)).not.toHaveClass(
            ...horizontalAlignmentToTextAlign[AnchoringType.Center].split(' ')
        );
        expect(screen.getByTestId(CTA_TEST_ID)).not.toHaveClass(
            ...horizontalAlignmentToCtaSelfAlign[AnchoringType.Center].split(' ')
        );
    });

    it('should render preview with a small height', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                preview: PREVIEW_MODE_TEMPLATE,
                previewHeightSimple: PreviewHeightType.Small,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({
            height: previewHeightValues[PreviewHeightType.Small],
        });
    });

    it('should render preview with a medium height', async () => {
        const asset = AssetDummy.with(ASSET_ID);
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                preview: PREVIEW_MODE_CUSTOM,
                previewHeightSimple: PreviewHeightType.Medium,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
            blockAssets: {
                [PREVIEW_CUSTOM_SETTING_ID]: [asset],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({
            height: previewHeightValues[PreviewHeightType.Medium],
        });
    });

    it('should render preview with a large height', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                previewHeightSimple: PreviewHeightType.Large,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({
            height: previewHeightValues[PreviewHeightType.Large],
        });
    });

    it('should fit the preview', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                previewHeightSimple: PreviewHeightType.Small,
                previewDisplay: PreviewDisplayType.Fit,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_IMAGE_TEST_ID)).toHaveClass(
            previewDisplayValues[PreviewDisplayType.Fit]
        );
    });

    it('should fill the preview', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                previewHeightSimple: PreviewHeightType.Small,
                previewDisplay: PreviewDisplayType.Fill,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_IMAGE_TEST_ID)).toHaveClass(
            previewDisplayValues[PreviewDisplayType.Fill]
        );
    });

    it('should render card with a background color', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBackground: true,
                backgroundColor: COLOR_RED,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    });

    it('should render card with a custom border', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBorder_blockCard: true,
                borderWidth_blockCard: '1px',
                borderColor_blockCard: toRgbaString(COLOR_RED),
                borderStyle_blockCard: BorderStyle.Solid,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ border: '1px solid rgb(255, 0, 0)' });
    });

    it('should render card with a medium border radius', () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                radiusChoice_blockCard: Radius.Medium,
            },
        });
        expect(screen.getByTestId(CARD_TEST_ID)).toHaveStyle({ borderRadius: '4px' });
    });

    it('should render preview with a background color', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBackgroundTemplatePreview: true,
                backgroundColorTemplatePreview: COLOR_RED,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    });

    it('should render preview with a custom border', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                hasBorder_templatePreview: true,
                borderWidth_templatePreview: '1px',
                borderColor_templatePreview: COLOR_RED,
                borderStyle_templatePreview: BorderStyle.Solid,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({ border: '1px solid rgb(255, 0, 0)' });
    });

    it('should render preview with a medium border radius', async () => {
        renderTemplateBlock({
            editorState: true,
            blockSettings: {
                radiusChoice_templatePreview: Radius.Medium,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        expect(await screen.findByTestId(PREVIEW_WRAPPER_TEST_ID)).toHaveStyle({ borderRadius: '4px' });
    });

    it('should render the CTA button with primary styling by default', async () => {
        renderTemplateBlock({
            editorState: false,
            blockSettings: {},
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        const ctaButton = await screen.findByTestId(CTA_BUTTON_TEST_ID);
        expect(ctaButton.getAttribute('style')).toContain(
            'font-size: var(--f-theme-settings-button-primary-font-size)'
        );
    });

    it('should render the CTA button respecting the button styling', async () => {
        renderTemplateBlock({
            editorState: false,
            blockSettings: {
                buttonStyle: 'secondary',
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });
        const ctaButton = await screen.findByTestId(CTA_BUTTON_TEST_ID);
        expect(ctaButton.getAttribute('style')).toContain(
            'font-size: var(--f-theme-settings-button-secondary-font-size)'
        );
    });

    it('should open the template creationFormUri when the CTA is clicked in simple editing mode', async () => {
        const openSpy = vi.fn();
        vi.stubGlobal('open', openSpy);

        renderTemplateBlock({
            editorState: false,
            blockSettings: {
                templateEditing: TemplateEditing.Simple,
            },
            blockTemplates: {
                template: [getTemplateDummyWithPages()],
            },
        });

        const ctaButton = await screen.findByTestId(CTA_BUTTON_TEST_ID);
        await waitFor(() => {
            expect(ctaButton).toBeEnabled();
        });
        await userEvent.click(ctaButton);

        await waitFor(() => {
            expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('/publishing/template/'), '_self');
        });
    });

    it('should render rte-content-html for the title, description, and default CTA label without an editor', async () => {
        renderTemplateBlockWithoutChooser({
            blockSettings: {
                title: convertToRteValue(TextStyles.heading3, 'Template title'),
                description: convertToRteValue(TextStyles.p, 'Template description'),
            },
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(
            await within(screen.getByTestId(TITLE_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent('Template title');
        expect(within(screen.getByTestId(DESCRIPTION_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(
            'Template description'
        );
        expect(within(screen.getByTestId(CTA_BUTTON_TEST_ID)).getByTestId(RTE_CONTENT_HTML_TEST_ID)).toHaveTextContent(
            DEFAULT_BUTTON_LABEL
        );
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the custom CTA button text without an editor', async () => {
        renderTemplateBlockWithoutChooser({
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, 'Start now') },
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(
            await within(screen.getByTestId(CTA_BUTTON_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent('Start now');
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should hide empty title and description content in view mode and keep the CTA label', async () => {
        renderTemplateBlockWithoutChooser({
            blockSettings: { title: '', description: '' },
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(
            within(screen.getByTestId(TITLE_TEST_ID)).queryByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).not.toBeInTheDocument();
        expect(
            within(screen.getByTestId(DESCRIPTION_TEST_ID)).queryByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).not.toBeInTheDocument();
        expect(
            await within(screen.getByTestId(CTA_BUTTON_TEST_ID)).findByTestId(RTE_CONTENT_HTML_TEST_ID)
        ).toHaveTextContent(DEFAULT_BUTTON_LABEL);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should mount editors for the title, description, and CTA button with their placeholders', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(await screen.findAllByTestId(RICH_TEXT_EDITOR_TEST_ID)).toHaveLength(3);

        const title = await getContentEditable(TITLE_TEST_ID);
        const description = await getContentEditable(DESCRIPTION_TEST_ID);
        const button = await getContentEditable(CTA_BUTTON_TEST_ID);

        expect(title).toHaveAttribute('aria-placeholder', TITLE_PLACEHOLDER);
        expect(description).toHaveAttribute('aria-placeholder', DESCRIPTION_PLACEHOLDER);
        expect(title.querySelector('[data-placeholder]')).toHaveAttribute('data-placeholder', TITLE_PLACEHOLDER);
        expect(description.querySelector('[data-placeholder]')).toHaveAttribute(
            'data-placeholder',
            DESCRIPTION_PLACEHOLDER
        );
        expect(button.querySelector('p')).toHaveTextContent(DEFAULT_BUTTON_LABEL);
        expect(screen.queryByTestId(RTE_CONTENT_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should name the title, description and button text editors in edit mode', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(await screen.findByRole('textbox', { name: 'Template title' })).toBeInTheDocument();
        expect(await screen.findByRole('textbox', { name: 'Template description' })).toBeInTheDocument();
        expect(await screen.findByRole('textbox', { name: 'Button text' })).toBeInTheDocument();
    });

    it('should remount the title and description editors when a template is chosen', async () => {
        const [TemplateBlockWithStubs, appBridge] = withAppBridgeBlockStubs(TemplateBlock, { editorState: true });
        let onTemplateChosen: ((event: { template: TemplateLegacy }) => Promise<void>) | undefined;
        appBridge.subscribe.callsFake((eventName, callback) => {
            if (eventName === 'templateChosen') {
                onTemplateChosen = callback as (event: { template: TemplateLegacy }) => Promise<void>;
            }
            return () => {};
        });
        render(<TemplateBlockWithStubs />);

        const titleEditor = await within(screen.getByTestId(TITLE_TEST_ID)).findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        const descriptionEditor = await within(screen.getByTestId(DESCRIPTION_TEST_ID)).findByTestId(
            RICH_TEXT_EDITOR_TEST_ID
        );
        const template: TemplateLegacy = {
            id: TEMPLATE_ID,
            title: 'Chosen template',
            description: 'Chosen description',
            previewUrl: 'https://preview.url',
            projectId: 1,
            height: 1080,
            width: 1920,
            published: true,
        };

        if (!onTemplateChosen) {
            throw new Error('Expected a templateChosen subscription');
        }

        const handleTemplateChosen = onTemplateChosen;

        await act(async () => {
            await handleTemplateChosen({ template });
        });

        await waitFor(() => {
            const nextTitleEditor = within(screen.getByTestId(TITLE_TEST_ID)).getByTestId(RICH_TEXT_EDITOR_TEST_ID);
            const nextDescriptionEditor = within(screen.getByTestId(DESCRIPTION_TEST_ID)).getByTestId(
                RICH_TEXT_EDITOR_TEST_ID
            );

            expect(nextTitleEditor).not.toBe(titleEditor);
            expect(nextDescriptionEditor).not.toBe(descriptionEditor);
            expect(nextTitleEditor).toHaveTextContent('Chosen template');
            expect(nextDescriptionEditor).toHaveTextContent('Chosen description');
        });
        expect(
            appBridge.updateBlockSettings.calledWithMatch({
                title: convertToRteValue(TextStyles.heading3, template.title),
                description: convertToRteValue(TextStyles.p, template.description ?? undefined),
            })
        ).toBe(true);
    });

    it('should edit the CTA label as a paragraph without a toolbar or slash menu', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, 'Start now') },
        });
        const button = screen.getByTestId(CTA_BUTTON_TEST_ID);

        expect(button).toHaveClass(
            '[&_[class*="rte-document"]]:[color:inherit]',
            '[&_[class*="rte-document"]]:[font-family:inherit]',
            '[&_[class*="rte-document"]]:[font-size:inherit]',
            '[&_[class*="rte-document"]]:[line-height:inherit]'
        );

        const editable = await getContentEditable(CTA_BUTTON_TEST_ID);
        const paragraph = requireElement(editable.querySelector('p'), 'Expected the button label to be a paragraph');

        expect(paragraph).toHaveTextContent('Start now');

        act(() => {
            editable.focus();
            const range = document.createRange();
            range.selectNodeContents(paragraph);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event('selectionchange'));
        });
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();

        await userEvent.click(paragraph);
        await userEvent.keyboard('{Control>}a{/Control}/');

        expect(editable).toHaveTextContent(/^\/$/);
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(document.querySelector('.rte-slashMenu__popup')).not.toBeInTheDocument();
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('should save the CTA label as legacy Slate JSON on blur', async () => {
        const { appBridge } = renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, 'Start now') },
        });
        const editable = await getContentEditable(CTA_BUTTON_TEST_ID);

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(editable);
        await userEvent.keyboard('{Control>}a{/Control}/');
        await userEvent.tab();

        await waitFor(() => {
            expectSavedSlateBlock(appBridge, 'buttonText', '/', 'p');
        });
    });

    it.each([
        ['title', TITLE_TEST_ID, 'heading3'],
        ['description', DESCRIPTION_TEST_ID, 'p'],
    ] as const)('should save legacy Slate JSON for %s on blur', async (field, regionTestId, blockType) => {
        const { appBridge } = renderTemplateBlockWithoutChooser({ editorState: true });
        const editable = await getContentEditable(regionTestId);

        appBridge.updateBlockSettings.resetHistory();
        await userEvent.click(editable);
        await userEvent.keyboard(EDITED_MARK);
        await userEvent.tab();

        await waitFor(() => {
            expectSavedSlateBlock(appBridge, field, EDITED_MARK, blockType);
        });
    });

    it.each([
        ['title', TITLE_TEST_ID, 'heading3'],
        ['description', DESCRIPTION_TEST_ID, 'p'],
    ] as const)(
        'should save the %s again when the author returns to the stored text before the host echoes',
        async (field, regionTestId, blockType) => {
            const storedValue = JSON.stringify([{ type: blockType, children: [{ text: 'A' }] }]);
            const { appBridge } = renderTemplateBlockWithoutChooser({
                editorState: true,
                blockSettings: { [field]: storedValue },
            });
            appBridge.updateBlockSettings.callsFake(() => Promise.resolve());
            const editable = await getContentEditable(regionTestId);

            appBridge.updateBlockSettings.resetHistory();
            await userEvent.click(editable);
            await userEvent.keyboard('B');
            await userEvent.tab();
            await waitFor(() => {
                expect(appBridge.updateBlockSettings.callCount).toBe(1);
            });

            await userEvent.click(editable);
            await userEvent.keyboard('{Backspace}');
            await userEvent.tab();
            await waitFor(() => {
                expect(appBridge.updateBlockSettings.callCount).toBe(2);
            });
            expect(appBridge.updateBlockSettings.lastCall.args[0]).toEqual({ [field]: storedValue });
        }
    );

    it.each([
        ['edit', true],
        ['view', false],
    ])('should switch size containment off for the button label editor in %s mode', (_, editorState) => {
        renderTemplateBlockWithoutChooser({
            editorState,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        expect(screen.getByTestId(CTA_BUTTON_TEST_ID)).toHaveClass('[&>div]:!tw-@container-normal');
    });

    it('should zero theme margin-top and keep margin-bottom when the block is not title only', () => {
        renderTemplateBlockWithoutChooser({ editorState: true });
        const title = screen.getByTestId(TITLE_TEST_ID);

        for (const style of THEME_TEXT_STYLES) {
            expect(themeMargin(title, style, 'top')).toBe('0');
            expect(themeMargin(title, style, 'bottom')).toBe('');
        }
    });

    it('should zero theme margin-top and margin-bottom when the block has a title only', () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
            blockSettings: {
                preview: PREVIEW_MODE_NONE,
                hasPageCount: false,
                description: '',
            },
        });
        const title = screen.getByTestId(TITLE_TEST_ID);

        for (const style of THEME_TEXT_STYLES) {
            expect(themeMargin(title, style, 'top')).toBe('0');
            expect(themeMargin(title, style, 'bottom')).toBe('0');
        }
    });

    it('should show alignment buttons in the description toolbar but not in the title toolbar', async () => {
        renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        const titleEditable = await getContentEditable(TITLE_TEST_ID);
        await userEvent.click(titleEditable);
        await userEvent.keyboard('{Control>}a{/Control}');
        expect(await screen.findAllByLabelText('Bold')).not.toHaveLength(0);
        expect(screen.queryAllByLabelText(/align/i)).toHaveLength(0);

        const descriptionEditable = await getContentEditable(DESCRIPTION_TEST_ID);
        await userEvent.click(descriptionEditable);
        await userEvent.keyboard('{Control>}a{/Control}');

        expect(await screen.findAllByLabelText(/align/i)).not.toHaveLength(0);
    });

    it('should turn typed double dashes in the title into an em dash', async () => {
        renderTemplateBlockWithoutChooser({ editorState: true });

        const titleEditable = await getContentEditable(TITLE_TEST_ID);
        await userEvent.click(titleEditable);
        await userEvent.keyboard('{Control>}a{/Control}');
        await userEvent.keyboard('A--');
        await userEvent.keyboard(' ');

        await waitFor(() => expect(screen.getByTestId(TITLE_TEST_ID).textContent).toContain('A—'));
    });

    it.each(['ul', 'ol'])(
        'should keep all the text of a title stored as a %s list when the author types',
        async (type) => {
            const storedTitle = JSON.stringify([
                {
                    type,
                    children: [
                        { type: 'li', children: [{ type: 'lic', children: [{ text: 'Alpha' }] }] },
                        { type: 'li', children: [{ type: 'lic', children: [{ text: 'Beta' }] }] },
                    ],
                },
            ]);
            const { appBridge } = renderTemplateBlockWithoutChooser({
                editorState: true,
                blockSettings: { title: storedTitle },
            });
            const editable = await getContentEditable(TITLE_TEST_ID);

            appBridge.updateBlockSettings.resetHistory();
            await userEvent.click(editable);
            await userEvent.keyboard('Q');
            await userEvent.tab();

            await waitFor(() => {
                expect(appBridge.updateBlockSettings.called).toBe(true);
            });

            const saved = appBridge.updateBlockSettings.lastCall.args[0] as { title: string };

            expect(saved.title).toContain('Alpha');
            expect(saved.title).toContain('Beta');
            expect(saved.title).toContain('Q');
        }
    );

    it('should keep an emptied button label empty while the author types', async () => {
        const { appBridge } = renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, 'Go') },
        });

        const editable = await emptyButtonLabel(appBridge);

        expect(editable.textContent).toBe('');

        await userEvent.keyboard('New');
        await userEvent.tab();

        await waitFor(() => {
            const slate = JSON.parse(getLastSavedButtonText(appBridge)) as Array<{ children: Array<{ text: string }> }>;
            const text = slate.flatMap((node) => node.children.map((child) => child.text)).join('');

            expect(text).toBe('New');
        });
    });

    it('should keep an emptied default button label empty while the author is editing', async () => {
        const { appBridge } = renderTemplateBlockWithoutChooser({
            editorState: true,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
        });

        const editable = await emptyButtonLabel(appBridge);

        expect(editable.textContent).toBe('');
    });

    it.each([
        ['edit', true],
        ['view', false],
    ])('should show the default button label when the stored label is empty in %s mode', async (_, editorState) => {
        renderTemplateBlockWithoutChooser({
            editorState,
            blockTemplates: { template: [getTemplateDummyWithPages()] },
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, '') },
        });

        await waitFor(() => {
            expect(screen.getByTestId(CTA_BUTTON_TEST_ID).textContent).toBe(DEFAULT_BUTTON_LABEL);
        });
    });

    it('should show the default button label again after leaving edit mode', async () => {
        const [TemplateBlockWithStubs, appBridge] = withAppBridgeBlockStubs(TemplateBlock, {
            blockTemplates: { template: [getTemplateDummyWithPages()] },
            blockSettings: { buttonText: convertToRteValue(TextStyles.p, 'Go') },
        });
        appBridge.subscribe.callsFake(() => () => {});

        let isEditing = true;
        const listeners = new Set<() => void>();
        appBridge.context.withArgs('isEditing').returns({
            get: () => isEditing,
            subscribe: (listener: () => void) => {
                listeners.add(listener);

                return () => listeners.delete(listener);
            },
        });

        const setEditing = (nextIsEditing: boolean) =>
            act(() => {
                isEditing = nextIsEditing;

                for (const listener of listeners) {
                    listener();
                }
            });

        render(<TemplateBlockWithStubs />);
        await emptyButtonLabel(appBridge);

        setEditing(false);

        await waitFor(() => {
            expect(screen.getByTestId(CTA_BUTTON_TEST_ID).textContent).toBe(DEFAULT_BUTTON_LABEL);
        });

        setEditing(true);

        const editable = await getContentEditable(CTA_BUTTON_TEST_ID);

        await waitFor(() => {
            expect(editable.textContent).toBe(DEFAULT_BUTTON_LABEL);
        });
    });
});
