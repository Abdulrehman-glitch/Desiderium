# Development

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- Rust 1.88 or newer and Cargo
- platform prerequisites from the Tauri 2 documentation

Windows development also needs Microsoft C++ Build Tools and the WebView2 runtime. WebView2 is included with current Windows 11 installations, but the evergreen bootstrapper is available from Microsoft when needed.

Runtime photographs and SQLite metadata are stored under the platform's local application-data directory. On Windows this is beneath `%LOCALAPPDATA%`, not the roaming profile.

## Setup

```bash
git clone https://github.com/Abdulrehman-glitch/Desiderium.git
cd Desiderium
npm install
```

No environment file is required. There is intentionally no `.env.example` until executable configuration exists.

## Commands

```bash
npm run dev             # Vite in a browser-oriented development session
npm run tauri dev       # complete desktop application
npm run test            # frontend tests
npm run lint            # ESLint
npm run typecheck       # strict TypeScript
npm run format:check    # Prettier verification
npm run build           # production frontend build
npm run tauri build     # desktop production build and bundle
```

Rust checks run from the native project:

```bash
cargo test --manifest-path src-tauri/Cargo.toml
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --all-features -- -D warnings
```

## Workflow

Keep feature logic behind focused interfaces and write a failing test before its implementation. Frontend domain logic should be testable without Tauri. Native storage tests should use temporary directories and databases, never a developer's real app-data folder. Metadata fixtures must be synthetic and should include absent and malformed EXIF as well as reliable capture-time and orientation examples. Removal tests must prove that source files survive and cover database failure, deferred file cleanup, and startup reconciliation.

Use `npm run tauri dev` for the real import flow: a normal browser cannot provide the Tauri command or asset-protocol environment. Browser development remains useful for typography, responsive layout, the poetry flow, and the empty state; the repository adapter deliberately returns an empty library there and explains that import belongs to the desktop application.

Before committing, review staged changes for environment files, databases, photographs, build output, installers, screenshots, and credentials. Keep product, architecture, privacy, and setup documentation synchronized with behaviour.

## Production validation

Run the full frontend suite, Rust suite, both linters/formatters, the Vite build, and the strongest Tauri build supported by the host. A successful frontend build does not prove the native bundle succeeds. On Windows, bundling can also depend on installed packaging tools; report that distinction accurately.
