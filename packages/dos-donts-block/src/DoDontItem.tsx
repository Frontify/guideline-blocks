/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useSortable } from '@dnd-kit/sortable';
import { hasRichTextValue, joinClassNames, toRgbaString } from '@frontify/guideline-blocks-settings';
import { RichTextEditor, getDefaultPluginsWithLinkChooser } from '@frontify/guideline-blocks-settings/rich-text-editor';
import { type CSSProperties, memo, useCallback, useEffect, useMemo, useState } from 'react';

import { DoDontItemWrapper } from './components/DoDontItemWrapper';
import DoDontTitle from './components/DoDontTitle';
import IconComponent from './components/IconComponent';
import ImageComponent from './components/ImageComponent';
import { useDoDontAssets } from './hooks/useDoDontAssets';
import { BlockMode, type DoDontItemProps, DoDontStyle, DoDontType, type SortableDoDontItemProps } from './types';

const DESCRIPTION_LABELS: Record<DoDontType, string> = {
    [DoDontType.Do]: 'Description of do item',
    [DoDontType.Dont]: "Description of don't item",
};

export const DoDontItem = memo((props: DoDontItemProps) => {
    const {
        id,
        type,
        style,
        doColor,
        dontColor,
        onChangeItem,
        title = '',
        body = '',
        editing = false,
        onRemoveSelf,
        hasCustomDoIcon,
        hasCustomDontIcon,
        dontIconAsset,
        doIconAsset,
        dontIconChoice,
        doIconChoice,
        isDragging = false,
        replaceWithPlaceholder = false,
        draggableProps = {},
        appBridge,
        linkedImage,
        mode,
        setActivatorNodeRef,
        alt,
        updateAssetIdsFromKey,
        hasRadius,
        radiusValue,
        radiusChoice,
        hasBackground,
        backgroundColor,
    } = props;

    const {
        onOpenAssetChooser,
        onUploadClick,
        isUploadLoading,
        localAltText,
        setLocalAltText,
        border,
        hasStrikethrough,
    } = useDoDontAssets({
        id,
        appBridge,
        alt,
        onChangeItem,
        updateAssetIdsFromKey,
        type,
        hasStrikethrough: props.hasStrikethrough,
        hasBorder: props.hasBorder,
        borderWidth: props.borderWidth,
        borderStyle: props.borderStyle,
        borderColor: props.borderColor,
    });

    const doColorString = toRgbaString(doColor);
    const dontColorString = toRgbaString(dontColor);

    const onBodyTextChange = useCallback(
        (value: string) => value !== body && onChangeItem(id, { body: value }),
        [onChangeItem, body, id]
    );

    const headingColor = type === DoDontType.Do ? doColorString : dontColorString;

    const dividerStyles: Record<DoDontType, CSSProperties> = {
        [DoDontType.Do]: { backgroundColor: doColorString },
        [DoDontType.Dont]: { backgroundColor: dontColorString },
    };

    const plugins = useMemo(() => getDefaultPluginsWithLinkChooser(appBridge), [appBridge]);

    const memoizedRichTextEditor = useMemo(
        () => (
            <RichTextEditor
                isEditing={editing}
                value={body}
                onTextChange={onBodyTextChange}
                plugins={plugins}
                placeholder="Add a description"
                aria-label={DESCRIPTION_LABELS[type]}
            />
        ),
        [body, editing, onBodyTextChange, plugins, type]
    );

    return (
        <div className={joinClassNames(['tw-relative', isDragging && 'tw-bg-surface'])}>
            <DoDontItemWrapper
                id={id}
                type={type}
                editing={editing}
                isDragging={isDragging}
                replaceWithPlaceholder={replaceWithPlaceholder}
                draggableProps={draggableProps}
                setActivatorNodeRef={setActivatorNodeRef}
                linkedImage={linkedImage}
                alt={alt}
                localAltText={localAltText}
                setLocalAltText={setLocalAltText}
                onChangeItem={onChangeItem}
                onRemoveSelf={onRemoveSelf}
                onUploadClick={onUploadClick}
                onOpenAssetChooser={onOpenAssetChooser}
            >
                {mode === BlockMode.TEXT_AND_IMAGE && (
                    <ImageComponent
                        {...props}
                        image={linkedImage}
                        onAssetChooseClick={onOpenAssetChooser}
                        onUploadClick={onUploadClick}
                        isUploadLoading={isUploadLoading}
                        isEditing={editing}
                        isDragging={isDragging}
                        hasStrikethrough={type === DoDontType.Dont && hasStrikethrough}
                        backgroundColor={backgroundColor}
                        hasBackground={hasBackground}
                        hasRadius={hasRadius}
                        radiusChoice={radiusChoice}
                        border={border}
                        radiusValue={radiusValue}
                        dontColor={dontColor}
                    />
                )}

                <div
                    data-test-id="dos-donts-heading"
                    className="tw-group tw-flex tw-items-start tw-font-semibold"
                    style={{ color: headingColor }}
                >
                    {style === DoDontStyle.Icons && (title || hasRichTextValue(body) || editing) && (
                        <div
                            data-test-id="dos-donts-icon"
                            aria-hidden="true"
                            style={{
                                lineHeight: 'var(--f-theme-settings-heading3-line-height)',
                                fontSize: 'var(--f-theme-settings-heading3-font-size)',
                            }}
                            className={joinClassNames([
                                'tw-mr-2 tw-w-auto tw-flex tw-items-center tw-h-[1lh] tw-flex-shrink-0',
                                !editing && !title ? 'tw-opacity-70' : '',
                                editing ? 'group-has-[textarea:placeholder-shown]:tw-opacity-70' : '',
                            ])}
                        >
                            <IconComponent
                                type={type}
                                hasCustomDoIcon={hasCustomDoIcon}
                                doIconChoice={doIconChoice}
                                doIconAsset={doIconAsset}
                                hasCustomDontIcon={hasCustomDontIcon}
                                dontIconChoice={dontIconChoice}
                                dontIconAsset={dontIconAsset}
                            />
                        </div>
                    )}

                    <span
                        style={{
                            lineHeight: 'var(--f-theme-settings-heading3-line-height)',
                            fontSize: 'var(--f-theme-settings-heading3-font-size)',
                        }}
                    >
                        <DoDontTitle
                            id={id}
                            type={type}
                            title={title}
                            editing={editing}
                            headingColor={headingColor}
                            onChangeItem={onChangeItem}
                        />
                    </span>
                </div>
                {style === DoDontStyle.Underline && (
                    <hr
                        style={dividerStyles[type]}
                        className="tw-w-full tw-my-3 tw-h-[3px] tw-border-none tw-rounded-medium"
                    />
                )}
                <div
                    data-test-id="dos-donts-content"
                    className={joinClassNames(['tw-flow-root', style === DoDontStyle.Icons ? 'tw-mt-3' : 'tw-mt-2'])}
                >
                    {memoizedRichTextEditor}
                </div>
            </DoDontItemWrapper>
            <div
                className={joinClassNames([
                    !replaceWithPlaceholder && 'tw-hidden',
                    'tw-absolute tw-h-full tw-left-0 tw-top-0 tw-w-full tw-border-2 tw-border-highlight tw-border-dashed tw-rounded-sm tw-bg-container-highlight-hover',
                ])}
            />
        </div>
    );
});

DoDontItem.displayName = 'DoDontItem';

export const SortableDoDontItem = memo((props: SortableDoDontItemProps) => {
    const { id, editing } = props;
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });
    const [draggableProps, setDraggableProps] = useState<Record<string, unknown>>(
        editing ? { ...attributes, ...listeners } : {}
    );
    const transformStyle = {
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : '',
        transition,
        zIndex: isDragging ? 2 : 1,
    };

    useEffect(() => {
        if (!isDragging) {
            queueMicrotask(() => setDraggableProps(editing ? { ...attributes, ...listeners } : {}));
        }
    }, [isDragging, attributes, listeners, editing]);

    return (
        <div style={transformStyle} ref={setNodeRef}>
            <DoDontItem
                key={id}
                {...props}
                isDragging={isDragging}
                replaceWithPlaceholder={isDragging}
                draggableProps={draggableProps}
                setActivatorNodeRef={setActivatorNodeRef}
            />
        </div>
    );
});

SortableDoDontItem.displayName = 'SortableDoDontItem';
