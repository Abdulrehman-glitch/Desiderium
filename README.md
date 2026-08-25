# Desiderium

Desiderium is a private desktop space for rediscovering photographs and spending time with poetry. It is being shaped around atmosphere, memory, longing, and quiet interaction—not dashboards, metrics, or a generic AI conversation.

The application is local-first. Photographs added to Desiderium will be copied into an app-managed library on the device, then resurfaced as the visual environment. Presentation adapts to each image so the photograph remains visible while text and controls stay readable.

## Product philosophy

- Let personal photographs lead the composition.
- Resurface memories instead of turning them into another folder browser.
- Use motion sparingly, with continuity from the opening spark to the living environment.
- Treat poetry as an immersive flow, with attribution and lawful source material.
- Keep private data local unless a person explicitly chooses an interaction that needs an external provider.

More detail lives in [the product notes](docs/PRODUCT.md) and [design language](docs/DESIGN.md).

## Current state

Desiderium is runnable today and includes:

- a black-to-spark signature opening with a reduced-motion path;
- native multi-file photograph selection and app-managed local copies;
- SQLite metadata, SHA-256 duplicate prevention, and isolated corrupt-file reporting;
- selective photograph metadata capture: original filename, import and reliable capture dates,
  dimensions, and orientation;
- random memory resurfacing without an immediate repeat, plus an intentional next-memory action;
- full-bleed image presentation with visible-crop sampling and independently adaptive corner treatments;
- a quiet stewardship view for reviewing managed photographs and removing only Desiderium's copy;
- a deliberate empty library experience and image loading/error states;
- a full-height Urdu poetry reel with Roman Urdu, attribution, randomized ordering, keyboard navigation, scroll snapping, and touch-friendly behaviour.

The poetry collection is intentionally small: five verified couplets by Mirza Ghalib, Mir Taqi Mir, and Momin Khan Momin. Source and rights details are preserved in the content records and [third-party notices](THIRD_PARTY_NOTICES.md).

## Architecture

Desiderium is deliberately small:

- a strict TypeScript React interface built with Vite;
- a Tauri 2 native shell and narrow command boundary;
- an app-managed photograph directory and SQLite metadata database;
- local browser-canvas image sampling for adaptive presentation;
- content stored separately from poetry rendering;
- a provider-neutral boundary reserved for a future, purposeful AI experience.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for boundaries and data flows.

## Development

### Prerequisites

- Node.js 22 or newer and npm
- Rust stable with Cargo
- Tauri 2 system prerequisites for your platform
- On Windows: Microsoft C++ Build Tools and WebView2

### Setup

```bash
npm install
npm run tauri dev
```

Development, test, lint, formatting, and build commands are maintained in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Project structure

```text
docs/       Product, design, architecture, privacy, and development guidance
src/        React experience, product concerns, content, styles, and tests
src-tauri/  Tauri shell, native commands, SQLite repository, and Rust tests
```

## Privacy

No photograph upload, telemetry, executable AI integration, or bundled credential is part of Desiderium. Managed copies retain the selected file's original bytes, including any embedded metadata, while the local index extracts only the small set described above. Poetry sources open in the system browser only when a person intentionally requests one, through a native allowlist. The exact present and future boundaries are described in [docs/PRIVACY.md](docs/PRIVACY.md).

## Contributing

Desiderium is a personal product with a deliberately focused character. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing a change.

## Licensing

No project license has been selected. Copyright remains with the repository owner, and no permission to use, copy, modify, or distribute the software is granted by default. Third-party dependencies and included public-domain poetry retain their own terms, notices, and attribution in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
