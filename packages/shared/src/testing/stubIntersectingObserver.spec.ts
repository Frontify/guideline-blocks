/* (c) Copyright Frontify Ltd., all rights reserved. */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubIntersectingObserver } from './stubIntersectingObserver';

/**
 * @vitest-environment happy-dom
 */
describe('stubIntersectingObserver', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should report an observed element as fully visible', () => {
        stubIntersectingObserver();
        const callback = vi.fn<IntersectionObserverCallback>();
        const element = document.createElement('div');

        const observer = new IntersectionObserver(callback);
        observer.observe(element);

        expect(callback).toHaveBeenCalledOnce();
        expect(callback).toHaveBeenCalledWith(
            [expect.objectContaining({ target: element, isIntersecting: true, intersectionRatio: 1 })],
            observer
        );
    });
});
