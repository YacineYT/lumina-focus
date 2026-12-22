# Linux Packaging Guide

All official release binaries are built by GitHub Actions on `ubuntu-22.04` (broad glibc compatibility) and attached to [GitHub Releases](https://github.com/mohamedabdelbarirebih/lumina-focus/releases).

## Included Formats

| Target | Path | Notes |
|---|---|---|
| **Local Arch / CachyOS build** | `packaging/arch/PKGBUILD` | Builds directly from the checked-out repository (`makepkg -si`). |
| **AUR (prebuilt binary)** | `packaging/aur/lumina-focus-bin/` | Installs the official release `.deb` binary in seconds. |
| **AUR (build from source)** | `packaging/aur/lumina-focus/` | Compiles from the official GitHub release source tarball. |
| **Flatpak / Flathub** | `packaging/flatpak/` | Manifest (`org.gnome.Platform//51`), AppStream `.metainfo.xml`, and `.desktop`. |

## Publishing to the AUR (`lumina-focus-bin` / `lumina-focus`)

1. Create an account at https://aur.archlinux.org and add your SSH public key in account settings.
2. Clone the empty AUR package repo (Arch creates it automatically on first push):
   ```bash
   git clone ssh://aur@aur.archlinux.org/lumina-focus-bin.git
   ```
3. Copy `PKGBUILD`, `lumina-focus.desktop`, and `.SRCINFO` from `packaging/aur/lumina-focus-bin/` into that clone.
4. Test build locally (`makepkg -si`), then commit and push:
   ```bash
   makepkg --printsrcinfo > .SRCINFO
   git add PKGBUILD .SRCINFO lumina-focus.desktop
   git commit -m "Initial release: lumina-focus-bin 0.2.0"
   git push -u origin master
   ```
5. On future releases, update `pkgver` and `sha256sums`, regenerate `.SRCINFO`, and push.

## Submitting to Flathub

1. Test the manifest locally:
   ```bash
   flatpak install flathub org.gnome.Platform//51 org.gnome.Sdk//51
   flatpak-builder --user --install --force-clean build-dir packaging/flatpak/com.luminafocus.pomodoro.yml
   flatpak run com.luminafocus.pomodoro
   ```
2. Validate metadata:
   ```bash
   desktop-file-validate packaging/flatpak/com.luminafocus.pomodoro.desktop
   appstreamcli validate --no-net packaging/flatpak/com.luminafocus.pomodoro.metainfo.xml
   ```
3. Fork https://github.com/flathub/flathub, follow the submission guide (branch named `com.luminafocus.pomodoro`), add the files from `packaging/flatpak/` (plus `LICENSE` and `SOUND_CREDITS.md` or raw tag URLs), and open a Pull Request.
