# Lumina Focus

A lightweight, offline-first desktop Pomodoro timer for **Windows and all Linux distributions**, built with **Tauri v2**, **React**, and **TypeScript**. It pairs a dark glassmorphic dashboard and a compact mini timer with a gapless multi-channel nature sound mixer.

## Features

- **Cross-platform (Windows & all Linux distros):** Works across Windows 10/11 and all major Linux distributions — with adaptive Wayland/X11 and tiling/floating window-manager detection (Umbriel, Niri, Hyprland, Sway, River, i3, KDE Plasma, GNOME, COSMIC, Xfce, and more) plus an in-app **Auto / Tiling / Floating** override.
- **Drift-free Pomodoro timer:** Uses wall-clock timestamps (`Date.now()`) so background throttling or system sleep never causes drift.
- **Preserves time across modes:** Switching between **Focus**, **Short Break**, and **Long Break** keeps each mode's remaining time intact until reset or completed.
- **Compact Mini Timer mode:** Click the compact-overlay icon (in the title bar or timer card) or resize the window small to collapse into a draggable, timer-only view while audio keeps playing seamlessly (with Always-on-Top on supported environments).
- **100% offline sound mixer:** 8 real-world nature field recordings (**Rain**, **Forest Wind**, **Ocean Waves**, **Campfire**, **Thunderstorm**, **Flowing River**, **Morning Birds**, **Night Crickets**) plus a smooth studying **White Noise** loop and session-end **chime** — played gaplessly through the Web Audio API with smooth fades, category filters, master volume, auto-pause on break, and one-click presets.
- **Customizable & persistent:** Adjust durations, cycles before long break, auto-start, chime, and native desktop notifications; preferences and sound mixes persist locally in `localStorage`.

## Download & Install

Grab the latest builds from the [Releases page](https://github.com/mohamedabdelbarirebih/lumina-focus/releases/latest).

### Windows

1. Download and run `Lumina.Focus_0.2.0_x64-setup.exe`.
2. Because the installer is not code-signed yet, Windows SmartScreen may show a warning on first launch — click **More info -> Run anyway** to proceed.

Requires the Microsoft Edge WebView2 Runtime (pre-installed on Windows 11 and most Windows 10 systems).

### Linux (All Distros)

Lumina Focus runs on **all Linux distributions** (both **Wayland** and **X11**, tiling and floating):

- **Any distro (AppImage):** Download the `.AppImage` from Releases, make it executable (`chmod +x Lumina*.AppImage`), and run it. GStreamer codecs are bundled inside.
- **Any distro (Flatpak bundle):** Download the `.flatpak` bundle from Releases and install with `flatpak install Lumina*.flatpak` (run with `flatpak run com.luminafocus.pomodoro`).
- **Debian / Ubuntu / Linux Mint / Pop!_OS:** Install the `.deb` package (`sudo apt install ./Lumina*.deb`).
- **Fedora / RHEL / openSUSE:** Install the `.rpm` package (`sudo dnf install ./Lumina*.rpm`).
- **Arch Linux / CachyOS / Manjaro:** Build and install quickly from the prebuilt release PKGBUILD (`packaging/aur/lumina-focus-bin`) or from source (`packaging/arch`):
  ```bash
  cd packaging/aur/lumina-focus-bin
  makepkg -si
  ```

## Development

Prerequisites: Node.js (v20+) and Rust (stable). On Linux, also install `webkit2gtk-4.1`, `gtk3`, `librsvg2`, `patchelf`, and GStreamer plugins.

```bash
npm install
npm test
cargo test --manifest-path src-tauri/Cargo.toml --lib
npm run tauri dev
```

To build installers locally:

```bash
# Windows (NSIS setup.exe)
npm run tauri build -- --bundles nsis

# Linux (AppImage, deb, rpm)
npm run tauri build -- --bundles appimage,deb,rpm
```

Build outputs are placed under `src-tauri/target/release/bundle/`.

## Code Signing

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

See [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md) for project roles, the automated CI build and signing process, and our privacy policy.

## Privacy

Lumina Focus runs 100% offline. It collects no telemetry, analytics, or personal data, and stores only your timer and sound preferences locally on your device.

## Audio Credits

See [SOUND_CREDITS.md](SOUND_CREDITS.md) for source attribution and licensing details for all bundled audio assets.

## License

This project is licensed under the [MIT License](LICENSE).
