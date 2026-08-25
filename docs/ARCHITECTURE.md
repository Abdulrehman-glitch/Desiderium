# Architecture

## Shape of the application

Desiderium is a Tauri 2 desktop application. React and strict TypeScript render the experience in the system WebView; Rust owns durable local data and operations that cross the native boundary. There are no services, accounts, telemetry pipelines, or cloud storage components.

```text
React experience
  ├─ opening and navigation
  ├─ memory selection and transitions
  ├─ quiet library stewardship
  ├─ local canvas-based image analysis
  └─ poetry rendering and interaction
           │ typed Tauri commands
           ▼
Rust application core
  ├─ file validation and content hashing
  ├─ app-managed image ingestion
  └─ SQLite metadata repository
           │
           ▼
OS local app-data directory
  ├─ desiderium.sqlite3
  └─ memories/<content-hash>.<extension>
```

## Native boundary

The WebView can invoke four application commands: `list_memories`, `import_memories`, `remove_memory`, and `open_poetry_source`. The import command opens the operating-system picker from Rust, so arbitrary source paths never need to cross from the WebView. Rust checks regular-file status, a 100 MB source-size ceiling, 20,000-pixel axis limits, and a 192 MiB decode budget; it detects the image format from bytes, decodes the image to reject corrupt input, computes a SHA-256 content hash, and only then copies it into the managed library.

The hash provides a stable internal identity and prevents duplicate bytes from being ingested twice. SQLite writes are transactional, and newly written image bytes are flushed before their managed rename. Provably incomplete import markers are cleaned on startup. Final managed-looking files without an index row are preserved rather than guessed to be disposable, because index loss must never cascade into photograph loss.

Tauri capabilities remain restricted to the main window's core defaults. Dialog and opener plugins are called only from trusted Rust code rather than exposed to frontend permissions. Poetry sends an opaque poem ID to a native allowlist before opening its fixed Wikisource page in the system browser. Managed images are exposed to the WebView through Tauri's asset protocol with a scope limited to the application's local-data `memories` directory; arbitrary filesystem access is not enabled.

## React application

The frontend is grouped by product concern rather than by generic technical layers:

- `opening` owns the custom canvas spark field, signature reveal, and reduced-motion path;
- `memories` owns native command adapters, session selection, stewardship, image state, and adaptive presentation;
- `poetry` owns verified content, ordering, and the full-height reading flow;
- `App` coordinates the two experiences and minimal navigation;
- `shared` holds small reusable primitives and styles only when reuse is real.

Normal React state and hooks are sufficient. Native calls sit behind a small repository interface so components remain testable and the WebView does not acquire persistence knowledge.

## Photograph ingestion and retrieval

```text
Choose photographs
  → native dialog returns selected paths
  → Rust validates and decodes each file
  → SHA-256 detects an existing item
  → valid new bytes are copied into app data
  → capture time and orientation are read when reliable
  → selected metadata is inserted in SQLite
  → React merges the accepted records
  → session selector surfaces a non-repeating memory
```

Failures are reported per selected file so one corrupt image does not discard valid imports. The original basename, media type, dimensions, hash, managed filename, import time, optional capture time, and optional EXIF orientation are retained; the fragile source path is not stored or required after import. When the schema is upgraded, Desiderium best-effort backfills the two optional fields from existing readable managed copies. Other EXIF fields are not indexed, but the managed copy is byte-for-byte and therefore retains all metadata embedded in the selected file.

Removal uses a reversible tombstone around the database transaction:

```text
Remove from Desiderium
  → managed copy is renamed inside app data
  → SQLite row is deleted and committed
  → tombstoned copy is deleted
```

If the database operation fails, the file is restored. If final file cleanup fails after the database commit, the UI reports deferred cleanup and startup reconciliation retries it. Cleanup failure during startup does not block an otherwise sound library; the application reports that cleanup remains pending. A missing managed copy can still have its stale database row removed. The original source path is neither stored nor addressed by removal.

## Adaptive presentation

The portion of the displayed image visible through `object-fit: cover` is sampled into a small offscreen canvas. Luminance and colour statistics are calculated for the full crop and each corner, producing local foreground, control-surface, border, and restrained scrim tokens where interface elements actually sit. A coalesced resize observer resamples when the native window changes the visible crop. The Tauri asset image is explicitly loaded with CORS enabled so pixel access works in the native WebView. Sampling never leaves the WebView or device. Conservative fallbacks keep the interface readable when an image cannot be analysed.

## Poetry content

Poetry records are static typed data, separate from view code. Each record carries a stable ID, original Urdu, editorial Roman Urdu, poet name and lifespan, source title and URL, and rights note. The present five-record collection contains public-domain work by poets who died between 1810 and 1869, with transcription-source attribution to Urdu Wikisource. Ordering logic is independent and tested so later owner-supplied collections can use the same flow.

## Future AI-provider boundary

A future AI capability belongs behind a Rust-side provider interface with product-shaped request and response types. Provider credentials will be resolved at runtime from an uncommitted secret source or OS credential facility, never from bundled frontend code. The application has no AI implementation, provider package, credential configuration, or automatic network request today.

## Security decisions

- Native code, not the WebView, decides where imported bytes are stored.
- The source file is read but never modified or deleted.
- Removal addresses only the managed copy and its SQLite row.
- Only recognized, decodable image formats are accepted.
- No photograph or metadata is uploaded.
- No broad filesystem capability is granted.
- External source navigation is restricted to the poetry URLs compiled into the native allowlist.
- Content Security Policy remains explicit and is reviewed with any protocol or network change.
- Database files, managed memories, environment files, and build output are ignored by Git.

## Rationale

Tauri keeps the distributable small while allowing robust Windows-native file access. SQLite is mature, transactional, queryable, and appropriate for metadata that will grow beyond a flat manifest. Content-addressed filenames simplify duplicate detection and avoid trusting user-provided names. Lightweight pixel sampling solves the current readability problem without adding an ML runtime or network dependency.
