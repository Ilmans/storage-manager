# Files workspace

## Mode

Operate

## User and task

A single owner browses and manages the live contents of a selected local or S3-compatible storage profile.

## Success

The owner can tell which provider and path are open, navigate folders, create folders, upload files into the current path, and download, rename, delete, or share a live object without first importing it into MySQL.

## First viewport

A small left sidebar contains MPVault navigation and connected storage choices. The main canvas starts with the selected path, breadcrumbs, live item counts, and New folder / Upload actions, followed by comfortably spaced folder and file card grids. Avoid storage-management KPIs and a default table view.

## Signature interaction

Changing the selected storage profile shows a deliberate workspace loading state while the live provider listing replaces the current contents.

The owner can select multiple files or drop files into the workspace to upload them to the open folder, with visible progress and explicit per-file failures.

## Constraints

- Honor the user's light-theme, small-sidebar, grid-style reference.
- Ordinary files and folders are read from and written to the selected provider; the database is not their catalogue.
- S3 folder creation and uploads must use keys under the selected folder path.
- Public sharing copies the chosen object into private local storage before creating a link.
- Active share links can be copied from the Shared Links list; legacy hash-only links show why copying is unavailable.
- Destructive confirmations are in-app and accessible.
