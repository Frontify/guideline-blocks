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

- Until guideline-blocks-settings 4.2.0 and the Fondue release with the rich text converter are published, every
  `package.json` pins `@frontify/guideline-blocks-settings` and `@frontify/fondue` to packed builds:
  `"file:../../.tarballs/frontify-<package>-<hash>.tgz"` (`file:.tarballs/…` in the root `package.json`).
- `pnpm-workspace.yaml` overrides `@frontify/fondue` and `@frontify/fondue-rich-text-editor` to the same tarballs.
  Without them, the settings package's Fondue peer and Fondue's editor dependency install the npm builds, and a
  second Fondue copy or an editor without the converter ends up in the bundle. The lockfile must list each of the two
  only as a `file:.tarballs/…` entry.
- To repin, put the new `.tgz` in `.tarballs/`, delete the old one, replace every pin and override
  (`git grep -l frontify-<package>- -- '*package.json' pnpm-workspace.yaml`), run `pnpm install` and commit the
  lockfile with the pins.
- Before merge, replace the pins with the published versions, remove the two overrides, delete `.tarballs/`, and
  follow the procedure above.
- The 1.0 editor's styles come in through `@frontify/guideline-blocks-settings/rich-text-editor/styles` in the shared
  `styles.css`.

## Notes from the Fondue 14.0.0-rc.6 and guideline-blocks-settings 4.0.1 bump (2026-12-08)

- guideline-blocks-settings 4.0.1 ships the same JavaScript and types as 4.0.0. Its bundled styles move to Fondue
  14.0.0-rc.6, and its peer dependency on `@frontify/app-bridge` moves to `^4.0.0`.
- `@frontify/fondue-rte` 0.2.0-rc.1 ships the same JavaScript and types as 0.2.0-rc.0. No block imports the new
  `@frontify/fondue/rich-text-editor` entry yet.
- Replace `merge` from `@frontify/fondue/rte` with `joinClassNames` from `@frontify/guideline-blocks-settings` for
  joining class names. Both filter falsy values and join them with a space.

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
