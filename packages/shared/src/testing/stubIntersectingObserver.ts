/* (c) Copyright Frontify Ltd., all rights reserved. */

import { vi } from 'vitest';

const FULLY_VISIBLE_RATIO = 1;

class IntersectingObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds = [];
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
    }

    observe(target: Element) {
        const bounds = target.getBoundingClientRect();
        const entry: IntersectionObserverEntry = {
            target,
            isIntersecting: true,
            intersectionRatio: FULLY_VISIBLE_RATIO,
            boundingClientRect: bounds,
            intersectionRect: bounds,
            rootBounds: null,
            time: performance.now(),
        };

        this.callback([entry], this);
    }

    unobserve() {}

    disconnect() {}

    takeRecords(): IntersectionObserverEntry[] {
        return [];
    }
}

/**
 * Replaces the global `IntersectionObserver` with one that reports every observed element as fully visible, because
 * happy-dom never fires intersections. Undo it with `vi.unstubAllGlobals()`.
 *
 * @example
 * beforeEach(() => stubIntersectingObserver());
 * afterEach(() => vi.unstubAllGlobals());
 */
export const stubIntersectingObserver = (): void => {
    vi.stubGlobal('IntersectionObserver', IntersectingObserver);
};
