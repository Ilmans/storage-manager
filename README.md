# MPVault

MPVault is a single-owner file manager built with Laravel, React, Inertia, Tailwind CSS, and MySQL. Store files on private local disk or connect multiple S3-compatible storage profiles. Organize files into folders and create revocable, expiring public links.

## Architecture

- **HTTP layer:** controllers coordinate requests and responses; Form Requests validate all write inputs.
- **Application services:** `InstallationService`, `StorageProfileService`, `FileManager`, `StorageObjectManager`, `ShareLinkService`, and `StorageObjectSharingService` own business rules and storage operations.
- **Storage boundary:** `StorageDiskFactory` creates private local or S3-compatible Flysystem adapters from persisted profiles.
- **Persistence:** the MySQL catalogue tracks MPVault-managed metadata and virtual folders; **Browse storage** reads the configured provider directly so objects added outside MPVault are visible without importing them.
- **Security:** public registration and owner deletion are disabled; S3 secret keys are encrypted with `APP_KEY`; storage object paths are constrained to each profile prefix; share tokens are high-entropy and stored only as SHA-256 hashes; public access checks expiry and revocation on every request.

Keep controllers thin when adding features: validate at the request boundary, put behavior in a service, and add focused feature tests for observable behavior.

## Local setup

1. Install PHP dependencies with `composer install` and frontend dependencies with `npm install`.
2. Copy `.env.example` to `.env`, set `APP_URL` and the MySQL `DB_*` credentials, then run `php artisan key:generate`.
3. Create the configured MySQL database and run `php artisan migrate`.
4. Start Laravel and Vite with `composer run dev`.
5. Visit `/setup` to create the owner account and first local or S3-compatible storage profile.

The installer is available only until the first owner is created. For a local profile, files are stored below `storage/app/private`; they are never exposed through the public disk.

## S3-compatible storage

Add profiles from **Storage profiles**. AWS S3 can use a blank endpoint; compatible providers can supply their endpoint and enable path-style requests when required. Credentials are encrypted in the database using the application key. Back up `APP_KEY` securely and do not rotate it without re-entering encrypted credentials.

Each upload is limited to 500 MiB by application validation. Configure PHP and proxy upload limits to at least the desired application limit.

The live storage browser lists the current directory from the selected local or S3-compatible provider and supports direct rename, delete, and download. Sharing an S3 or untracked storage object first streams a private copy into an active local profile; public links never point directly at S3. Folder deletion is blocked when it contains catalogue-managed files so share history and file records remain intact.

## Checks

```sh
php artisan test
./vendor/bin/pint --test
npm run build
```
