# Privacy

## Current behaviour

Desiderium has an executable local photograph and poetry experience. It has no telemetry, account, cloud photograph storage, AI provider, or secret configuration. Application startup, photograph ingestion, image analysis, memory resurfacing, and poetry browsing work without a network connection.

## Local-first photograph handling

A person explicitly chooses image files through the operating system picker. Desiderium reads those files, enforces source-size and decode limits, validates supported formats, and copies accepted bytes into its own local application-data directory. On Windows this is Local AppData rather than the roaming profile. The originals are not altered or deleted.

The managed copy prevents a memory from breaking when its source file is moved. It also means removing a source photo does not automatically remove the Desiderium copy. “Remove from Desiderium” deletes the local index record and Desiderium's managed copy only. It never deletes or changes the selected source photograph.

Managed copies preserve the exact selected bytes. Desiderium does not strip embedded EXIF, so those bytes may still contain fields the application does not index, including location, camera, lens, or device information written by the source camera or editor. These bytes remain local; the current product has no feature built around those fields.

## Metadata

The local SQLite database retains a generated identifier, original basename, managed filename, media type, pixel dimensions, content hash, import time, and—when reliably readable—photograph capture time and EXIF orientation. It does not retain the original absolute path, GPS location, camera serial number, or device identifier. Image sampling used for adaptive colours happens in a small local canvas and is not persisted as separate metadata.

Database files and imported memories are runtime data outside the repository and are excluded from Git.

Imports use temporary markers and content-addressed managed filenames, and image bytes are flushed before the managed rename. On startup, Desiderium removes only provably incomplete import markers. A final managed-looking file without an index record is preserved: an absent or restored index must never cause photograph bytes to be deleted. Removal first renames the managed copy, commits the database deletion, and then deletes the renamed file. A failed database deletion restores the managed copy; a failed final cleanup is reported and retried on the next startup without preventing the remaining library from opening.

## What leaves the device

No photograph, photograph metadata, adaptive sample, or usage event leaves the device. Desiderium makes no automatic application network request. If a person intentionally follows a poetry `Source` control, Rust maps its opaque poem ID to a fixed, allowlisted Urdu Wikisource URL and opens it in the system browser. That normal navigation discloses the information ordinarily sent by a browser request to that site. It never includes personal photograph data.

## AI providers

Groq is the preferred initial provider for a future AI experience. No Groq integration or credential is currently configured. Before any AI feature ships, the interface must explain what text or other context will be sent, require an intentional action, and distinguish local content from provider-bound content. Photographs must not be sent by default.

Provider credentials must never be placed in frontend source, committed configuration, example data, or Git history. A future implementation should obtain secrets at runtime from an uncommitted local source or an operating-system credential facility and keep provider calls behind the native boundary. No `.env.example` exists because there is no executable provider configuration to document.

## Future considerations

Desiderium will need explicit controls for clearing the entire library, exporting or moving it, and inspecting any provider-bound request before those corresponding capabilities are introduced. Privacy documentation must change in the same commit as any network, telemetry, secret-storage, or photograph-handling change.
