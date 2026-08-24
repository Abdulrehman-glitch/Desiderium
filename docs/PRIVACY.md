# Privacy

## Current repository state

The repository currently contains documentation only. It has no executable network integration, telemetry, photograph processing, AI provider, or secret configuration. The statements below define the local architecture being implemented and must be checked against the application at every checkpoint.

## Local-first photograph handling

When the application is present, a person will explicitly choose image files through the operating system picker. Desiderium will read those files, validate and decode supported formats, and copy accepted bytes into its own application-data directory. The originals will not be altered or deleted.

The managed copy prevents a memory from breaking when its source file is moved. It also means removing a source photo does not automatically remove the Desiderium copy. A future in-app removal action must explain and perform deletion of both its metadata and managed copy.

## Metadata

The local SQLite database will retain a generated identifier, original basename, managed filename, media type, pixel dimensions, content hash, and import time. It will not need to retain the original absolute path. Image sampling used for adaptive colours happens locally and does not produce cloud metadata.

Database files and imported memories are runtime data outside the repository and are excluded from Git.

## What leaves the device

Nothing in the current repository leaves the device because no executable application or network client exists yet. The planned photograph and poetry experience requires no network request and will include no analytics or telemetry.

## AI providers

Groq is the preferred initial provider for a future AI experience. No Groq integration or credential is currently configured. Before any AI feature ships, the interface must explain what text or other context will be sent, require an intentional action, and distinguish local content from provider-bound content. Photographs must not be sent by default.

Provider credentials must never be placed in frontend source, committed configuration, example data, or Git history. A future implementation should obtain secrets at runtime from an uncommitted local source or an operating-system credential facility and keep provider calls behind the native boundary.

## Future considerations

Desiderium will need explicit controls for removing managed memories, clearing metadata, exporting or moving the library, and inspecting any provider-bound request. Those controls should be implemented before corresponding data lifecycles become ambiguous. Privacy documentation must change in the same commit as any network, telemetry, secret-storage, or photograph-handling change.
