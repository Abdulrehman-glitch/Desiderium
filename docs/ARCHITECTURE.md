# Architecture

## Shape of the application

Desiderium is a Tauri 2 desktop application. React and strict TypeScript render the experience in the system WebView; Rust owns durable local data and operations that cross the native boundary. There are no services, accounts, telemetry pipelines, or cloud storage components.

```text
React experience
  ├─ opening and navigation
  ├─ memory selection and transitions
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
OS app-data directory
  ├─ desiderium.sqlite3
  └─ memories/<content-hash>.<extension>
```

## Native boundary

The WebView may request a native file picker, import selected photographs, and list managed memory records. Rust treats every incoming path as untrusted: it checks regular-file status and supported formats, decodes the image to reject corrupt input, computes a SHA-256 content hash, and only then copies it into the managed library.

The hash provides a stable internal identity and prevents duplicate bytes from being ingested twice. SQLite writes are transactional. Partial copies are removed when a metadata write fails.

Tauri capabilities remain restricted to the main window and the commands required by the current experience. Managed images are exposed to the WebView through Tauri's asset protocol with a scope limited to the application's own `memories` directory; arbitrary filesystem access is not enabled.

## React application

The frontend is grouped by product concern rather than by generic technical layers:

- `opening` owns the signature reveal and reduced-motion path;
- `memories` owns native command adapters, session selection, image state, and adaptive presentation;
- `poetry` owns verified content, ordering, and the full-height reading flow;
- `shell` coordinates the two experiences and minimal navigation;
- `shared` holds small reusable primitives and styles only when reuse is real.

Normal React state and hooks are sufficient. Native calls sit behind a small repository interface so components remain testable and the WebView does not acquire persistence knowledge.

## Photograph ingestion and retrieval

```text
Choose photographs
  → native dialog returns selected paths
  → Rust validates and decodes each file
  → SHA-256 detects an existing item
  → valid new bytes are copied into app data
  → metadata is inserted in SQLite
  → React refreshes records
  → session selector surfaces a non-repeating memory
```

Failures are reported per selected file so one corrupt image does not discard valid imports. The original basename, media type, dimensions, hash, and import time are retained; the fragile source path is not required after import.

## Adaptive presentation

The displayed image is sampled into a small offscreen canvas. Luminance and colour statistics produce semantic presentation tokens: foreground tone, muted foreground, control surface, border, and scrim strength. Sampling never leaves the WebView or device. Conservative fallbacks keep the interface readable when an image cannot be analysed.

## Poetry content

Poetry records are static typed data, separate from view code. Each record carries a stable ID, original text, optional transliteration, poet name, lifespan, source title and URL, and rights note. Ordering logic is independent and tested so later owner-supplied collections can use the same flow.

## Future AI-provider boundary

A future AI capability belongs behind a Rust-side provider interface with product-shaped request and response types. Provider credentials will be resolved at runtime from an uncommitted secret source or OS credential facility, never from bundled frontend code. The application has no AI implementation or network permission today.

## Security decisions

- Native code, not the WebView, decides where imported bytes are stored.
- The source file is read but never modified or deleted.
- Only recognized, decodable image formats are accepted.
- No photograph or metadata is uploaded.
- No broad filesystem capability is granted.
- Content Security Policy remains explicit and is reviewed with any protocol or network change.
- Database files, managed memories, environment files, and build output are ignored by Git.

## Rationale

Tauri keeps the distributable small while allowing robust Windows-native file access. SQLite is mature, transactional, queryable, and appropriate for metadata that will grow beyond a flat manifest. Content-addressed filenames simplify duplicate detection and avoid trusting user-provided names. Lightweight pixel sampling solves the current readability problem without adding an ML runtime or network dependency.
