/* (c) Copyright Frontify Ltd., all rights reserved. */

import { withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { type CSSProperties, forwardRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_BLOCK_SETTINGS } from './helpers';
import { SandpackTemplate } from './types';
import { UIPatternBlock } from './UIPatternBlock';

import type * as SandpackReact from '@codesandbox/sandpack-react';

// CodeMirror takes no typing in happy-dom, so a textarea stands in for it
vi.mock('@codesandbox/sandpack-react', async () => {
    const actual = await vi.importActual<typeof SandpackReact>('@codesandbox/sandpack-react');
    return {
        ...actual,
        SandpackPreview: forwardRef<HTMLDivElement, { style?: CSSProperties }>(({ style }, ref) => (
            <div ref={ref} className="sp-preview" style={style} />
        )),
        CodeEditor: ({
            code,
            filePath,
            onCodeUpdate,
        }: {
            code: string;
            filePath: string;
            onCodeUpdate: (code: string) => void;
        }) => <textarea aria-label={filePath} value={code} onChange={(event) => onCodeUpdate(event.target.value)} />,
    };
});

const SAVED_FILES = {
    [SandpackTemplate.Vanilla]: {
        '/index.html': '<div>Saved</div>',
        '/styles.css': 'body {}',
    },
    [SandpackTemplate.React]: {
        '/App.js': 'export default () => null;',
    },
};

const renderUIPatternBlock = () => {
    const [UIPatternBlockWithStubs, appBridge] = withAppBridgeBlockStubs(UIPatternBlock, {
        editorState: true,
        blockSettings: { ...DEFAULT_BLOCK_SETTINGS, files: SAVED_FILES },
    });
    const utils = render(<UIPatternBlockWithStubs />);
    return { ...utils, appBridge };
};

const typeInEditor = (filename: string, code: string) =>
    fireEvent.change(screen.getByRole('textbox', { name: filename }), { target: { value: code } });

const getFileSaves = (appBridge: ReturnType<typeof renderUIPatternBlock>['appBridge']) =>
    appBridge.updateBlockSettings.getCalls().filter((call) => 'files' in (call.args[0] as object));

describe('UI Pattern Block saving', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should save the change to a file when switching to another file before the save is due', async () => {
        const { appBridge } = renderUIPatternBlock();

        typeInEditor('/index.html', '<div>Changed</div>');
        fireEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        await act(() => vi.runAllTimersAsync());

        const saves = getFileSaves(appBridge);
        expect(saves).toHaveLength(1);
        expect(saves[0]?.args[0]).toEqual({
            files: {
                ...SAVED_FILES,
                [SandpackTemplate.Vanilla]: { '/index.html': '<div>Changed</div>', '/styles.css': 'body {}' },
            },
        });
    });

    it('should save changes to several files in one call', async () => {
        const { appBridge } = renderUIPatternBlock();

        typeInEditor('/index.html', '<div>Changed</div>');
        fireEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        typeInEditor('/styles.css', 'body { margin: 0; }');
        await act(() => vi.runAllTimersAsync());

        const saves = getFileSaves(appBridge);
        expect(saves).toHaveLength(1);
        expect(saves[0]?.args[0]).toEqual({
            files: {
                ...SAVED_FILES,
                [SandpackTemplate.Vanilla]: {
                    '/index.html': '<div>Changed</div>',
                    '/styles.css': 'body { margin: 0; }',
                },
            },
        });
    });

    it('should not save when opening edit mode or switching files without typing', async () => {
        const { appBridge } = renderUIPatternBlock();

        fireEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        fireEvent.click(screen.getByRole('tab', { name: 'JavaScript' }));
        fireEvent.click(screen.getByRole('tab', { name: 'HTML' }));
        await act(() => vi.runAllTimersAsync());

        expect(getFileSaves(appBridge)).toHaveLength(0);
    });

    it('should save a change that is typed back to the saved code before the save is due', async () => {
        const { appBridge } = renderUIPatternBlock();

        typeInEditor('/index.html', '<div>Changed</div>');
        typeInEditor('/index.html', '<div>Saved</div>');
        await act(() => vi.runAllTimersAsync());

        expect(getFileSaves(appBridge)[0]?.args[0]).toEqual({ files: SAVED_FILES });
    });

    it('should save pending changes when the block is closed', () => {
        const { appBridge, unmount } = renderUIPatternBlock();

        typeInEditor('/index.html', '<div>Changed</div>');
        expect(getFileSaves(appBridge)).toHaveLength(0);
        unmount();

        expect(getFileSaves(appBridge)[0]?.args[0]).toEqual({
            files: {
                ...SAVED_FILES,
                [SandpackTemplate.Vanilla]: { '/index.html': '<div>Changed</div>', '/styles.css': 'body {}' },
            },
        });
    });

    it('should keep the files of earlier saves in a later save', async () => {
        const { appBridge } = renderUIPatternBlock();

        typeInEditor('/index.html', '<div>Changed</div>');
        await act(() => vi.runAllTimersAsync());
        fireEvent.click(screen.getByRole('tab', { name: 'CSS' }));
        typeInEditor('/styles.css', 'body { margin: 0; }');
        await act(() => vi.runAllTimersAsync());

        const saves = getFileSaves(appBridge);
        expect(saves).toHaveLength(2);
        expect(saves[1]?.args[0]).toEqual({
            files: {
                ...SAVED_FILES,
                [SandpackTemplate.Vanilla]: {
                    '/index.html': '<div>Changed</div>',
                    '/styles.css': 'body { margin: 0; }',
                },
            },
        });
    });
});
