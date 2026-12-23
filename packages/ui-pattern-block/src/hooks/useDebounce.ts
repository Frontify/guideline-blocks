/* (c) Copyright Frontify Ltd., all rights reserved. */

import debounce from 'lodash-es/debounce';
import { useEffect, useState } from 'react';

export const useDebounce = (duration = 400) => {
    const [debounced] = useState(() => debounce((callback: () => void) => callback(), duration));

    useEffect(() => () => debounced.flush(), [debounced]);

    return { debounce: debounced };
};
