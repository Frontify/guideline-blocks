/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    SandpackLayout,
    SandpackPreview,
    type SandpackPreviewRef,
    SandpackProvider,
} from '@codesandbox/sandpack-react';
import { useBlockSettings, useEditorState } from '@frontify/app-bridge';
import {
    type BlockProps,
    getBackgroundColorStyles,
    getBorderStyles,
    joinClassNames,
    withAttachmentsProvider,
} from '@frontify/guideline-blocks-settings';
import { StyleProvider } from '@frontify/guideline-blocks-shared';
import { type ReactElement, useCallback, useMemo, useRef, useState } from 'react';

import blockScope from '../block-scope.json';

import { Captions, CodeEditor, ExternalDependencies, NPMDependencies, ResponsivePreview } from './components';
import { AttachmentsButton } from './components/AttachmentsButton';
import {
    DEFAULT_BLOCK_SETTINGS,
    EDITOR_CLASSES,
    centeringCss,
    getBackgroundCss,
    getCssToInject,
    getDefaultFilesOfTemplate,
    getHeightStyle,
    getPaddingStyle,
    getParsedDependencies,
    getRadiusValue,
    getScriptToInject,
    initialActiveFile,
} from './helpers';
import { useDebounce } from './hooks';
import { ATTACHMENTS_ASSET_ID, DEFAULTS } from './settings';
import {
    Alignment,
    Height,
    SandpackTemplate,
    type Settings,
    type TemplateFiles,
    TextAlignment,
    sandpackThemeValues,
} from './types';

export const UIPatternBlock = withAttachmentsProvider(({ appBridge }: BlockProps): ReactElement => {
    const [blockSettings, setBlockSettings] = useBlockSettings<Settings>(appBridge);
    const {
        sandpackTemplate,
        sandpackTheme,
        preprocessor,
        files,
        alignment,
        labelPosition,
        dependencies: blockDependencies,
        paddingChoice,
        paddingCustom,
        hasCustomPadding,
        heightChoice,
        customHeightValue,
        isCustomHeight,
        showResetButton,
        showSandboxLink,
        showResponsivePreview,
        showCode,
        isCodeEditable,
        showNpmDependencies,
        showExternalDependencies,
        shouldCollapseCodeByDefault,
        shouldCollapseDependenciesByDefault,
        backgroundColor,
        hasBackground,
        borderColor,
        borderStyle,
        borderWidth,
        hasBorder,
        hasRadius,
        radiusChoice,
        radiusValue,
        description,
        title,
    } = { ...DEFAULT_BLOCK_SETTINGS, ...blockSettings };

    const { debounce } = useDebounce();
    const isEditing = useEditorState(appBridge);
    const [isResponsivePreviewOpen, setIsResponsivePreviewOpen] = useState(false);
    const [dependencies, setDependencies] = useState(blockDependencies);
    const [resetFiles, setResetFiles] = useState(false);
    const [hasCodeChanges, setHasCodeChanges] = useState(false);
    const previewRef = useRef<SandpackPreviewRef>(null);
    const pendingFilesRef = useRef<TemplateFiles>({});
    // Settings only update once the host answers, so remember what was sent until then
    const savedFilesRef = useRef<TemplateFiles>({});

    const cssToInject = useMemo(() => {
        const alignmentCss = alignment === Alignment.Center ? centeringCss : '';
        const backgroundCss = hasBackground ? getBackgroundCss(backgroundColor || DEFAULTS.backgroundColor) : '';
        const hasAutoHeight = !isCustomHeight && heightChoice === Height.Auto;
        return getScriptToInject(getCssToInject(hasAutoHeight, alignmentCss, backgroundCss));
    }, [hasBackground, backgroundColor, alignment, isCustomHeight, heightChoice]);

    const npmDependencies = dependencies?.[sandpackTemplate]?.npm ?? '';
    const externalDependencies = dependencies?.[sandpackTemplate]?.external ?? '';

    // Remount sandpack provider if any of these change
    const sandpackRestartInitiators = [
        cssToInject,
        npmDependencies,
        externalDependencies,
        sandpackTheme,
        sandpackTemplate,
        preprocessor,
    ];

    const onResetFiles = () => {
        setResetFiles(!resetFiles);
        setHasCodeChanges(false);
    };

    const templateFiles = useMemo(
        () => ({ ...getDefaultFilesOfTemplate(sandpackTemplate, preprocessor), ...files?.[sandpackTemplate] }),
        // A discard hands Sandpack the saved files without a restart, so resetFiles stays out of the key
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
        [...sandpackRestartInitiators, resetFiles]
    );

    const onResetRun = () => {
        previewRef.current?.getClient()?.dispatch({ type: 'refresh' });
    };

    const onTitleChange = useCallback((title: string) => setBlockSettings({ title }), [setBlockSettings]);
    const onDescriptionChange = useCallback(
        (description: string) => setBlockSettings({ description }),
        [setBlockSettings]
    );

    const savePendingFiles = () => {
        const pendingFiles = pendingFilesRef.current;
        pendingFilesRef.current = {};
        for (const [template, templateFiles] of Object.entries(pendingFiles)) {
            savedFilesRef.current[template as SandpackTemplate] = {
                ...savedFilesRef.current[template as SandpackTemplate],
                ...templateFiles,
            };
        }
        // The server replaces the stored files with the payload, so send every template's files
        const completeFiles: TemplateFiles = { ...files };
        for (const [template, templateFiles] of Object.entries(savedFilesRef.current)) {
            completeFiles[template as SandpackTemplate] = {
                ...files?.[template as SandpackTemplate],
                ...templateFiles,
            };
        }
        // oxlint-disable-next-line typescript/no-floating-promises
        setBlockSettings({ files: completeFiles });
    };

    const onCodeChange = (filename: string, code: string) => {
        if (!isEditing) {
            const existingFiles = {
                ...getDefaultFilesOfTemplate(sandpackTemplate, preprocessor),
                ...files?.[sandpackTemplate],
            };
            if (existingFiles[filename] !== code) {
                setHasCodeChanges(true);
            }
            return;
        }
        setHasCodeChanges(false);

        const pendingTemplateFiles = pendingFilesRef.current[sandpackTemplate] ?? {};
        const savedCode =
            savedFilesRef.current[sandpackTemplate]?.[filename] ??
            files?.[sandpackTemplate]?.[filename] ??
            getDefaultFilesOfTemplate(sandpackTemplate, preprocessor)[filename];
        if (!(filename in pendingTemplateFiles) && code === savedCode) {
            return;
        }

        pendingFilesRef.current = {
            ...pendingFilesRef.current,
            [sandpackTemplate]: { ...pendingTemplateFiles, [filename]: code },
        };
        debounce(savePendingFiles);
    };

    const onDependenciesChanged = (newDependencies: string, source: 'npm' | 'external') => {
        if (isEditing) {
            // oxlint-disable-next-line typescript/no-floating-promises
            setBlockSettings({
                dependencies: {
                    ...blockSettings.dependencies,
                    [sandpackTemplate]: {
                        ...blockSettings.dependencies?.[sandpackTemplate],
                        [source]: newDependencies,
                    },
                },
            });
        }
        setDependencies({
            ...dependencies,
            [sandpackTemplate]: {
                ...dependencies?.[sandpackTemplate],
                [source]: newDependencies,
            },
        });
    };

    // oxlint-disable-next-line typescript/no-unsafe-assignment
    const parsedExternalDependencies = useMemo(
        // oxlint-disable-next-line typescript/no-unsafe-return
        () => getParsedDependencies(externalDependencies, []),
        [externalDependencies]
    );
    const parsedNpmDependencies = useMemo(
        // oxlint-disable-next-line typescript/no-unsafe-assignment
        () => ({ dependencies: getParsedDependencies(npmDependencies, {}) }),
        [npmDependencies]
    );

    const borderRadius = hasBorder ? getRadiusValue(hasRadius, radiusValue, radiusChoice) : 0;

    return (
        <StyleProvider scope={blockScope.scope}>
            <div key={sandpackTemplate} data-test-id="ui-pattern-block">
                <div
                    className={joinClassNames([
                        'tw-flex tw-gap-3',
                        labelPosition === TextAlignment.Top ? 'tw-flex-col' : 'tw-flex-col-reverse',
                    ])}
                >
                    <div className="tw-flex tw-justify-between tw-gap-3 tw-items-start">
                        <Captions
                            appBridge={appBridge}
                            title={title}
                            description={description}
                            onTitleChange={onTitleChange}
                            onDescriptionChange={onDescriptionChange}
                            isEditing={isEditing}
                        />
                        <AttachmentsButton appBridge={appBridge} />
                    </div>

                    <div
                        data-test-id="ui-pattern-block-wrapper"
                        style={{
                            ...(hasBorder &&
                                getBorderStyles(borderStyle, borderWidth, borderColor || DEFAULTS.borderColor)),
                            borderRadius,
                        }}
                        className={joinClassNames([
                            'tw-rounded-medium tw-bg-surface tw-overflow-hidden tw-group',
                            // Used to hide border-bottom of last elements in component from also applying a border (eg. Accordion.tsx).
                            hasBorder && 'bordered',
                        ])}
                    >
                        <SandpackProvider
                            files={templateFiles}
                            template={sandpackTemplate}
                            customSetup={parsedNpmDependencies}
                            theme={sandpackThemeValues[sandpackTheme]}
                            key={sandpackRestartInitiators.map((i) => i.toString()).join('')}
                            options={{
                                classes: EDITOR_CLASSES,
                                activeFile: initialActiveFile[sandpackTemplate],
                                // oxlint-disable-next-line typescript/no-unsafe-assignment
                                externalResources: [cssToInject, ...parsedExternalDependencies],
                            }}
                        >
                            <SandpackLayout className="tw-flex tw-flex-col">
                                {isResponsivePreviewOpen && (
                                    <ResponsivePreview onClose={() => setIsResponsivePreviewOpen(false)} />
                                )}
                                <SandpackPreview
                                    ref={previewRef}
                                    style={{
                                        height: getHeightStyle(isCustomHeight, customHeightValue, heightChoice),
                                        padding: getPaddingStyle(hasCustomPadding, paddingCustom, paddingChoice),
                                        ...(hasBackground && {
                                            ...getBackgroundColorStyles(backgroundColor || DEFAULTS.backgroundColor),
                                            backgroundImage: 'none',
                                        }),
                                    }}
                                    showRefreshButton={false}
                                    showOpenInCodeSandbox={false}
                                    className="tw-rounded-none tw-shadow-none tw-ml-0 tw-bg-surface [&>div>iframe]:!tw-max-h-none"
                                />
                                {(isEditing || showCode) && (
                                    <CodeEditor
                                        key={`editor_${isEditing.toString()}`}
                                        isCodeEditable={isEditing || isCodeEditable}
                                        showResetButton={showResetButton}
                                        showSandboxLink={showSandboxLink}
                                        showResponsivePreview={showResponsivePreview}
                                        onResponsivePreviewOpen={() => setIsResponsivePreviewOpen(true)}
                                        onCodeChange={onCodeChange}
                                        onResetFilesToDefault={onResetFiles}
                                        onResetRun={onResetRun}
                                        hasCodeChanges={!isEditing && hasCodeChanges}
                                        template={sandpackTemplate}
                                        shouldCollapseCodeByDefault={!isEditing && shouldCollapseCodeByDefault}
                                        preprocessor={preprocessor}
                                    />
                                )}
                            </SandpackLayout>
                        </SandpackProvider>

                        {(isEditing || showNpmDependencies) && sandpackTemplate !== SandpackTemplate.Static && (
                            <NPMDependencies
                                key={`npm_${isEditing.toString()}`}
                                npmDependencies={npmDependencies}
                                shouldCollapseByDefault={!isEditing && shouldCollapseDependenciesByDefault}
                                onNpmDependenciesChanged={(newDependencies) =>
                                    onDependenciesChanged(newDependencies, 'npm')
                                }
                                borderRadius={showExternalDependencies ? undefined : borderRadius}
                                readOnly={!isEditing}
                            />
                        )}
                        {(isEditing || showExternalDependencies) && sandpackTemplate !== SandpackTemplate.Static && (
                            <ExternalDependencies
                                key={`external_${isEditing.toString()}`}
                                externalDependencies={externalDependencies}
                                shouldCollapseByDefault={!isEditing && shouldCollapseDependenciesByDefault}
                                onExternalDependenciesChanged={(newDependencies) =>
                                    onDependenciesChanged(newDependencies, 'external')
                                }
                                borderRadius={borderRadius}
                                readOnly={!isEditing}
                            />
                        )}
                    </div>
                </div>
            </div>
        </StyleProvider>
    );
}, ATTACHMENTS_ASSET_ID);
