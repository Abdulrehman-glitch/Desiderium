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

The repository currently contains the product, architecture, design, privacy, security, and development foundation. The runnable Tauri application is the next committed checkpoint; this section will be updated as executable capabilities land.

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

The application scaffold and commands referenced above will arrive in the application checkpoint immediately following this documentation foundation.

Development, test, lint, formatting, and build commands are maintained in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Project structure

```text
docs/       Product, design, architecture, privacy, and development guidance
src/        React application (application checkpoint)
src-tauri/  Tauri native application and local persistence (application checkpoint)
```

## Privacy

No photograph upload or telemetry is part of Desiderium. The current repository contains no executable network integration and no AI credentials. The exact present and future boundaries are described in [docs/PRIVACY.md](docs/PRIVACY.md).

## Contributing

Desiderium is a personal product with a deliberately focused character. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing a change.

## Licensing

No project license has been selected. Copyright remains with the repository owner, and no permission to use, copy, modify, or distribute the software is granted by default. Third-party dependencies and included public-domain poetry retain their own notices and attribution.
