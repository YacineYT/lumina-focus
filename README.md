# Lumina Focus

A lightweight, offline-first Windows desktop Pomodoro timer built with **Tauri v2**, **React**, and **TypeScript**. It pairs a dark glassmorphic dashboard and a Windows Clock-style compact mini timer with a gapless multi-channel nature sound mixer.

## Features

- **Drift-free Pomodoro timer:** Uses wall-clock timestamps (`Date.now()`) so background throttling or system sleep never causes drift.
- **Preserves time across modes:** Switching between **Focus**, **Short Break**, and **Long Break** keeps each mode's remaining time intact until reset or completed.
- **Compact Mini Timer mode:** Click the compact-overlay icon (in the title bar or timer card) or resize the window small to collapse into a draggable, Always-on-Top timer-only view while audio keeps playing seamlessly.
- **100% offline sound mixer:** 8 real-world nature field recordings (**Rain**, **Forest Wind**, **Ocean Waves**, **Campfire**, **Thunderstorm**, **Flowing River**, **Morning Birds**, **Night Crickets**) plus a smooth studying **White Noise** loop and session-end **chime** — played gaplessly through the Web Audio API with smooth fades, category filters, master volume, auto-pause on break, and one-click presets.
- **Customizable & persistent:** Adjust durations, cycles before long break, auto-start, chime, and native Windows notifications; preferences and sound mixes persist locally in `localStorage`.

## Download & Install (Windows)

1. Go to the [Releases page](https://github.com/mohamedabdelbarirebih/lumina-focus/releases/latest).
2. Download and run `Lumina Focus_0.1.0_x64-setup.exe`.
3. Because the installer is not code-signed, Windows SmartScreen may show a warning on first launch — click **More info -> Run anyway** to proceed.

Requires the Microsoft Edge WebView2 Runtime (pre-installed on Windows 11 and most Windows 10 systems).

## Development

Prerequisites: Node.js (v20+), Rust (with `x86_64-pc-windows-msvc` target), and Visual Studio C++ Build Tools.

```bash
npm install
npm test
npm run tauri dev
```

To build the Windows NSIS installer locally:

```bash
npm run tauri build -- --bundles nsis
```

The installer is output to `src-tauri/target/release/bundle/nsis/`.

## Code Signing

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

See [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md) for project roles, the automated CI build and signing process, and our privacy policy.

## Privacy

Lumina Focus runs 100% offline. It collects no telemetry, analytics, or personal data, and stores only your timer and sound preferences locally on your device.

## Audio Credits

See [SOUND_CREDITS.md](SOUND_CREDITS.md) for source attribution and licensing details for all bundled audio assets.

## License

This project is licensed under the [MIT License](LICENSE).
