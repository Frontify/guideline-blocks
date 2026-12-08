/* (c) Copyright Frontify Ltd., all rights reserved. */

const MAX_NODE_DEPTH = 64;

const parseStoredJson: (text: string) => unknown = JSON.parse;

export const DEFAULT_CANVAS_TITLE = 'Animation Curve';

export type ParsedCanvasTitle = { status: 'extracted'; text: string } | { status: 'empty' } | { status: 'invalid' };

const isNodeObject = (value: unknown): value is object => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isTextLeaf = (value: unknown): value is { text: string } => {
    return isNodeObject(value) && 'text' in value && typeof value.text === 'string';
};

const isUnknownArray = (value: unknown): value is readonly unknown[] => {
    return Array.isArray(value);
};

const extractNodeText = (node: unknown, depth: number): string => {
    if (depth > MAX_NODE_DEPTH) {
        return '';
    }

    if (!isNodeObject(node)) {
        return '';
    }

    if (isTextLeaf(node)) {
        return node.text;
    }

    if (!('children' in node) || !isUnknownArray(node.children)) {
        return '';
    }

    const hasDirectTextLeaf = node.children.some(isTextLeaf);

    if (hasDirectTextLeaf) {
        let text = '';

        for (const child of node.children) {
            text += extractNodeText(child, depth + 1);
        }

        return text;
    }

    const childTexts: string[] = [];

    for (const child of node.children) {
        const text = extractNodeText(child, depth + 1).trim();

        if (text === '') {
            continue;
        }

        childTexts.push(text);
    }

    return childTexts.join(' ');
};

export const parseCanvasTitle = (rawTitle: unknown): ParsedCanvasTitle => {
    if (rawTitle === undefined || rawTitle === null) {
        return { status: 'empty' };
    }

    if (typeof rawTitle !== 'string') {
        return { status: 'invalid' };
    }

    if (rawTitle.trim() === '') {
        return { status: 'empty' };
    }

    let parsed: unknown;

    try {
        parsed = parseStoredJson(rawTitle);
    } catch {
        return { status: 'invalid' };
    }

    if (!isUnknownArray(parsed)) {
        return { status: 'invalid' };
    }

    const blockTexts: string[] = [];

    for (const block of parsed) {
        const text = extractNodeText(block, 0).trim();

        if (text === '') {
            continue;
        }

        blockTexts.push(text);
    }

    if (blockTexts.length === 0) {
        return { status: 'empty' };
    }

    return { status: 'extracted', text: blockTexts.join(' ') };
};

export const getCanvasTitle = (rawTitle: unknown): string => {
    const parsedTitle = parseCanvasTitle(rawTitle);

    switch (parsedTitle.status) {
        case 'extracted':
            return parsedTitle.text;
        case 'empty':
            return DEFAULT_CANVAS_TITLE;
        case 'invalid':
            return DEFAULT_CANVAS_TITLE;
    }
};
