import {
  DEFAULT_SETTINGS,
  type UpdateUserSettingsInput,
  type UserSettings,
} from "../shared/contracts";
import { getSettings, updateSettings } from "../tauri/bridge";
import { createStore, useStore } from "./store-core";

interface SettingsStoreState {
  hydrated: boolean;
  syncing: boolean;
  settings: UserSettings;
  lastError: string | null;
}

const settingsStore = createStore<SettingsStoreState>({
  hydrated: false,
  syncing: false,
  settings: DEFAULT_SETTINGS,
  lastError: null,
});

export function useSettingsStore() {
  return useStore(settingsStore);
}

export function getSettingsStoreState() {
  return settingsStore.getState();
}

export async function hydrateSettings() {
  settingsStore.setState((state) => ({
    ...state,
    syncing: true,
    lastError: null,
  }));

  try {
    const settings = await getSettings();

    settingsStore.setState({
      hydrated: true,
      syncing: false,
      settings,
      lastError: null,
    });
  } catch (error) {
    settingsStore.setState((state) => ({
      ...state,
      hydrated: true,
      syncing: false,
      lastError: error instanceof Error ? error.message : "Failed to load settings.",
    }));
  }
}

export async function patchSettings(input: UpdateUserSettingsInput) {
  settingsStore.setState((state) => ({
    ...state,
    syncing: true,
    lastError: null,
  }));

  try {
    const settings = await updateSettings(input);

    settingsStore.setState((state) => ({
      ...state,
      syncing: false,
      settings,
      lastError: null,
    }));
  } catch (error) {
    settingsStore.setState((state) => ({
      ...state,
      syncing: false,
      lastError: error instanceof Error ? error.message : "Failed to update settings.",
    }));
  }
}
