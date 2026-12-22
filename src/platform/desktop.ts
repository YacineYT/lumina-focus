import { invoke } from '@tauri-apps/api/core';
import { LogicalSize } from '@tauri-apps/api/dpi';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';
import {
  DEFAULT_DESKTOP_ENV,
  type DesktopEnvironmentInfo,
} from '../core/desktopProfile';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getDesktopEnvironmentInfo(): Promise<DesktopEnvironmentInfo> {
  if (!isTauriRuntime()) {
    return DEFAULT_DESKTOP_ENV;
  }
  try {
    return await invoke<DesktopEnvironmentInfo>('get_desktop_environment_info');
  } catch {
    return DEFAULT_DESKTOP_ENV;
  }
}

export async function minimizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().minimize();
}

export async function toggleMaximizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().close();
}

export async function setAlwaysOnTop(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().setAlwaysOnTop(enabled);
}

export async function startWindowDrag(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().startDragging();
}

export async function getWindowLogicalSize(): Promise<{ width: number; height: number } | null> {
  if (typeof window === 'undefined') return null;
  if (!isTauriRuntime()) {
    return { width: window.innerWidth, height: window.innerHeight };
  }
  const win = getCurrentWindow();
  const [size, factor] = await Promise.all([win.innerSize(), win.scaleFactor()]);
  return {
    width: Math.round(size.width / factor),
    height: Math.round(size.height / factor),
  };
}

export async function setWindowLogicalSize(width: number, height: number): Promise<void> {
  if (!isTauriRuntime()) return;
  const win = getCurrentWindow();
  if (await win.isMaximized()) {
    await win.unmaximize();
  }
  await win.setSize(new LogicalSize(width, height));
}

export async function notifyPhaseComplete(title: string, body: string): Promise<void> {
  try {
    if (isTauriRuntime()) {
      let granted = await isPermissionGranted();
      if (!granted) {
        const permission = await requestPermission();
        granted = permission === 'granted';
      }
      if (granted) {
        sendNotification({ title, body });
      }
      return;
    }

    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    }
  } catch {
    // Non-fatal fallback: in-app chime + visual pulse still trigger
  }
}
