# Security

## Reporting a vulnerability

Please do not open a public issue for a vulnerability that could expose local photographs, filesystem data, credentials, or another person's device. Use GitHub's private vulnerability reporting feature for this repository when it is available. Otherwise, open a minimal public issue asking the maintainer for a private reporting channel without including exploit details.

Include the affected commit, platform, reproduction conditions, impact, and any suggested mitigation. Allow reasonable time for investigation before public disclosure.

## Secure development expectations

Desiderium treats file paths, image bytes, metadata, WebView messages, and future provider responses as untrusted input. Changes should preserve least-privilege Tauri capabilities, validate native inputs, keep managed data inside application storage, avoid logging private paths or content, and keep secrets out of frontend bundles and Git.

There is no supported-release policy yet. Security fixes apply to the active repository state.
