/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Asset } from '@frontify/app-bridge';
import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { stubIntersectingObserver } from '@frontify/guideline-blocks-shared/testing';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DosDontsBlock, DosDontsBlockWrapper } from './DosDontsBlock';
import { DONT_COLOR_DEFAULT_VALUE, DO_COLOR_DEFAULT_VALUE } from './helpers/Color';
import { useDoDontAssets } from './hooks/useDoDontAssets';
import {
    BlockMode,
    DoDontSpacing,
    DoDontStyle,
    DoDontType,
    GroupArrangement,
    type Item,
    ItemIconChoice,
} from './types';

import type * as UseDoDontAssets from './hooks/useDoDontAssets';
import type * as AppBridge from '@frontify/app-bridge';
import type * as GuidelineBlocksShared from '@frontify/guideline-blocks-shared';
const DOS_DONTS_BLOCK = 'dos-donts-block';
const DOS_DONTS_HEADING = 'dos-donts-heading';
const DOS_DONTS_ICON = 'dos-donts-icon';
const RTE_CONTENT_HTML = 'rte-content-html';
const RICH_TEXT_EDITOR = 'rich-text-editor';
const DO_DONT_IMAGE = 'do-dont-image';
const DOS_GROUP = 'dos-donts-group-do';
const DONTS_GROUP = 'dos-donts-group-dont';
const BLOCK_ITEM_WRAPPER = 'block-item-wrapper';
const BLOCK_ITEM_WRAPPER_BUTTON = 'block-item-wrapper-toolbar-btn';
const TOOLBAR_FLYOUT = 'block-item-wrapper-toolbar-flyout';

const uploadMocks = vi.hoisted(() => ({
    uploadFile: vi.fn<(files: FileList) => void>(),
    selectedFiles: null as FileList | null,
    results: [] as Asset[],
    doneAll: false,
}));

vi.mock('@frontify/app-bridge', async (importOriginal) => {
    const actual = await importOriginal<typeof AppBridge>();
    return {
        ...actual,
        // Only the block-level picker accepts multiple files; the per-item pickers stay empty.
        useFileInput: ({ multiple }: { multiple?: boolean }) => [
            vi.fn(),
            { selectedFiles: multiple ? uploadMocks.selectedFiles : null },
        ],
        // Like the real hook, hand out a new upload function on every render.
        useAssetUpload: () => [
            (files: FileList) => uploadMocks.uploadFile(files),
            { results: uploadMocks.results, doneAll: uploadMocks.doneAll },
        ],
    };
});

// A pass-through spy: every call is one render of a Do/Don't item.
vi.mock('./hooks/useDoDontAssets', async (importOriginal) => {
    const actual = await importOriginal<typeof UseDoDontAssets>();
    return { ...actual, useDoDontAssets: vi.fn(actual.useDoDontAssets) };
});

vi.mock('./helpers/Color', async (importOriginal) => {
    return {
        ...(await importOriginal()),
        getDefaultDoColor: vi.fn().mockReturnValue({ r: 0, g: 200, b: 165, a: 1 }),
        getDefaultDontColor: vi.fn().mockReturnValue({ r: 255, g: 55, b: 90, a: 1 }),
    };
});

vi.mock('@frontify/guideline-blocks-shared', async (importOriginal) => {
    const actual = await importOriginal<typeof GuidelineBlocksShared>();
    return {
        ...actual,
        useImageContainer: () => ({
            containerWidth: 300,
            setContainerRef: vi.fn(),
        }),
    };
});

describe("Dos & Don'ts Block", () => {
    beforeEach(() => {
        uploadMocks.uploadFile.mockReset();
        uploadMocks.selectedFiles = null;
        uploadMocks.results = [];
        uploadMocks.doneAll = false;
    });

    it('renders a dos donts block', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: { columns: 2 },
        });

        render(<DosDontsBlockWithStubs />);

        expect(screen.getByTestId(DOS_DONTS_BLOCK)).toBeTruthy();
    });

    it('renders default theme colors from mocked helper', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: {
                columns: 2,
                hasCustomDoColor: false,
                hasCustomDontColor: false,
            },
        });

        render(<DosDontsBlockWithStubs />);

        const headings = screen.getAllByTestId(DOS_DONTS_HEADING);

        expect(getComputedStyle(headings[0]).color).toBe('rgb(0, 200, 165)');
        expect(getComputedStyle(headings[1]).color).toBe('rgb(255, 55, 90)');
    });

    it('should render empty descriptions as blank lines and no editor in view mode', async () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: { columns: 2 },
        });

        render(<DosDontsBlockWithStubs />);

        const descriptions = await screen.findAllByTestId(RTE_CONTENT_HTML);
        expect(descriptions.map((description) => description.textContent)).toEqual(['', '']);
        expect(screen.queryByTestId(RICH_TEXT_EDITOR)).toBeNull();
    });

    it('renders an empty dos donts block in edit mode', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            editorState: true,
            blockSettings: {
                columns: 2,
                style: DoDontStyle.Icons,
                dontIconChoice: ItemIconChoice.CHECKMARK,
                doIconChoice: ItemIconChoice.CHECKMARK,
            },
        });

        render(<DosDontsBlockWithStubs />);

        expect(screen.getAllByPlaceholderText('Add a title')[0]).toBeTruthy();
        expect(screen.getByTestId(DOS_DONTS_BLOCK)).toBeTruthy();
    });

    it('renders a dos donts block with the underline style', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: {
                columns: 2,
                style: DoDontStyle.Underline,
            },
        });

        render(<DosDontsBlockWithStubs />);

        expect(screen.queryByTestId(DOS_DONTS_ICON)).toBeNull();
        const next = screen.getAllByTestId(DOS_DONTS_HEADING)[0].nextElementSibling;
        expect(next).not.toBeNull();
        expect(next?.tagName).toBe('HR');
    });

    it('renders a dos donts block with the correct layout', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: {
                columns: 3,
                isCustomColumnGutter: true,
                customColumnGutterValue: '20px',
            },
        });

        render(<DosDontsBlockWithStubs />);

        const block = screen.getByTestId(DOS_DONTS_BLOCK);
        expect(block.classList.contains('@md:tw-grid-cols-3')).toBe(true);
        expect(getComputedStyle(block).columnGap).toBe('20px');
    });

    it('renders a dos donts block with the correct colors', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            blockSettings: {
                columns: 2,
                hasCustomDoColor: true,
                hasCustomDontColor: true,
                doColor: DO_COLOR_DEFAULT_VALUE,
                dontColor: DONT_COLOR_DEFAULT_VALUE,
            },
        });

        render(<DosDontsBlockWithStubs />);

        const headings = screen.getAllByTestId(DOS_DONTS_HEADING);
        expect(getComputedStyle(headings[0]).color).toBe('rgb(0, 200, 165)');
        expect(getComputedStyle(headings[1]).color).toBe('rgb(255, 55, 90)');
    });

    it('renders alt text for images', () => {
        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlockWrapper, {
            blockSettings: {
                mode: BlockMode.TEXT_AND_IMAGE,
                columns: 2,
                hasCustomDoColor: true,
                hasCustomDontColor: true,
                doColor: DO_COLOR_DEFAULT_VALUE,
                dontColor: DONT_COLOR_DEFAULT_VALUE,
                items: [
                    {
                        id: 1,
                        body: 'Test',
                        title: 'Test',
                        alt: 'Alt text',
                        type: DoDontType.Do,
                    },
                ],
            },
            blockAssets: { 1: [AssetDummy.with(1)] },
        });

        render(<DosDontsBlockWithStubs />);
        const image = screen.getByTestId(DO_DONT_IMAGE);
        expect(image).toHaveAttribute('alt', 'Alt text');
    });

    it('writes content to a dos donts block', async () => {
        const user = userEvent.setup();

        const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
            editorState: true,
            blockSettings: {
                columns: 2,
                columnGutterChoice: DoDontSpacing.Large,
                rowGutterChoice: DoDontSpacing.Large,
            },
        });

        render(<DosDontsBlockWithStubs />);

        const headings = screen.getAllByTestId(DOS_DONTS_HEADING);

        const firstTextarea = headings[0].querySelector('textarea');
        expect(firstTextarea).toBeTruthy();
        await user.type(firstTextarea!, 'Do this');
        expect((firstTextarea as HTMLTextAreaElement).value).toBe('Do this');

        const secondTextarea = headings[1].querySelector('textarea');
        expect(secondTextarea).toBeTruthy();
        await user.type(secondTextarea!, 'Dont do this');
        expect((secondTextarea as HTMLTextAreaElement).value).toBe('Dont do this');
    });

    describe('type labels', () => {
        const ITEMS: Item[] = [
            { id: '1', type: DoDontType.Do, title: 'Keep clear space', body: '' },
            { id: '2', type: DoDontType.Dont, title: 'Stretch the logo', body: '' },
        ];

        it('should announce the default labels when none are set', () => {
            const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
                blockSettings: { columns: 2, items: ITEMS },
            });

            render(<DosDontsBlockWithStubs />);

            expect(screen.getByRole('heading', { name: 'Do: Keep clear space' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: "Don't: Stretch the logo" })).toBeInTheDocument();
        });

        it('should announce the labels from the settings', () => {
            const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
                blockSettings: { columns: 2, items: ITEMS, doLabel: 'Richtig:', dontLabel: 'Falsch –' },
            });

            render(<DosDontsBlockWithStubs />);

            expect(screen.getByRole('heading', { name: 'Richtig: Keep clear space' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Falsch – Stretch the logo' })).toBeInTheDocument();
        });

        it('should fall back to the default labels when they are cleared', () => {
            const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlock, {
                blockSettings: { columns: 2, items: ITEMS, doLabel: '', dontLabel: ' ' },
            });

            render(<DosDontsBlockWithStubs />);

            expect(screen.getByRole('heading', { name: 'Do: Keep clear space' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: "Don't: Stretch the logo" })).toBeInTheDocument();
        });
    });

    describe('saving items', () => {
        const items = [
            { id: '1', title: 'Saved title', body: '', type: DoDontType.Do },
            { id: '2', title: '', body: '', type: DoDontType.Dont },
        ];

        const renderEditableBlock = () => {
            const [DosDontsBlockWithStubs, appBridge] = withAppBridgeBlockStubs(DosDontsBlock, {
                editorState: true,
                blockSettings: { columns: 2, items },
            });
            render(<DosDontsBlockWithStubs />);
            appBridge.updateBlockSettings.resetHistory();
            return appBridge;
        };

        it('should not save when a title is blurred without changes', async () => {
            const user = userEvent.setup();
            const appBridge = renderEditableBlock();

            await user.click(screen.getByDisplayValue('Saved title'));
            await user.tab();

            expect(appBridge.updateBlockSettings.called).toBe(false);
        });

        it('should save the title once when it is blurred after typing', async () => {
            const user = userEvent.setup();
            const appBridge = renderEditableBlock();

            await user.type(screen.getByDisplayValue('Saved title'), ' changed');

            expect(appBridge.updateBlockSettings.called).toBe(false);

            await user.tab();

            expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
            expect(appBridge.updateBlockSettings.getCall(0).args[0]).toMatchObject({
                items: [{ id: '1', title: 'Saved title changed' }, { id: '2' }],
            });
        });

        it('should save the typed title and then remove the item when delete is clicked right after typing', async () => {
            const user = userEvent.setup();
            const appBridge = renderEditableBlock();

            await user.type(screen.getByDisplayValue('Saved title'), ' changed');
            const [, deleteButton] = within(screen.getAllByTestId(BLOCK_ITEM_WRAPPER)[0]).getAllByTestId(
                BLOCK_ITEM_WRAPPER_BUTTON
            );
            await user.click(deleteButton);

            expect(appBridge.updateBlockSettings.callCount).toBe(2);
            expect(appBridge.updateBlockSettings.getCall(0).args[0]).toMatchObject({
                items: [{ id: '1', title: 'Saved title changed' }, { id: '2' }],
            });
            expect(appBridge.updateBlockSettings.lastCall.args[0]).toEqual({ items: [items[1]] });
            expect(screen.queryByDisplayValue('Saved title changed')).toBeNull();
        });

        it('should not save when a drag starts', async () => {
            const appBridge = renderEditableBlock();

            const [dragHandle] = within(screen.getAllByTestId(BLOCK_ITEM_WRAPPER)[0]).getAllByTestId(
                BLOCK_ITEM_WRAPPER_BUTTON
            );
            dragHandle.focus();
            fireEvent.keyDown(dragHandle, { code: 'Enter', key: 'Enter' });
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

            expect(screen.getAllByDisplayValue('Saved title')).toHaveLength(2);
            expect(appBridge.updateBlockSettings.called).toBe(false);
            fireEvent.keyDown(document, { code: 'Escape', key: 'Escape' });
        });

        it('should keep a typed title in the same textarea when a pointer drag starts', async () => {
            const appBridge = renderEditableBlock();
            const textarea = screen.getByDisplayValue('Saved title');
            fireEvent.change(textarea, { target: { value: 'Typed title' } });

            const [dragHandle] = within(screen.getAllByTestId(BLOCK_ITEM_WRAPPER)[0]).getAllByTestId(
                BLOCK_ITEM_WRAPPER_BUTTON
            );
            fireEvent.pointerDown(dragHandle, { isPrimary: true, button: 0, clientX: 0, clientY: 0 });
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

            try {
                expect(textarea).toBeInTheDocument();
                expect(textarea).toHaveValue('Typed title');
                expect(appBridge.updateBlockSettings.called).toBe(false);

                fireEvent.blur(textarea);

                expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
                expect(appBridge.updateBlockSettings.getCall(0).args[0]).toMatchObject({
                    items: [{ id: '1', title: 'Typed title' }, { id: '2' }],
                });
            } finally {
                fireEvent.keyDown(document, { code: 'Escape', key: 'Escape' });
                // The pointer sensor swallows clicks for 50 ms after a drag ends.
                await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
            }
        });
    });

    describe('uploading images', () => {
        it('should upload dropped images only once and add them as items when the upload is done', async () => {
            const user = userEvent.setup();
            const files = [new File([''], 'image.png', { type: 'image/png' })] as unknown as FileList;
            uploadMocks.selectedFiles = files;

            const [DosDontsBlockWithStubs] = withAppBridgeBlockStubs(DosDontsBlockWrapper, {
                editorState: true,
                blockSettings: { columns: 2, mode: BlockMode.TEXT_AND_IMAGE },
            });

            const { rerender } = render(<DosDontsBlockWithStubs />);

            await user.click(screen.getByRole('button', { name: /add as do$/i }));

            expect(uploadMocks.uploadFile).toHaveBeenCalledOnce();
            expect(uploadMocks.uploadFile).toHaveBeenCalledWith(files);

            uploadMocks.results = [AssetDummy.with(1)];
            uploadMocks.doneAll = true;
            rerender(<DosDontsBlockWithStubs />);

            expect(uploadMocks.uploadFile).toHaveBeenCalledOnce();
            expect(screen.getAllByPlaceholderText('Add a title')).toHaveLength(3);
        });
    });

    describe("grouping Dos and Don'ts", () => {
        const createItem = (id: string, type: DoDontType): Item => ({ id, type, title: id, body: '' });

        // Interleaved and uneven on purpose: three Dos, one Don't, and a Do after the Don't.
        const ITEMS = [
            createItem('do-1', DoDontType.Do),
            createItem('dont-1', DoDontType.Dont),
            createItem('do-2', DoDontType.Do),
            createItem('do-3', DoDontType.Do),
        ];

        const GUTTERS = {
            isCustomColumnGutter: true,
            customColumnGutterValue: '20px',
            isCustomRowGutter: true,
            customRowGutterValue: '40px',
        };

        // The title is a heading in view mode and a textarea in edit mode; view mode prefixes the type for
        // screen readers.
        const getTitles = (scope: HTMLElement) =>
            within(scope)
                .getAllByTestId(DOS_DONTS_HEADING)
                .map(
                    (heading) =>
                        heading.querySelector('textarea')?.value ?? heading.textContent?.replace(/^Do(n't)?: /, '')
                );

        const getGroupNames = () => screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'));

        const renderBlock = (blockSettings: Record<string, unknown>, editorState = false) => {
            const [DosDontsBlockWithStubs, appBridge] = withAppBridgeBlockStubs(DosDontsBlock, {
                editorState,
                blockSettings: { columns: '2', keepSideBySide: false, items: ITEMS, ...GUTTERS, ...blockSettings },
            });
            render(<DosDontsBlockWithStubs />);
            return appBridge;
        };

        afterEach(() => {
            vi.restoreAllMocks();
        });

        describe.each([
            { mode: 'view', editorState: false },
            { mode: 'edit', editorState: true },
        ])('in $mode mode', ({ editorState }) => {
            it.each([
                { state: 'missing', settings: {} },
                { state: 'off', settings: { isGroupedByType: false, groupArrangement: GroupArrangement.SideBySide } },
            ])('should render one grid in the order of the items when the switch is $state', ({ settings }) => {
                renderBlock(settings, editorState);

                const block = screen.getByTestId(DOS_DONTS_BLOCK);
                expect(screen.queryByRole('group')).not.toBeInTheDocument();
                expect(block).toHaveClass('tw-grid', '@sm:tw-grid-cols-2');
                expect(block).toHaveStyle({ columnGap: '20px', rowGap: '40px' });
                expect(getTitles(block)).toEqual(['do-1', 'dont-1', 'do-2', 'do-3']);
            });

            it.each([
                { columns: '1', gridClasses: ['tw-grid-cols-1'] },
                { columns: '2', gridClasses: ['@sm:tw-grid-cols-2'] },
                { columns: '3', gridClasses: ['@md:tw-grid-cols-3', '@sm:tw-grid-cols-2'] },
                { columns: '4', gridClasses: ['@md:tw-grid-cols-4', '@sm:tw-grid-cols-3', '@xs:tw-grid-cols-2'] },
            ])("should stack a Dos grid on a Don'ts grid with $columns columns", ({ columns, gridClasses }) => {
                renderBlock({ isGroupedByType: true, columns }, editorState);

                expect(getGroupNames()).toEqual(['Dos', "Don'ts"]);
                const dos = screen.getByRole('group', { name: 'Dos' });
                const donts = screen.getByRole('group', { name: "Don'ts" });
                expect(getTitles(dos)).toEqual(['do-1', 'do-2', 'do-3']);
                expect(getTitles(donts)).toEqual(['dont-1']);

                for (const group of [dos, donts]) {
                    expect(group).toHaveClass('tw-grid', ...gridClasses);
                    expect(group).toHaveStyle({ columnGap: '20px', rowGap: '40px' });
                }

                const block = screen.getByTestId(DOS_DONTS_BLOCK);
                expect(block).toHaveClass('tw-flex', 'tw-flex-col');
                expect(block).toHaveStyle({ rowGap: '40px' });
            });

            it("should show Dos in a left column and Don'ts in a right column side by side", () => {
                renderBlock(
                    { isGroupedByType: true, groupArrangement: GroupArrangement.SideBySide, columns: '4' },
                    editorState
                );

                expect(getGroupNames()).toEqual(['Dos', "Don'ts"]);
                const dos = screen.getByRole('group', { name: 'Dos' });
                const donts = screen.getByRole('group', { name: "Don'ts" });
                expect(getTitles(dos)).toEqual(['do-1', 'do-2', 'do-3']);
                expect(getTitles(donts)).toEqual(['dont-1']);

                const block = screen.getByTestId(DOS_DONTS_BLOCK);
                expect(block).toHaveClass('tw-grid', 'tw-grid-cols-2');
                // One row per item of the longer list, shared by both columns.
                expect(block).toHaveStyle({ columnGap: '20px', rowGap: '40px', gridTemplateRows: 'repeat(3, auto)' });
                expect(dos).toHaveClass('tw-col-start-1', 'tw-grid-cols-1', 'tw-grid-rows-subgrid', 'tw-row-span-full');
                expect(donts).toHaveClass(
                    'tw-col-start-2',
                    'tw-grid-cols-1',
                    'tw-grid-rows-subgrid',
                    'tw-row-span-full'
                );

                // Neither the column count nor the container width changes the two columns.
                for (const element of [block, dos, donts]) {
                    expect(element.className).not.toContain('@');
                    expect(element.className).not.toContain('tw-grid-cols-4');
                }
            });

            it.each([GroupArrangement.Stacked, GroupArrangement.SideBySide])(
                'should render nothing for a group without items when %s',
                (groupArrangement) => {
                    renderBlock(
                        {
                            isGroupedByType: true,
                            groupArrangement,
                            items: ITEMS.filter((item) => item.type === DoDontType.Dont),
                        },
                        editorState
                    );

                    expect(getGroupNames()).toEqual(["Don'ts"]);
                    expect(screen.queryByTestId(DOS_GROUP)).not.toBeInTheDocument();
                    expect(getTitles(screen.getByTestId(DONTS_GROUP))).toEqual(['dont-1']);
                }
            );
        });

        it("should keep lone Don'ts in the right column side by side", () => {
            renderBlock({
                isGroupedByType: true,
                groupArrangement: GroupArrangement.SideBySide,
                items: ITEMS.filter((item) => item.type === DoDontType.Dont),
            });

            expect(screen.getByRole('group', { name: "Don'ts" })).toHaveClass('tw-col-start-2');
        });

        it('should move an item to the other group when its type changes', async () => {
            const user = userEvent.setup();
            const appBridge = renderBlock({ isGroupedByType: true }, true);

            const [firstDo] = within(screen.getByRole('group', { name: 'Dos' })).getAllByTestId(BLOCK_ITEM_WRAPPER);
            await user.click(within(firstDo).getByTestId(TOOLBAR_FLYOUT));
            await user.click(await screen.findByText('Change to "don\'t"'));

            expect(getTitles(screen.getByRole('group', { name: 'Dos' }))).toEqual(['do-2', 'do-3']);
            expect(getTitles(screen.getByRole('group', { name: "Don'ts" }))).toEqual(['do-1', 'dont-1']);
            // The stored array keeps its order; only the type of the item changed.
            const savedItems = (appBridge.updateBlockSettings.lastCall.args[0] as { items: Item[] }).items;
            expect(savedItems.map(({ id, type }) => [id, type])).toEqual([
                ['do-1', DoDontType.Dont],
                ['dont-1', DoDontType.Dont],
                ['do-2', DoDontType.Do],
                ['do-3', DoDontType.Do],
            ]);
        });

        describe('sorting by keyboard', () => {
            // happy-dom has no layout engine, so dnd-kit's keyboard sensor sees every item at 0x0. Lay the two
            // groups out as side-by-side columns of fixed-size cells so a key press resolves to the next cell.
            // Like the real columns, both are as tall as the longer list.
            const CELL_SIZE = 100;
            const GAP = 30;
            const GROUP_TEST_IDS = [DOS_GROUP, DONTS_GROUP];

            const createRect = (left: number, top: number, width: number, height: number) =>
                ({
                    x: left,
                    y: top,
                    left,
                    top,
                    width,
                    height,
                    right: left + width,
                    bottom: top + height,
                    toJSON: () => ({}),
                }) as DOMRect;

            const getColumnIndex = (element: HTMLElement | null) =>
                GROUP_TEST_IDS.indexOf(element?.dataset.testId ?? '');

            const getLayoutRect = (element: HTMLElement) => {
                const ownColumn = getColumnIndex(element);
                if (ownColumn !== -1) {
                    const rows = Math.max(
                        ...GROUP_TEST_IDS.map((testId) => screen.queryByTestId(testId)?.children.length ?? 0)
                    );
                    return createRect(ownColumn * (CELL_SIZE + GAP), 0, CELL_SIZE, rows * CELL_SIZE + (rows - 1) * GAP);
                }
                const parent = element.parentElement;
                const parentColumn = getColumnIndex(parent);
                if (parent && parentColumn !== -1) {
                    const row = Array.from(parent.children).indexOf(element);
                    return createRect(parentColumn * (CELL_SIZE + GAP), row * (CELL_SIZE + GAP), CELL_SIZE, CELL_SIZE);
                }
                return undefined;
            };

            const mockSideBySideLayout = () => {
                const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
                vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
                    function (this: HTMLElement) {
                        return getLayoutRect(this) ?? originalGetBoundingClientRect.call(this);
                    }
                );
                vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
                    return getLayoutRect(this)?.width ?? 0;
                });
                vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
                    return getLayoutRect(this)?.height ?? 0;
                });
            };

            // The drag handle is replaced by a placeholder once dragging starts, so only the activation key goes
            // to the handle; dnd-kit listens for the remaining keys on the document after a tick.
            const moveItemByKeyboard = async (groupName: string, itemIndex: number, keys: string[]) => {
                const group = screen.getByRole('group', { name: groupName });
                const itemWrapper = within(group).getAllByTestId(BLOCK_ITEM_WRAPPER)[itemIndex];
                const [dragHandle] = within(itemWrapper).getAllByTestId(BLOCK_ITEM_WRAPPER_BUTTON);
                dragHandle.focus();
                fireEvent.keyDown(dragHandle, { code: 'Enter', key: 'Enter' });
                for (const key of [...keys, 'Enter']) {
                    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
                    fireEvent.keyDown(document.body, { code: key, key });
                }
            };

            const SORT_SETTINGS = {
                isGroupedByType: true,
                groupArrangement: GroupArrangement.SideBySide,
                customColumnGutterValue: `${GAP}px`,
                customRowGutterValue: `${GAP}px`,
            };

            it('should sort an item inside its group', async () => {
                mockSideBySideLayout();
                const appBridge = renderBlock(
                    { ...SORT_SETTINGS, items: [...ITEMS, createItem('dont-2', DoDontType.Dont)] },
                    true
                );

                await moveItemByKeyboard('Dos', 0, ['ArrowDown', 'ArrowDown']);

                await waitFor(() => {
                    expect(getTitles(screen.getByRole('group', { name: 'Dos' }))).toEqual(['do-2', 'do-3', 'do-1']);
                });
                expect(getTitles(screen.getByRole('group', { name: "Don'ts" }))).toEqual(['dont-1', 'dont-2']);
                // Still one array: the Don'ts keep their order and their place between the Dos.
                const savedItems = (appBridge.updateBlockSettings.lastCall.args[0] as { items: Item[] }).items;
                expect(savedItems.map((item) => item.id)).toEqual(['dont-1', 'do-2', 'do-3', 'do-1', 'dont-2']);
            });

            it('should not sort an item into the other group', async () => {
                mockSideBySideLayout();
                const appBridge = renderBlock(
                    {
                        ...SORT_SETTINGS,
                        items: [
                            createItem('do-1', DoDontType.Do),
                            createItem('dont-1', DoDontType.Dont),
                            createItem('dont-2', DoDontType.Dont),
                            createItem('dont-3', DoDontType.Dont),
                        ],
                    },
                    true
                );

                // Two rows down, the lone Do is next to the last Don't and far away from its own place.
                await moveItemByKeyboard('Dos', 0, ['ArrowDown', 'ArrowDown', 'ArrowRight']);
                await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

                expect(getTitles(screen.getByRole('group', { name: 'Dos' }))).toEqual(['do-1']);
                expect(getTitles(screen.getByRole('group', { name: "Don'ts" }))).toEqual([
                    'dont-1',
                    'dont-2',
                    'dont-3',
                ]);
                expect(appBridge.updateBlockSettings.called).toBe(false);
            });
        });
    });

    describe('re-renders', () => {
        const RENDER_SETTINGS = {
            mode: BlockMode.TEXT_AND_IMAGE,
            items: [
                { id: 'do-1', title: 'do-1', body: '', type: DoDontType.Do },
                { id: 'dont-1', title: 'dont-1', body: '', type: DoDontType.Dont },
            ],
            hasCustomDoColor: true,
            doColor: { red: 79, green: 70, blue: 229, alpha: 1 },
            hasCustomDontColor: true,
            dontColor: { red: 219, green: 39, blue: 119, alpha: 1 },
            hasBackground: true,
            backgroundColor: { red: 240, green: 240, blue: 240, alpha: 1 },
            hasBorder: true,
            borderColor: { red: 10, green: 10, blue: 10, alpha: 1 },
        };

        const renderAndResetSpy = async () => {
            const [DosDontsBlockWithStubs, appBridge] = withAppBridgeBlockStubs(DosDontsBlockWrapper, {
                editorState: true,
                blockSettings: RENDER_SETTINGS,
                blockAssets: { 'do-1': [AssetDummy.with(1)] },
            });
            render(<DosDontsBlockWithStubs />);
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
            vi.mocked(useDoDontAssets).mockClear();
            return appBridge;
        };

        const getRenderedItemIds = () => vi.mocked(useDoDontAssets).mock.calls.map(([{ id }]) => id);

        it('should not re-render the items when an unrelated setting changes', async () => {
            const appBridge = await renderAndResetSpy();

            await act(() => appBridge.updateBlockSettings({ keepSideBySide: true }));

            expect(getRenderedItemIds()).toEqual([]);
        });

        it('should re-render the items when a colour they use changes', async () => {
            const appBridge = await renderAndResetSpy();

            await act(() => appBridge.updateBlockSettings({ doColor: { red: 0, green: 0, blue: 0, alpha: 1 } }));

            expect(new Set(getRenderedItemIds())).toEqual(new Set(['do-1', 'dont-1']));
        });
    });

    describe('rich text body', () => {
        const legacyParagraph = (text: string) => JSON.stringify([{ type: 'p', children: [{ text }] }]);

        const renderBodyBlock = (editorState: boolean, body: string, type: DoDontType = DoDontType.Do) => {
            const [DosDontsBlockWithStubs, appBridge] = withAppBridgeBlockStubs(DosDontsBlock, {
                editorState,
                blockSettings: {
                    columns: 2,
                    items: [{ id: '1', title: 'Saved title', body, type }],
                },
            });
            const utils = render(<DosDontsBlockWithStubs />);
            appBridge.updateBlockSettings.resetHistory();
            return { ...utils, appBridge };
        };

        // The editor commits when focus leaves it, toolbar included. The title sits outside that field.
        const blurEditor = async (user: ReturnType<typeof userEvent.setup>) => {
            await user.click(screen.getByDisplayValue('Saved title'));
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        };

        beforeEach(() => {
            stubIntersectingObserver();
        });

        afterEach(() => {
            vi.unstubAllGlobals();
        });

        it('should render a stored legacy body in view mode', async () => {
            renderBodyBlock(false, legacyParagraph('Do this'));

            expect(await screen.findByTestId(RTE_CONTENT_HTML)).toHaveTextContent(/^Do this$/);
            expect(screen.queryByTestId(RICH_TEXT_EDITOR)).not.toBeInTheDocument();
        });

        it('should show the description placeholder and save legacy slate json to the item body on blur', async () => {
            const user = userEvent.setup();
            const { appBridge } = renderBodyBlock(true, '');

            const editor = await screen.findByTestId(RICH_TEXT_EDITOR);
            const description = within(editor).getByRole('textbox');
            expect(description).toHaveAttribute('aria-placeholder', 'Add a description');

            await user.click(description);
            await user.type(description, 'Keep this');
            await blurEditor(user);

            expect(appBridge.updateBlockSettings.calledOnce).toBe(true);
            const savedItems = (appBridge.updateBlockSettings.getCall(0).args[0] as { items: Item[] }).items;
            expect(JSON.parse(savedItems[0].body)).toEqual([{ type: 'p', children: [{ text: 'Keep this' }] }]);
        });

        it.each([
            [DoDontType.Do, 'Description of do item'],
            [DoDontType.Dont, "Description of don't item"],
        ])('should name the description editor of a %s item in edit mode', async (type, label) => {
            renderBodyBlock(true, '', type);

            expect(await screen.findByRole('textbox', { name: label })).toBeInTheDocument();
        });
    });
});
