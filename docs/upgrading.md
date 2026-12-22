# Upgrading brand-sdk packages

How to bump `@frontify/app-bridge`, `@frontify/guideline-blocks-settings` and `@frontify/fondue`. The versions
in use are the ones pinned in the `package.json` files and named in the version baseline paragraph of
[`../AGENTS.md`](../AGENTS.md).

## Procedure

(See commits like "chore(deps): bump app-bridge to 4.0.0-alpha.81 and guideline-blocks-settings to 4.0.0-alpha.15".)

1. Read the CHANGELOGs in `../brand-sdk/packages/app-bridge` and `…/guideline-blocks-settings` for every
   version in between; majors and prereleases contain breaking changes. Check which Fondue range the new
   guideline-blocks-settings declares as a peer dependency and bump `@frontify/fondue` to match.
2. Update the version in **every** block `package.json`, `packages/shared`, `packages/storybook`,
   `examples/asset-upload`, the root (`@frontify/fondue`), and the `minimumReleaseAgeExclude` list in
   `pnpm-workspace.yaml` (pnpm otherwise refuses fresh releases). guideline-blocks-settings is pinned exactly,
   app-bridge with a caret, fondue exactly.
3. `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build-storybook` (exercises the Tailwind and
   Fondue CSS chain), grep for removed APIs, then add a release entry for all blocks
   (`pnpm exec blocks-release add --all --notes "…"`) when behaviour changes.
4. Update the version baseline paragraph in `AGENTS.md`, and any doc that names a version or a behaviour that changed.

## Notes from the rich text editor 1.0 tarball pin (2026-12-11)

- Until the guideline-blocks-settings release with the 1.0 editor is published, every `package.json` that depends on
  `@frontify/guideline-blocks-settings` pins it to a packed build:
  `"file:../../.tarballs/frontify-guideline-blocks-settings-<hash>.tgz"`. Fondue is the published `14.0.0-rc.11`,
  pinned exactly; no override is needed.
- To repin, put the new `.tgz` in `.tarballs/`, delete the old one, replace every pin
  (`git grep -l frontify-guideline-blocks-settings- -- '*package.json'`), run `pnpm install` and commit the lockfile
  with the pins. The lockfile must list the package only as a `file:.tarballs/…` entry.
- Before merge, replace the pins with the published version, delete `.tarballs/`, and follow the procedure above.
- The 1.0 editor's styles come in through `@frontify/guideline-blocks-settings/rich-text-editor/styles` in the shared
  `styles.css`.

## Notes from the Fondue 14.0.0-rc.11 and guideline-blocks-settings 4.0.1 bump (2026-12-22)

- Fondue 14.0.0-rc.11 keeps Shift+Tab inside a `Flyout` when a segmented control or radio list comes first. It no
  longer ships `tokens/legacy/deprecatedBaseTokens.css`, so the shared `styles.css` no longer imports it.
- The only source change in `@frontify/fondue-rte` 0.2.0-rc.2 is that it writes icon sizes as numbers. No block
  imports the new `@frontify/fondue/rich-text-editor` entry yet.
- Replace `merge` from `@frontify/fondue/rte` with `joinClassNames` from `@frontify/guideline-blocks-settings` for
  joining class names. Both filter falsy values and join them with a space.

## Notes from the app-bridge 4.0.1, guideline-blocks-settings 4.0.1 and frontify-cli 6.5.2 bump (2026-12-22)

- app-bridge 4.0.1 is internal: `useAssetChooser`, `useTemplateChooser` and `useAssetViewer` log a failed
  `dispatch` with `console.error` instead of leaving an unhandled rejection, `useAssetViewer().open` is stable
  across renders, and `useBlockAssets` returns the `assets` context object itself. Nothing a customer sees changed,
  so no release entry was added.
- guideline-blocks-settings 4.0.1 ships the same JavaScript and types as 4.0.0. Its peer range moves to the stable
  `@frontify/app-bridge` `^4.0.0`, and its bundled styles are built with Fondue 14.0.0-rc.6.
- frontify-cli 6.5.2 requires `vite` `^8.3.7` and ships `terser`. The root and `packages/storybook` `vite` range
  moved to `^8.4.5` (the version the CLI resolves to) with it, otherwise Vitest and Storybook keep an older Vite
  next to the CLI's.
- A newer Vite can pull a newer `postcss` than the lockfile holds, and two copies make `tsc` reject the
  `AcceptedPlugin[]` in `packages/storybook/.storybook/main.ts`. `pnpm why postcss` must report one version;
  `pnpm update postcss -r` dedupes it (revert the range changes it writes to the `package.json` files).
- npm serves a release a few minutes after the brand-sdk release job finishes; `pnpm install` fails with a 404
  until then.

## Notes from the stable 4.0.0 bump (2026-12-01)

- app-bridge 4.0.0 and guideline-blocks-settings 4.0.0 ship the same JavaScript and types as 4.0.0-alpha.83 and
  4.0.0-alpha.18. Only `@frontify/guideline-blocks-settings/styles` differs: the Fondue component CSS and tokens it
  bundles moved from rc.0 to rc.3, which the shared `styles.css` already imported from Fondue directly. No block
  behaviour changed, so no release entry was added.
- The 4.0.0 CHANGELOG entries list every change since 3.x, not the changes since the last alpha. To see what a
  re-pin from a prerelease really changes, `npm pack` both versions and diff the extracted `dist/` folders.
- A release that passes pnpm's release-age check needs no `minimumReleaseAgeExclude` entry; delete the entries of
  versions that are no longer installed.
- brand-sdk retired its `dev` line on 2026-11-26: `main` is the current line and publishes under `latest`.

## Notes from the Fondue 14 bump (2026-11-16)

- Fondue 14 removed the root `@frontify/fondue` entry and `@frontify/fondue/styles`; the `components`, `icons`,
  `rte` and `tokens` subpaths and the `dist/packages/*/style.css` files the shared `styles.css` imports still
  exist. gradient-block's `Validation` enum import from the root entry was replaced with a string union.
- guideline-blocks-settings alpha.18 made Fondue a peer dependency, so a single Fondue copy is installed and
  block-owned `PluginComposer`s type-check against the editor props.
- `pnpm why @frontify/fondue@<old>` after the install confirms nothing still pulls the old major.
