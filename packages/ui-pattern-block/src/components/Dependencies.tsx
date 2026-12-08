/* (c) Copyright Frontify Ltd., all rights reserved. */

import { JsonInput, MantineProvider } from '@mantine/core';
import { type ReactElement, useState } from 'react';

import { Accordion } from './Accordion';
import { JsonErrorMessage } from './JsonErrorMessage';

const formatJson = (raw: string) => {
    try {
        return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
        return raw;
    }
};

interface Props {
    label: string;
    onBlur: (newValue: string) => void;
    placeholder: string;
    value: string;
    shouldCollapseByDefault: boolean;
    borderRadius?: number;
    readOnly?: boolean;
}

export const Dependencies = ({
    label,
    onBlur,
    placeholder,
    value,
    shouldCollapseByDefault,
    borderRadius,
    readOnly,
}: Props): ReactElement => {
    const [isOpen, setIsOpen] = useState(!shouldCollapseByDefault);
    const [innerValue, setInnerValue] = useState(value);

    return (
        <Accordion borderRadius={borderRadius} label={label} isOpen={isOpen} setIsOpen={setIsOpen}>
            <MantineProvider>
                <JsonInput
                    formatOnBlur
                    autosize
                    readOnly={!!readOnly}
                    value={innerValue}
                    onBlur={() => {
                        const formattedValue = formatJson(innerValue);
                        if (formattedValue !== formatJson(value)) {
                            onBlur(formattedValue);
                        }
                    }}
                    onChange={setInnerValue}
                    placeholder={placeholder}
                    validationError={<JsonErrorMessage />}
                    className="tw-bg-surface-dim tw-body-small !tw-font-monospace"
                    classNames={{
                        input: 'tw-resize-none tw-w-full tw-outline-none tw-bg-surface-dim tw-p-6',
                    }}
                />
            </MantineProvider>
        </Accordion>
    );
};
