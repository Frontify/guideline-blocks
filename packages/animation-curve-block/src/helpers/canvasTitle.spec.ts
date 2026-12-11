/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, test } from 'vitest';

import { DEFAULT_CANVAS_TITLE, getCanvasTitle, parseCanvasTitle } from './canvasTitle';

const heading = (text: string, type = 'heading3') => {
    return {
        type,
        children: [{ text }],
    };
};

const stored = (value: unknown) => {
    return JSON.stringify(value);
};

const nest = (wraps: number, text: string) => {
    let node: unknown = { text };

    for (let wrap = 0; wrap < wraps; wrap += 1) {
        node = { children: [node] };
    }

    return node;
};

describe('parseCanvasTitle', () => {
    test('should extract a heading3 title', () => {
        expect(parseCanvasTitle(stored([heading('Ease In')]))).toEqual({
            status: 'extracted',
            text: 'Ease In',
        });
    });

    test('should concatenate marked text runs without inserting a separator', () => {
        const title = stored([
            {
                type: 'heading3',
                children: [{ text: 'Ease ' }, { text: 'In', bold: true }],
            },
        ]);

        expect(parseCanvasTitle(title)).toEqual({ status: 'extracted', text: 'Ease In' });
    });

    test('should keep marked text inside a nested inline and join that inline with surrounding text', () => {
        const title = stored([
            {
                type: 'heading3',
                children: [
                    { text: 'Open ' },
                    {
                        type: 'a',
                        children: [{ text: 'the ' }, { text: 'docs', bold: true }],
                    },
                    { text: ' now' },
                ],
            },
        ]);

        expect(parseCanvasTitle(title)).toEqual({ status: 'extracted', text: 'Open the docs now' });
    });

    test('should keep punctuation tight around a nested inline element', () => {
        const title = stored([
            {
                type: 'heading3',
                children: [{ text: 'See (' }, { type: 'a', children: [{ text: 'docs' }] }, { text: ').' }],
            },
        ]);

        expect(parseCanvasTitle(title)).toEqual({ status: 'extracted', text: 'See (docs).' });
    });

    test('should join top-level blocks with a space', () => {
        const title = stored([heading('Ease'), heading('In', 'p')]);

        expect(parseCanvasTitle(title)).toEqual({ status: 'extracted', text: 'Ease In' });
    });

    test('should join nested block children with a space', () => {
        const title = stored([
            {
                type: 'blockquote',
                children: [heading('Ease'), heading('In', 'p')],
            },
        ]);

        expect(parseCanvasTitle(title)).toEqual({ status: 'extracted', text: 'Ease In' });
    });

    test.each([
        ['undefined', undefined],
        ['null', null],
        ['an empty string', ''],
        ['whitespace', '   '],
        ['an empty array', stored([])],
        ['whitespace text', stored([heading('   ')])],
    ])('should return empty for %s', (_label, rawTitle) => {
        expect(parseCanvasTitle(rawTitle)).toEqual({ status: 'empty' });
    });

    test('should return invalid for malformed JSON', () => {
        expect(parseCanvasTitle('{')).toEqual({ status: 'invalid' });
    });

    test.each([
        ['a number', 42],
        ['an object', {}],
        ['an array', []],
    ])('should return invalid for a non-string %s', (_label, rawTitle) => {
        expect(parseCanvasTitle(rawTitle)).toEqual({ status: 'invalid' });
    });

    test.each([
        ['an object', stored({ text: 'Hi' })],
        ['a string', stored('Hi')],
        ['a number', stored(1)],
    ])('should return invalid for non-array JSON (%s)', (_label, rawTitle) => {
        expect(parseCanvasTitle(rawTitle)).toEqual({ status: 'invalid' });
    });

    test.each([
        ['missing children', stored([{ type: 'heading3' }])],
        ['empty children', stored([{ type: 'heading3', children: [] }])],
        ['non-string text', stored([{ text: 1 }])],
    ])('should return empty for %s', (_label, rawTitle) => {
        expect(parseCanvasTitle(rawTitle)).toEqual({ status: 'empty' });
    });

    test('should still read text nested exactly 64 levels deep', () => {
        expect(parseCanvasTitle(stored([nest(64, 'Deep')]))).toEqual({
            status: 'extracted',
            text: 'Deep',
        });
    });

    test('should return empty when text is nested deeper than 64 levels', () => {
        expect(parseCanvasTitle(stored([nest(65, 'Hidden')]))).toEqual({ status: 'empty' });
    });
});

describe('getCanvasTitle', () => {
    test('should return the extracted text', () => {
        expect(getCanvasTitle(stored([heading('Ease In')]))).toBe('Ease In');
    });

    test.each([
        ['undefined', undefined],
        ['null', null],
        ['a number', 42],
        ['an object', {}],
        ['an array', []],
        ['whitespace', '   '],
        ['malformed JSON', '{'],
        ['non-array JSON', stored({ text: 'Hi' })],
        ['an empty title', stored([heading('   ')])],
    ])('should fall back for %s', (_label, rawTitle) => {
        expect(getCanvasTitle(rawTitle)).toBe(DEFAULT_CANVAS_TITLE);
    });
});
