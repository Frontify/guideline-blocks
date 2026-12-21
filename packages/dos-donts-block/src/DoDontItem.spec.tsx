/* (c) Copyright Frontify Ltd., all rights reserved. */

import { AssetDummy } from '@frontify/app-bridge/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DoDontItem } from './DoDontItem';
import { BlockMode, type DoDontItemProps, DoDontStyle, DoDontType, ItemIconChoice } from './types';

const DOS_DONTS_ASSETS = 'dos-donts-assets';
const DOS_DONTS_ICON = 'dos-donts-icon';
const DOS_DONTS_HEADING = 'dos-donts-heading';
const DOS_DONTS_CONTENT = 'dos-donts-content';

vi.mock('./components/ImageComponent', () => ({
    default: () => <div data-test-id="dos-donts-assets" />,
}));

vi.mock('./hooks/useDoDontAssets', () => ({
    useDoDontAssets: () => ({
        onOpenAssetChooser: vi.fn(),
        onUploadClick: vi.fn(),
        isUploadLoading: false,
        localAltText: undefined,
        setLocalAltText: vi.fn(),
        border: '',
        hasStrikethrough: false,
    }),
}));

vi.mock('@frontify/guideline-blocks-settings/rich-text-editor', () => ({
    RichTextEditor: () => <div data-test-id="rich-text-editor" />,
    getDefaultPluginsWithLinkChooser: () => [],
}));

const defaultProps = {
    id: 'item-1',
    type: DoDontType.Do,
    style: DoDontStyle.Text,
    doColor: { red: 0, green: 200, blue: 165, alpha: 1 },
    dontColor: { red: 255, green: 55, blue: 90, alpha: 1 },
    onChangeItem: vi.fn(),
    title: 'Title',
    body: 'Body',
    editing: false,
    onRemoveSelf: vi.fn(),
    doIconChoice: undefined,
    dontIconChoice: undefined,
    doIconAsset: undefined,
    dontIconAsset: undefined,
    mode: BlockMode.TEXT_AND_IMAGE,
    linkedImage: AssetDummy.with(1),
    appBridge: {
        context: () => ({ get: () => 'block-id' }),
    },
} as unknown as DoDontItemProps;

const renderDoDontItem = (props: Partial<DoDontItemProps> = {}) => render(<DoDontItem {...defaultProps} {...props} />);

describe('DoDontItem', () => {
    it('should render the assets in text and image mode', () => {
        renderDoDontItem({ mode: BlockMode.TEXT_AND_IMAGE });

        expect(screen.getByTestId(DOS_DONTS_ASSETS)).toBeInTheDocument();
    });

    it('should not render the assets in text mode', () => {
        renderDoDontItem({ mode: BlockMode.TEXT });

        expect(screen.queryByTestId(DOS_DONTS_ASSETS)).toBeNull();
    });

    it('should announce a do item as such in the heading', () => {
        renderDoDontItem({ type: DoDontType.Do });

        expect(screen.getByRole('heading', { name: 'Do: Title' })).toBeInTheDocument();
    });

    it("should announce a don't item as such in the heading", () => {
        renderDoDontItem({ type: DoDontType.Dont });

        expect(screen.getByRole('heading', { name: "Don't: Title" })).toBeInTheDocument();
    });

    it('should dim the icon of an empty title in view mode', () => {
        renderDoDontItem({
            style: DoDontStyle.Icons,
            doIconChoice: ItemIconChoice.CHECKMARK,
            title: '',
            body: JSON.stringify([{ type: 'p', children: [{ text: 'Body' }] }]),
        });

        expect(screen.getByTestId(DOS_DONTS_ICON)).toHaveClass('tw-opacity-70');
    });

    it('should dim the icon only while the title placeholder shows in edit mode', () => {
        renderDoDontItem({
            style: DoDontStyle.Icons,
            doIconChoice: ItemIconChoice.CHECKMARK,
            title: '',
            editing: true,
        });

        const icon = screen.getByTestId(DOS_DONTS_ICON);
        expect(icon).not.toHaveClass('tw-opacity-70');
        expect(icon).toHaveClass('group-has-[textarea:placeholder-shown]:tw-opacity-70');
        expect(screen.getByTestId(DOS_DONTS_HEADING)).toHaveClass('tw-group');
        expect(screen.getByRole('textbox', { name: /title of do item/i })).toHaveAttribute(
            'placeholder',
            'Add a title'
        );
    });

    it('should contain the description margins in their own formatting context', () => {
        renderDoDontItem();

        expect(screen.getByTestId(DOS_DONTS_CONTENT)).toHaveClass('tw-flow-root');
    });
});
