use serde::Serialize;
use std::env;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DesktopEnvironmentInfo {
    pub os: String,
    pub session_type: String,
    pub desktop: String,
    pub is_detected_tiling: bool,
    pub supports_always_on_top: bool,
    pub supports_window_minimize: bool,
    pub supports_programmatic_resize: bool,
}

#[derive(Debug, Default)]
struct EnvSnapshot {
    xdg_current_desktop: Option<String>,
    xdg_session_desktop: Option<String>,
    desktop_session: Option<String>,
    xdg_session_type: Option<String>,
    wayland_display: Option<String>,
    display: Option<String>,
    niri_socket: Option<String>,
    umbriel_socket: Option<String>,
    hyprland_signature: Option<String>,
    sway_sock: Option<String>,
    i3_sock: Option<String>,
}

impl EnvSnapshot {
    fn from_process() -> Self {
        Self {
            xdg_current_desktop: env::var("XDG_CURRENT_DESKTOP").ok(),
            xdg_session_desktop: env::var("XDG_SESSION_DESKTOP").ok(),
            desktop_session: env::var("DESKTOP_SESSION").ok(),
            xdg_session_type: env::var("XDG_SESSION_TYPE").ok(),
            wayland_display: env::var("WAYLAND_DISPLAY").ok(),
            display: env::var("DISPLAY").ok(),
            niri_socket: env::var("NIRI_SOCKET").ok(),
            umbriel_socket: env::var("UMBRIEL_SOCKET").ok(),
            hyprland_signature: env::var("HYPRLAND_INSTANCE_SIGNATURE").ok(),
            sway_sock: env::var("SWAYSOCK").ok(),
            i3_sock: env::var("I3SOCK").ok(),
        }
    }
}

fn non_empty(val: &Option<String>) -> Option<&str> {
    val.as_deref().map(str::trim).filter(|s| !s.is_empty())
}

fn detect_session_type(env: &EnvSnapshot) -> String {
    if let Some(session) = non_empty(&env.xdg_session_type) {
        let lower = session.to_ascii_lowercase();
        if lower == "wayland" || lower == "x11" {
            return lower;
        }
    }
    if non_empty(&env.wayland_display).is_some()
        || non_empty(&env.niri_socket).is_some()
        || non_empty(&env.umbriel_socket).is_some()
        || non_empty(&env.hyprland_signature).is_some()
        || non_empty(&env.sway_sock).is_some()
    {
        return "wayland".to_string();
    }
    if non_empty(&env.display).is_some() || non_empty(&env.i3_sock).is_some() {
        return "x11".to_string();
    }
    "unknown".to_string()
}

const TILING_TOKENS: &[(&str, &str)] = &[
    ("umbriel", "Umbriel"),
    ("niri", "Niri"),
    ("hyprland", "Hyprland"),
    ("sway", "Sway"),
    ("river", "River"),
    ("mangowc", "MangoWC"),
    ("mango", "MangoWC"),
    ("scroll", "Scroll"),
    ("miracle", "Miracle WM"),
    ("i3", "i3"),
    ("bspwm", "bspwm"),
    ("dwl", "dwl"),
    ("dwm", "dwm"),
    ("qtile", "Qtile"),
    ("awesome", "Awesome"),
    ("xmonad", "XMonad"),
    ("herbstluftwm", "herbstluftwm"),
    ("leftwm", "LeftWM"),
];

const FLOATING_TOKENS: &[(&str, &str)] = &[
    ("plasma", "KDE Plasma"),
    ("kde", "KDE Plasma"),
    ("gnome", "GNOME"),
    ("cosmic", "COSMIC"),
    ("xfce", "Xfce"),
    ("cinnamon", "Cinnamon"),
    ("mate", "MATE"),
    ("budgie", "Budgie"),
    ("lxqt", "LXQt"),
    ("lxde", "LXDE"),
    ("pantheon", "Pantheon"),
    ("deepin", "Deepin"),
    ("ukui", "UKUI"),
    ("labwc", "labwc"),
    ("wayfire", "Wayfire"),
];

fn match_desktop_tokens(raw: &str) -> Option<(&'static str, bool)> {
    let lower = raw.to_ascii_lowercase();
    for segment in lower.split([':', ';', ' ', '/']) {
        let token = segment.trim();
        if token.is_empty() {
            continue;
        }
        for (needle, label) in TILING_TOKENS {
            if token == *needle || token.contains(needle) {
                return Some((label, true));
            }
        }
        for (needle, label) in FLOATING_TOKENS {
            if token == *needle || token.contains(needle) {
                return Some((label, false));
            }
        }
    }
    None
}

fn detect_desktop_and_tiling(env: &EnvSnapshot) -> (String, bool) {
    if non_empty(&env.umbriel_socket).is_some() {
        return ("Umbriel".to_string(), true);
    }
    if non_empty(&env.niri_socket).is_some() {
        return ("Niri".to_string(), true);
    }
    if non_empty(&env.hyprland_signature).is_some() {
        return ("Hyprland".to_string(), true);
    }
    if non_empty(&env.sway_sock).is_some() {
        return ("Sway".to_string(), true);
    }
    if non_empty(&env.i3_sock).is_some() {
        return ("i3".to_string(), true);
    }

    for candidate in [
        non_empty(&env.xdg_current_desktop),
        non_empty(&env.xdg_session_desktop),
        non_empty(&env.desktop_session),
    ]
    .into_iter()
    .flatten()
    {
        if let Some((label, is_tiling)) = match_desktop_tokens(candidate) {
            return (label.to_string(), is_tiling);
        }
    }

    if let Some(fallback) = non_empty(&env.xdg_current_desktop)
        .or_else(|| non_empty(&env.xdg_session_desktop))
        .or_else(|| non_empty(&env.desktop_session))
    {
        return (fallback.to_string(), false);
    }

    ("Linux".to_string(), false)
}

#[cfg(target_os = "linux")]
fn build_info(env: &EnvSnapshot) -> DesktopEnvironmentInfo {
    let session_type = detect_session_type(env);
    let (desktop, is_detected_tiling) = detect_desktop_and_tiling(env);
    let is_wayland = session_type == "wayland";

    DesktopEnvironmentInfo {
        os: "linux".to_string(),
        session_type,
        desktop,
        is_detected_tiling,
        supports_always_on_top: !is_wayland,
        supports_window_minimize: !is_detected_tiling,
        supports_programmatic_resize: !is_detected_tiling,
    }
}

#[cfg(not(target_os = "linux"))]
fn build_info(_env: &EnvSnapshot) -> DesktopEnvironmentInfo {
    let os = env::consts::OS.to_string();
    let desktop = match env::consts::OS {
        "windows" => "Windows",
        "macos" => "macOS",
        other => other,
    };

    DesktopEnvironmentInfo {
        os,
        session_type: "native".to_string(),
        desktop: desktop.to_string(),
        is_detected_tiling: false,
        supports_always_on_top: true,
        supports_window_minimize: true,
        supports_programmatic_resize: true,
    }
}

#[tauri::command]
pub fn get_desktop_environment_info() -> DesktopEnvironmentInfo {
    build_info(&EnvSnapshot::from_process())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_umbriel_from_socket_and_xdg() {
        let env = EnvSnapshot {
            xdg_current_desktop: Some("umbriel".into()),
            xdg_session_type: Some("wayland".into()),
            umbriel_socket: Some("/run/user/1000/umbriel-wayland-0.sock".into()),
            ..Default::default()
        };
        let (desktop, tiling) = detect_desktop_and_tiling(&env);
        assert_eq!(desktop, "Umbriel");
        assert!(tiling);
        assert_eq!(detect_session_type(&env), "wayland");
    }

    #[test]
    fn detects_niri_and_hyprland_as_tiling() {
        let niri = EnvSnapshot {
            niri_socket: Some("/run/user/1000/niri.sock".into()),
            ..Default::default()
        };
        assert_eq!(detect_desktop_and_tiling(&niri), ("Niri".into(), true));

        let hypr = EnvSnapshot {
            xdg_current_desktop: Some("Hyprland".into()),
            hyprland_signature: Some("abc123".into()),
            ..Default::default()
        };
        assert_eq!(detect_desktop_and_tiling(&hypr), ("Hyprland".into(), true));
    }

    #[test]
    fn detects_kde_gnome_and_cosmic_as_floating() {
        let kde = EnvSnapshot {
            xdg_current_desktop: Some("KDE".into()),
            xdg_session_type: Some("wayland".into()),
            ..Default::default()
        };
        assert_eq!(detect_desktop_and_tiling(&kde), ("KDE Plasma".into(), false));

        let gnome = EnvSnapshot {
            xdg_current_desktop: Some("ubuntu:GNOME".into()),
            xdg_session_type: Some("wayland".into()),
            ..Default::default()
        };
        assert_eq!(detect_desktop_and_tiling(&gnome), ("GNOME".into(), false));

        let cosmic = EnvSnapshot {
            xdg_current_desktop: Some("COSMIC".into()),
            xdg_session_type: Some("wayland".into()),
            ..Default::default()
        };
        assert_eq!(detect_desktop_and_tiling(&cosmic), ("COSMIC".into(), false));
    }

    #[test]
    fn detects_x11_fallback_when_session_type_missing() {
        let env = EnvSnapshot {
            display: Some(":0".into()),
            xdg_current_desktop: Some("XFCE".into()),
            ..Default::default()
        };
        assert_eq!(detect_session_type(&env), "x11");
        assert_eq!(detect_desktop_and_tiling(&env), ("Xfce".into(), false));
    }
}
