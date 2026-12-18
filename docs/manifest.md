# `manifest.json`

Reference for the block manifest and its `frontify-*` keywords. Rules are in [`../AGENTS.md`](../AGENTS.md).
The keyword semantics come
from the marketplace's server-side validator, which is not in this repo; `frontify-cli`'s `verifyManifest` calls it
through `POST /api/marketplace/app/manifest/validate`.

```json
{
    "appId": "clepuuziz00010iw1zvjzlvme",
    "settingsSchema": {
        "type": "object",
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "required": ["positioning", "security", "downloadable"],
        "additionalProperties": false,
        "properties": {
            "title": { "type": "string", "frontify-type": "fondueRte", "frontify-serializable": true,
                       "frontify-serialization-index": 1, "frontify-translatable": true,
                       "frontify-api-read": true, "frontify-api-write": true },
            "positioning": { "type": "string", "enum": ["Above", "Below"], "frontify-api-read": true, "frontify-api-write": true }
        }
    }
}
```

- `appId` is the 25-character Marketplace app id, assigned when the app is created on the Frontify instance. A
  package with a manifest and an `appId` is what the release CLI and the `verify-manifest` CI job treat as a
  releasable block; `packages/shared`, `packages/storybook` and `packages/release-cli` have none and never ship.
  Versions are not in the repo; the marketplace numbers each deploy.
- `settingsSchema` is plain JSON Schema plus `frontify-*` keywords. It lists every persisted key with
  `additionalProperties: false`, so `settings.ts`, `types.ts` and this schema must change together. Settings the
  block clears are written as `null`/`''`, so type them `['string', 'null']` or leave them optional.

  | Keyword                          | Type    | Meaning                                                                                   |
  | -------------------------------- | ------- | ----------------------------------------------------------------------------------------- |
  | `frontify-api-read`              | boolean | Exposed in the public GraphQL API (`GuidelinePageBlock.settings`).                        |
  | `frontify-api-write`             | boolean | Writable through the API (`createGuidelinePageBlock` accepts only api-writable settings; `required` must be present). |
  | `frontify-translatable`          | boolean | Part of the page translation flow (human translation).                                    |
  | `frontify-machine-translatable`  | boolean | Eligible for machine translation. Requires `frontify-translatable: true` on the same node. |
  | `frontify-serializable`          | boolean | Included in the block's text content (search indexing and the GraphQL `content` field). The root must be serializable (bubbled up from any child) or the content is `null`. |
  | `frontify-serialization-index`   | integer | Order of serializable fields in that text.                                                |
  | `frontify-serialization-role`    | string  | What a serializable value is in that text: `text` (default), or `heading` / `code` on a plain string only (no `frontify-type`). The GraphQL `contentMarkdown` field renders `heading` as a `###` line and `code` as a fenced code block. |
  | `frontify-serialization-labels`  | object  | On a plain string with an `enum` that is not serializable itself: makes the value the label of the object it is in. Maps values of the `enum` to the JSON pointer of the top-level plain string setting that holds the text (`{ "Do": "/doLabel" }`); that setting is translatable and not serializable. `contentMarkdown` writes the label as it is stored, so its punctuation is part of the text (`Do:`): inside the heading of the object (`### Do: Title`), or as its own paragraph in front of other text (`**Do:**`). "Not serializable" means the setting does not have `frontify-serializable: true`. The text is the stored setting, translated with the page, or else its `default`, so a block that never stored the setting needs no backfill. The label is not part of `content`. |
  | `frontify-type`                  | string  | `fondueRte` (RichTextEditor JSON, validated server-side) or `htmlRte`, so the platform knows how to read the string. |

  `api-read`, `api-write`, `translatable`, `machine-translatable` and `serializable` bubble up: `true` on a
  nested property marks every ancestor that does not set the keyword itself (an explicit `false` stops it).
- `default` on a property is the setting's default and the only place it is declared. The server does not apply
  it (a no-op for validation and storage); the web app gets it through the settings structure when a block is
  inserted, and API clients such as the MCP read it from the published schema to create blocks that look like
  editor-created ones. It must validate against its own property schema (`$ref` siblings are fine in 2020-12).
  `withSchemaDefaults` and `getSettingsDefaults` from `@frontify/guideline-blocks-shared` hand it to `settings.ts`
  and the component (AGENTS.md › Defaults). Give every setting the sidebar shows a default, including the ids that
  `getBorderSettings` and the other helpers generate (`hasBorder_blocks`, `borderWidth_blocks`, …).
- Validation happens **server-side**: `pnpm verify-manifest` (needs `FRONTIFY_ACCESS_TOKEN` /
  `FRONTIFY_INSTANCE_URL`; CI has them), and `frontify-cli deploy` runs it before building. Unknown `frontify-*`
  keys and wrong value types are rejected, and the legacy top-level `i18nFields` / `searchFields` are not allowed
  next to a `settingsSchema`.
