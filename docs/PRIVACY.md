# Privacy

## Current behaviour

Desiderium has an executable local photograph and poetry experience. It has no telemetry, account, cloud photograph storage, AI provider, or secret configuration. Application startup, photograph ingestion, image analysis, memory resurfacing, and poetry browsing work without a network connection.

## Local-first photograph handling

A person explicitly chooses image files through the operating system picker. Desiderium reads those files, enforces source-size and decode limits, validates supported formats, and copies accepted bytes into its own local application-data directory. On Windows this is Local AppData rather than the roaming profile. The originals are not altered or deleted.

The managed copy prevents a memory from breaking when its source file is moved. It also means removing a source photo does not automatically remove the Desiderium copy. A future in-app removal action must explain and perform deletion of both its metadata and managed copy.

## Metadata

The local SQLite database retains a generated identifier, original basename, managed filename, media type, pixel dimensions, content hash, and import time. It does not retain the original absolute path. Image sampling used for adaptive colours happens in a small local canvas and is not persisted as separate metadata.

Database files and imported memories are runtime data outside the repository and are excluded from Git.

## What leaves the device

No photograph, photograph metadata, adaptive sample, or usage event leaves the device. Desiderium makes no automatic application network request. If a person intentionally follows a poetry `Source` control, Rust maps its opaque poem ID to a fixed, allowlisted Urdu Wikisource URL and opens it in the system browser. That normal navigation discloses the information ordinarily sent by a browser request to that site. It never includes personal photograph data.

## AI providers

Groq is the preferred initial provider for a future AI experience. No Groq integration or credential is currently configured. Before any AI feature ships, the interface must explain what text or other context will be sent, require an intentional action, and distinguish local content from provider-bound content. Photographs must not be sent by default.

Provider credentials must never be placed in frontend source, committed configuration, example data, or Git history. A future implementation should obtain secrets at runtime from an uncommitted local source or an operating-system credential facility and keep provider calls behind the native boundary. No `.env.example` exists because there is no executable provider configuration to document.

## Future considerations

Desiderium will need explicit controls for removing managed memories, clearing metadata, exporting or moving the library, and inspecting any provider-bound request. Those controls should be implemented before corresponding data lifecycles become ambiguous. Privacy documentation must change in the same commit as any network, telemetry, secret-storage, or photograph-handling change.
