use crate::context_normalization::ActivationMode;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RetentionPolicy {
    ProcessingOnly,
    UntilAppExit,
    ManualCleanup,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ButtonBehavior {
    pub hover_expands: bool,
    pub show_status_glow: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowPlacement {
    pub anchor: String,
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserSettings {
    pub hotkey: String,
    pub floating_button_visible: bool,
    pub edge_snap_enabled: bool,
    pub free_positioning_enabled: bool,
    pub last_mode_memory_enabled: bool,
    pub last_mode: Option<ActivationMode>,
    pub auto_copy_enabled: bool,
    pub sound_enabled: bool,
    pub retention_policy: RetentionPolicy,
    pub low_confidence_compact_reason_enabled: bool,
    pub first_run_guide_dismissed: bool,
    pub button_behavior: ButtonBehavior,
    pub window_placement: WindowPlacement,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ButtonBehaviorPatch {
    pub hover_expands: Option<bool>,
    pub show_status_glow: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WindowPlacementPatch {
    pub anchor: Option<String>,
    pub x: Option<i32>,
    pub y: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateUserSettingsInput {
    pub hotkey: Option<String>,
    pub floating_button_visible: Option<bool>,
    pub edge_snap_enabled: Option<bool>,
    pub free_positioning_enabled: Option<bool>,
    pub last_mode_memory_enabled: Option<bool>,
    pub last_mode: Option<ActivationMode>,
    pub auto_copy_enabled: Option<bool>,
    pub sound_enabled: Option<bool>,
    pub retention_policy: Option<RetentionPolicy>,
    pub low_confidence_compact_reason_enabled: Option<bool>,
    pub first_run_guide_dismissed: Option<bool>,
    pub button_behavior: Option<ButtonBehaviorPatch>,
    pub window_placement: Option<WindowPlacementPatch>,
}

#[derive(Clone)]
pub struct SettingsStore {
    settings_path: PathBuf,
    settings: Arc<Mutex<UserSettings>>,
}

impl Default for UserSettings {
    fn default() -> Self {
        Self {
            hotkey: "Alt+Space".to_string(),
            floating_button_visible: true,
            edge_snap_enabled: true,
            free_positioning_enabled: false,
            last_mode_memory_enabled: true,
            last_mode: None,
            auto_copy_enabled: false,
            sound_enabled: false,
            retention_policy: RetentionPolicy::ProcessingOnly,
            low_confidence_compact_reason_enabled: true,
            first_run_guide_dismissed: false,
            button_behavior: ButtonBehavior {
                hover_expands: true,
                show_status_glow: true,
            },
            window_placement: WindowPlacement {
                anchor: "right".to_string(),
                x: 0,
                y: 140,
            },
        }
    }
}

impl SettingsStore {
    pub fn new(app_handle: &AppHandle) -> Result<Self, String> {
        let config_dir = app_handle
            .path()
            .app_config_dir()
            .map_err(|error| error.to_string())?;

        fs::create_dir_all(&config_dir).map_err(|error| error.to_string())?;

        let settings_path = config_dir.join("settings.json");
        let settings = if settings_path.exists() {
            let raw = fs::read_to_string(&settings_path).map_err(|error| error.to_string())?;
            serde_json::from_str::<UserSettings>(&raw).map_err(|error| error.to_string())?
        } else {
            let defaults = UserSettings::default();
            let serialized =
                serde_json::to_string_pretty(&defaults).map_err(|error| error.to_string())?;
            fs::write(&settings_path, serialized).map_err(|error| error.to_string())?;
            defaults
        };

        Ok(Self {
            settings_path,
            settings: Arc::new(Mutex::new(settings)),
        })
    }

    pub fn get_settings(&self) -> UserSettings {
        self.settings
            .lock()
            .expect("settings mutex poisoned")
            .clone()
    }

    pub fn update(&self, input: UpdateUserSettingsInput) -> Result<UserSettings, String> {
        let mut settings = self.settings.lock().expect("settings mutex poisoned");

        if let Some(hotkey) = input.hotkey {
            settings.hotkey = hotkey;
        }
        if let Some(value) = input.floating_button_visible {
            settings.floating_button_visible = value;
        }
        if let Some(value) = input.edge_snap_enabled {
            settings.edge_snap_enabled = value;
        }
        if let Some(value) = input.free_positioning_enabled {
            settings.free_positioning_enabled = value;
        }
        if let Some(value) = input.last_mode_memory_enabled {
            settings.last_mode_memory_enabled = value;
        }
        if let Some(mode) = input.last_mode {
            settings.last_mode = Some(mode);
        }
        if let Some(value) = input.auto_copy_enabled {
            settings.auto_copy_enabled = value;
        }
        if let Some(value) = input.sound_enabled {
            settings.sound_enabled = value;
        }
        if let Some(policy) = input.retention_policy {
            settings.retention_policy = policy;
        }
        if let Some(value) = input.low_confidence_compact_reason_enabled {
            settings.low_confidence_compact_reason_enabled = value;
        }
        if let Some(value) = input.first_run_guide_dismissed {
            settings.first_run_guide_dismissed = value;
        }
        if let Some(button_behavior) = input.button_behavior {
            if let Some(value) = button_behavior.hover_expands {
                settings.button_behavior.hover_expands = value;
            }
            if let Some(value) = button_behavior.show_status_glow {
                settings.button_behavior.show_status_glow = value;
            }
        }
        if let Some(window_placement) = input.window_placement {
            if let Some(anchor) = window_placement.anchor {
                settings.window_placement.anchor = anchor;
            }
            if let Some(x) = window_placement.x {
                settings.window_placement.x = x;
            }
            if let Some(y) = window_placement.y {
                settings.window_placement.y = y;
            }
        }

        let snapshot = settings.clone();
        drop(settings);

        self.persist(&snapshot)?;

        Ok(snapshot)
    }

    pub fn remember_mode(&self, mode: ActivationMode) -> Result<(), String> {
        let mut settings = self.settings.lock().expect("settings mutex poisoned");

        if !settings.last_mode_memory_enabled {
            return Ok(());
        }

        settings.last_mode = Some(mode);
        let snapshot = settings.clone();
        drop(settings);

        self.persist(&snapshot)
    }

    fn persist(&self, settings: &UserSettings) -> Result<(), String> {
        let serialized =
            serde_json::to_string_pretty(settings).map_err(|error| error.to_string())?;
        fs::write(&self.settings_path, serialized).map_err(|error| error.to_string())
    }
}
