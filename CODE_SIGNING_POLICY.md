# Code Signing Policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

## Project Roles

- **Committers and Reviewers:** [REBIH Mohamed Abdelbari (@mohamedabdelbarirebih)](https://github.com/mohamedabdelbarirebih)
- **Approvers:** [REBIH Mohamed Abdelbari (@mohamedabdelbarirebih)](https://github.com/mohamedabdelbarirebih)

Only designated approvers can authorize production release signing requests in SignPath.

## Build and Signing Process

1. All signed release artifacts for Lumina Focus are built exclusively from this public GitHub repository using GitHub Actions on GitHub-hosted `windows-latest` runners ([`.github/workflows/release.yml`](.github/workflows/release.yml)).
2. The workflow checks out the tagged commit, installs dependencies cleanly (`npm ci`), runs automated unit tests (`npm test`), and compiles the Windows NSIS installer via Tauri v2.
3. The unsigned installer artifact is uploaded to GitHub and submitted to SignPath via `signpath/github-action-submit-signing-request`.
4. Production signing keys reside exclusively inside SignPath's Hardware Security Module (HSM) and are never exposed to developers or CI runners.
5. Signed installers are published directly to [GitHub Releases](https://github.com/mohamedabdelbarirebih/lumina-focus/releases).

## Privacy Policy

Lumina Focus runs 100% offline.

- **No telemetry or tracking:** The application does not collect, transmit, or share analytics, crash reports, usage metrics, or personal information.
- **No external accounts:** No sign-in or cloud connection is required.
- **Local storage only:** User preferences (timer durations, notification settings, and sound mixer levels) are stored locally on the user's device via `localStorage` and can be cleared at any time by removing application data.
