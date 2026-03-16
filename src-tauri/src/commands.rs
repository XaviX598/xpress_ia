use crate::context_normalization::{
    ActivationInput, CaptureAreaSelectionResult, StartRequestResponse,
};
use crate::settings_store::{UpdateUserSettingsInput, UserSettings};
use crate::AppState;
use tauri::{AppHandle, State};

pub const REQUEST_STAGE_CHANGED_EVENT: &str = "request_stage_changed";
pub const REQUEST_METHOD_RESOLVED_EVENT: &str = "request_method_resolved";
pub const REQUEST_COMPLETED_EVENT: &str = "request_completed";
pub const REQUEST_FAILED_EVENT: &str = "request_failed";

#[tauri::command]
pub fn start_request(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    input: ActivationInput,
) -> Result<StartRequestResponse, String> {
    state
        .orchestrator
        .start_request(app_handle, &state.settings_store, input)
}

#[tauri::command]
pub fn cancel_request(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    request_id: String,
) -> Result<(), String> {
    state.orchestrator.cancel_request(app_handle, request_id)
}

#[tauri::command]
pub fn select_capture_area() -> Result<CaptureAreaSelectionResult, String> {
    Ok(CaptureAreaSelectionResult {
        canceled_by_user: true,
        target: None,
        message: "Area selection overlay is intentionally deferred until Batch 2.".to_string(),
    })
}

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> Result<UserSettings, String> {
    Ok(state.settings_store.get_settings())
}

#[tauri::command]
pub fn update_settings(
    state: State<'_, AppState>,
    input: UpdateUserSettingsInput,
) -> Result<UserSettings, String> {
    state.settings_store.update(input)
}
