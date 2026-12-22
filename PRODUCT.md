# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A single person managing their own files. The product has no administrator or team roles.

## Product Purpose

Make it easy to browse, organize, upload, download, and share files held in connected local or S3-compatible storage.

## Positioning

The connected storage provider is the source of truth for ordinary files and folders; MPVault does not maintain a MySQL catalogue of them. Sharing creates a private local copy and an expiring, revocable link rather than exposing the original provider object.

## Operating Context

The owner selects a connected storage profile, works directly with its live contents, and can copy an object to local storage when creating a public share.

## Capabilities and Constraints

The web application uses Laravel, React, Inertia, Tailwind CSS, and MySQL. It supports private local storage and S3-compatible providers. The database stores connection profiles and share-copy/link metadata, but not records for ordinary provider files or folders.

## Brand Commitments

The product is MPVault and is intended for personal, single-owner use.

## Product Principles

- Treat the connected provider as the canonical file and folder state.
- Apply file and folder actions directly to the selected provider and current path.
- Keep public share links detached from their original provider by sharing a private local copy.
- Keep the workspace focused on finding and managing files rather than presenting a storage catalogue.
