/* (c) Copyright Frontify Ltd., all rights reserved. */

import { BlockStyles } from '@frontify/guideline-blocks-settings';
import { useEffect, useRef, useState } from 'react';

import { DoDontType, type DoDontTitleProps } from '../types';

const DoDontTitle = ({ id, type, typeLabel, title, editing, headingColor, onChangeItem }: DoDontTitleProps) => {
    const [draftTitle, setDraftTitle] = useState<string | null>(null);
    const onChangeItemRef = useRef(onChangeItem);

    useEffect(() => {
        onChangeItemRef.current = onChangeItem;
    }, [onChangeItem]);

    const saveDraft = () => {
        if (draftTitle !== null && draftTitle !== title) {
            onChangeItem(id, { title: draftTitle });
        }
        setDraftTitle(null);
    };

    // Blur never fires when edit mode ends with the caret still in the title, so also save shortly after typing stops.
    useEffect(() => {
        if (draftTitle === null || draftTitle === title) {
            return;
        }
        const timeout = setTimeout(() => onChangeItemRef.current(id, { title: draftTitle }), 500);
        return () => clearTimeout(timeout);
    }, [draftTitle, title, id]);

    // The editor is in English, so the name of the field does not follow the label of the page.
    const editorTypeName = type === DoDontType.Do ? 'do' : "don't";

    const styles = {
        ...BlockStyles.heading3,
        marginBottom: 0,
        marginTop: 0,
        color: headingColor,
        WebkitTextFillColor: headingColor,
        '--placeholder-color': headingColor,
    };

    if (editing) {
        return (
            <textarea
                rows={1}
                value={draftTitle ?? title}
                onChange={(event) => setDraftTitle(event.target.value)}
                onBlur={saveDraft}
                style={styles}
                aria-label={`Title of ${editorTypeName} item `}
                placeholder="Add a title"
                className="tw-text-small tw-w-full [field-sizing:content] tw-overflow-hidden tw-placeholder-[var(--placeholder-color)] placeholder:tw-opacity-70 tw-bg-transparent tw-resize-none tw-text-secondary tw-break-words tw-outline-none tw-whitespace-pre-wrap"
            />
        );
    }

    if (!title) {
        return <span className="tw-sr-only">{typeLabel}: </span>;
    }

    return (
        <h3 data-test-id="do-dont-heading" style={styles} className="tw-w-full tw-break-words tw-whitespace-pre-wrap">
            <span className="tw-sr-only">{typeLabel}: </span>
            {title}
        </h3>
    );
};

export default DoDontTitle;
