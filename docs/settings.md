# Settings sidebar and `@frontify/guideline-blocks-settings`

Reference for `@frontify/guideline-blocks-settings` 4.0.1 and the `@frontify/sidebar-settings` 0.12 it
re-exports. `@frontify/fondue` is a peer dependency, so every block pins Fondue itself and only one copy is
installed. Rules and conventions are in [`../AGENTS.md`](../AGENTS.md). Source:
`../brand-sdk/packages/guideline-blocks-settings/src` and `../brand-sdk/packages/sidebar-settings/src`, or the
installed `packages/<block>/node_modules/@frontify/guideline-blocks-settings/dist/index.d.ts`.

## `defineBlock` and `defineSettings`

```ts
export default defineBlock({
    block: AudioBlock,            // FC<BlockProps>
    settings,                     // defineSettings({...}) | () => structure | () => Promise<structure>
    onBlockCreated?: ({ appBridge }) => void | Promise<void>,   // host awaits it before the block is added
    onBlockDeleted?: ({ appBridge }) => void | Promise<void>,   // host awaits it before deletion
});
```

Both are identity functions that exist for typing. `settings` is an object keyed by sidebar section:
`main` (rendered above the accordion, no header), `basics`, `layout`, `style`, `security`, plus any custom key
(label = Start Case of the key). `targets` is rendered by the host, not by blocks. Sections appear in object
order. A function or async function is allowed and is resolved once per sidebar open (Storybook cannot derive
controls from async settings).

`@frontify/sidebar-settings` 0.12 also defines an array form (`SettingsSection[]` with `MainSection` /
`LabeledSection`), and the host accepts both. `defineSettings` in guideline-blocks-settings still types the
record form; use the record form.

## Setting block types

Every setting extends `BaseBlock`: `id` (the persisted key), `label`, `info` (tooltip), `defaultValue`,
`showForTranslations` (editable on translated pages), `show(bundle)`, `onChange(bundle)`. `label`, `info` and
`choices` may be values, functions of the bundle, or async functions of the bundle. In this repo `defaultValue` is
not written by hand: `withSchemaDefaults(manifest, settingsStructure)` fills it from the manifest's `default`.

| `type`               | Value                                             | Extras                                                                                      |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `switch`             | `boolean`                                         | `switchLabel`, `on: SettingBlock[]`, `off: SettingBlock[]` (nested settings shown per state) |
| `segmentedControls`  | `string \| number`                                | `choices: [{ value, label?, icon? }]`, `helperText`. `slider` is a deprecated alias.        |
| `dropdown`           | `string \| number`                                | `choices`, `clearable`, `disabled` (value or `(bundle) => boolean`), `placeholder`          |
| `input`              | `string`                                          | `inputType`, `placeholder`, `clearable`, `icon`, `rules: Rule[]`                            |
| `textarea`           | `string`                                          | `placeholder`, `rules`                                                                      |
| `colorInput`         | `{ red, green, blue, alpha?, name? }`             | `clearable`                                                                                 |
| `assetInput`         | asset id(s); stored as block assets under `id`    | `multiSelection`, `projectTypes`, `objectTypes`, `extensions`, `mode`, `allowDelete`, `size`, `hideSize`, `hideExtension` |
| `templateInput`      | `number`                                          |                                                                                             |
| `link`               | `{ link: { link } \| null, openInNewTab }`        | `clearable`, `openInNewTab`, `hideInternalLinkButton`. `linkChooser` is deprecated.         |
| `checklist`          | `string[] \| null`                                | `choices: Checkbox[]`, `columns`, `showClearAndSelectAllButtons`                            |
| `multiInput`         | —                                                 | `blocks` of `input`/`colorInput`/`dropdown`, `layout: 'columns' \| 'spider'`, `lastItemFullWidth` |
| `sectionHeading`     | `boolean` (when `hasSwitch`)                      | `blocks`, `hasSwitch`                                                                       |
| `notification`       | —                                                 | `title`, `text`, `footer: createFooter({ label: 'Change global settings [here].', replace: { here: { event: 'general-settings.open' } } })`, `styles` |
| `fontInput`          | `FontValue`                                       | theme-level typography; rarely used in blocks                                               |
| dynamic              | array of the above                                | add `dynamic: { addButtonLabel }` to an `input`/`colorInput`/`dropdown` for a repeatable list |

An `assetInput` setting stores its chosen asset under the block-assets key equal to the setting id, so the
sidebar's asset input and the block's own chooser write the same slot. That is why setting ids that double as
asset keys are exported constants (`AUDIO_ID = 'audio'`) imported by the component, the spec and the story.

## The bundle, `onChange`, rules

`show`, `onChange`, `disabled` and dynamic `choices` receive a `Bundle`:

```ts
type Bundle = {
    getBlock: (id: string) => { value?: unknown } | null;   // read another setting's current value
    setBlockValue: (id: string, value: unknown) => void;    // write another setting (runs in the sidebar only)
    getAppBridge: () => AppBridgeBlock;                     // e.g. appBridge.context('projectId').get()
};
```

Common helpers from `@frontify/sidebar-settings` (re-exported):

- `appendUnit(bundle, id, unit = 'px')` in `onChange` of a numeric input: turns `20` into `20px`.
- `presetCustomValue(bundle, choiceId, customId, map)` in `onChange` of a "Custom" switch: pre-fills the custom
  input with the value of the currently selected preset.
- Validation rules for `input`/`textarea`: `numericalOrPixelRule`, `pixelRule`, `numericalOrPercentRule`,
  `minimumNumericalOrPixelRule(n)`, `maximumNumericalOrPixelOrAutoRule(n)`, `betweenPixelRule(a, b)`, `urlRule`,
  … (`Rule<string> = { errorMessage, validate }`).

The Storybook preview runs `onChange` hooks the same way the sidebar does, so a control change produces the
same derived writes.

## Ready-made setting groups

`getBorderSettings({ id?, defaultValue?, defaultColor?, switchLabel? })` (here the `default*` options stay unset:
`withSchemaDefaults` overrides them from the manifest), `getBorderRadiusSettings({ id?, radiusStyleMap? })`,
`getBorderRadiusExtendedSettings`, `getPaddingSettings` / `getPaddingExtendedSettings`, `getMarginSettings` /
`getMarginExtendedSettings`, `getGutterSettings({ id, dependentSettingId, spacingChoiceId, spacingCustomId, defaultValueChoices })`,
`getBackgroundSettings`. They generate switches with nested `on`/`off` blocks and well-known ids; an `id` option
becomes a suffix (`hasBorder_blocks`, `radiusChoice_cornerRadius`, `radiusValue_cornerRadius`). The matching
enums and maps (`BorderStyle`/`borderStyleMap`, `Radius`/`radiusStyleMap`, `Padding`/`paddingStyleMap`,
`Margin`/`marginStyleMap`, `GutterSpacing`/`gutterSpacingStyleMap`) and the style utilities
(`getBorderStyles`, `getRadiusStyles`, `getBackgroundColorStyles`) turn those settings into inline CSS.

## Security / privacy

Blocks that show downloadable or viewable assets offer the standard "Security" section:

```ts
security: [...getSecurityGlobalControlSetting(), getSecurityAssetViewerSetting(), getSecurityDownloadableSetting()]
```

That writes `security: 'Global' | 'Custom'`, `assetViewerEnabled`, `downloadable`. In the component:

```ts
const { assetViewerEnabled, assetDownloadEnabled } = useBlockPrivacySettings(appBridge, {
    assetViewerId: 'assetViewerEnabled',   // omit the ones the block has no switch for
    downloadableId: 'downloadable',
});
```

It returns the guideline's global privacy settings unless the block is set to `Custom`, in which case the
block's own switches win (a never-touched switch resolves to its `defaultValue`). The older `isDownloadable()`
helper does the same by hand; prefer the hook. `manifest.json` lists `security` as required.

## Components

- **`RichTextEditor`** from `@frontify/guideline-blocks-settings/rich-text-editor`
  (`{ isEditing, value, placeholder, plugins, columns, gap, showSerializedText, showToolbar, onTextChange,
  'aria-label', 'aria-labelledby' }`). Give every editor an accessible name with one of the two ARIA props.
  `value` is the stored legacy Slate JSON string, not HTML, and `onTextChange` receives the same format, so
  stored settings do not change. In view mode it renders static text (`data-test-id="rte-content-html"`); in
  edit mode the editor mounts only once its container has scrolled into view. Every stored value opens in the
  editor: the converter keeps or normalizes legacy shapes the editor cannot hold, so no field stays read-only.
  A stored value over the legacy reader's limits (nesting that is too deep, for example) shows its text without
  formatting, in both modes, and the first edit saves it that way with only a console warning. An edit that the
  legacy format cannot hold shows an error and is not saved; if the editor closes first, the drop is only logged.
  An empty value draws one blank line in view mode, so a block that shows nothing for an empty field checks for
  that itself. The editor root is a size container (`tw-@container`): inside a button or another parent that takes
  its width from its content it collapses to 0px, unless the direct parent sets `[&>div]:!tw-@container-normal`.
  - **Saves 500 ms after typing stops, on blur and on unmount.** `onTextChange` fires only for a changed value,
    and once more from the unmount cleanup when the editor is still dirty, for example when leaving edit mode or
    removing an item. Two editors can therefore save in the same tick: a handler that patches an array or object
    setting must patch the latest state (a ref), not the value captured at render.
  - A new `value` from the block (a title derived from a chosen asset) replaces the editor content; no `key`
    change is needed. It is ignored while the editor holds an unsaved edit, and, once the author has typed, when it
    is a value the editor sent itself (a late save answer).
  - Plugin presets: `getDefaultPluginsWithLinkChooser(appBridge, textStylePlugins?)` (text styles, marks, links,
    buttons, lists) and `getTitlePlugins(textStylePlugins?)` (short titles, no links), with
    `TextStylePluginsWithoutImage` or `AllTextStylePlugins` as the text-style set. They return plain readonly
    arrays: build title plugins once as a module constant and link plugins with `useMemo` on `appBridge`.
    `columns`/`gap` add the column-break plugin themselves. `showToolbar={false}` hides the toolbar and the `/`
    menu but keeps the plugins' keys.
  - The editor limits every plugin set to what legacy storage holds, so do not wrap a set in
    `withLegacyRichTextLimits`. In a set that you build yourself, add `linkPlugin({ kinds: ['text', 'button'] })`
    for the Style select in the link form. `legacyAutoformatPlugin()`
    adds the legacy editor's typed replacements (dashes, arrows, fractions); the link-chooser preset includes it
    and the title preset does not.
  - The root export `RichTextEditor` from `@frontify/guideline-blocks-settings` is the legacy Fondue `rte` editor.
    Use it only in blocks that have not moved yet; its plugins are typed against `@frontify/fondue/rte`.
  - Helpers from the root export: `convertToRteValue(textStyle, text, align?)`, `hasRichTextValue(value)`,
    `TextStyles` enum, `AllTextStyles`, `BlockStyles` (inline styles bound to the guideline theme's
    `--f-theme-settings-*` variables, including `buttonPrimary`/`buttonSecondary`/`buttonTertiary` with `hover`).
- **`BlockItemWrapper`** draws the hover outline and the floating toolbar in edit mode. `toolbarItems` is an
  array of `{ type: 'dragHandle' | 'button' | 'flyout' | 'menu', … }` (undefined entries are skipped);
  `shouldHideWrapper` renders children only (use in view mode); `showAttachments` needs an attachments
  provider; `useMultiFlyoutState(flyoutId)` controls flyouts. Test ids `block-item-wrapper`, `block-item-wrapper-toolbar`.
- **`BlockInjectButton`** is the empty-state "Upload or browse" tile with drag-and-drop (`onDrop`,
  `onUploadClick`, `onAssetChooseClick`, `validFileType`, `withMenu`, `fillParentContainer`). Test id `block-inject-button`.
- **`Attachments`** + **`useAttachmentsContext()`**: a flyout listing extra downloadable assets stored under a
  second asset key (`ATTACHMENTS_ASSET_ID = 'attachments'`). Provide it with `AttachmentsProvider` (creates its
  own `useBlockAssets`), `AttachmentOperationsProvider` (reuses the block's existing `useBlockAssets` bundle; the
  pattern in audio/image blocks), or `withAttachmentsProvider(Component, key)`.
- **`ColorChooser`** `{ appBridge, color, onColorSelect }` renders the host's chooser in place; wrap it in your
  own flyout and handle save/cancel yourself (gradient-block).
- **`LinkInput`** for URL fields with the internal link chooser.

## Utilities

`joinClassNames([...])`, color conversions (`toRgbaString`, `toHexString`, `toHex8String`, `toColorObject`,
`setAlpha`), `addHttps`. `isDark`, `getReadableColor` and `toShortRgba` no longer exist; use `@ctrl/tinycolor`
on a `toRgbaString(color)` string instead.
