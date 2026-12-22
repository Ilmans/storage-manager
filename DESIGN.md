# Design system

## Direction

MPVault is a light, desktop-first file workspace, not a storage administration dashboard. Its composition follows the user's file-browser reference: a small persistent left sidebar, a clear current-location header, and browsable folder and file grids.

## Palette and materials

- Use a soft white canvas, white content surfaces, and restrained cool-gray separators.
- Use deep slate for primary text and muted slate for supporting metadata.
- Reserve a calm indigo-blue accent for the current location, focus, and primary actions.
- Folder and file glyphs may use small, distinct blue, lavender, and neutral accents; avoid large saturated action surfaces.
- Keep shadows subtle and corners modest. Prefer fine borders and spatial grouping over floating dashboard cards.

## Typography

Use Instrument Sans for a clear, compact workspace voice. Establish hierarchy with weight and spacing rather than oversized headings or all-caps labels.

## Files workspace

**Mode:** Operate.

**First viewport:** A narrow left rail identifies MPVault and groups primary navigation and connected storage profiles. The larger content area shows the current storage location, breadcrumbs, a concise live item summary, and restrained New folder and Upload actions. Folders and files appear as scan-friendly cards in responsive grids with comfortable spacing; keep the workspace clear rather than over-compressed. Ordinary content is never presented as a database catalogue or management table.

**Signature interaction:** Selecting another storage profile makes the workspace visibly enter a loading state, then replaces the location and contents with a fresh live listing from that provider.

**Responsive behavior:** Keep the sidebar on desktop. On narrow screens, expose it through an accessible menu and keep the file grid usable without horizontal scrolling.

## Interaction and states

- Authenticated workspace pages share one light sidebar, navigation, location list, and account menu.
- Primary actions use restrained slate surfaces; secondary actions use white outlines, with indigo reserved for focus and selection.
- File and folder operations act on the selected provider and path.
- Uploads can be selected or dropped into the file workspace; show batch progress and report partial failures explicitly.
- Keep active share links copyable from the Shared Links page; explain when older hash-only links cannot be recovered.
- Confirm destructive operations in an accessible in-app dialog, never a browser-native prompt.
- Show explicit busy, empty, and provider-error states; do not silently substitute stale or catalogue data.
- Keep file and folder names, path, type, and provider-supplied size/date as the primary scan targets.
