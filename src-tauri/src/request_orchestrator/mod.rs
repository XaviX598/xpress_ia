use crate::commands::{
    REQUEST_COMPLETED_EVENT, REQUEST_FAILED_EVENT, REQUEST_METHOD_RESOLVED_EVENT,
    REQUEST_STAGE_CHANGED_EVENT,
};
use crate::context_normalization::{
    AcquisitionMethod, AcquisitionResult, ActivationInput, AmbiguityStatus, AssistantResponse,
    ConfidenceBand, FailureCategory, ProvenanceMarker, ProvenanceSource, RequestCompletedPayload,
    RequestContext, RequestFailedPayload, RequestMethodResolvedPayload, RequestStage,
    RequestStageChangedPayload, ResponseAction, ScreenBounds, SessionEntry, StartRequestResponse,
    TargetDescriptor, TargetKind, TargetMode, TextBlock,
};
use crate::settings_store::SettingsStore;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

#[derive(Clone)]
pub struct RequestOrchestrator {
    inner: Arc<Mutex<HashMap<String, ActiveRequest>>>,
}

#[derive(Clone)]
struct ActiveRequest {
    current_stage: RequestStage,
    canceled: bool,
}

impl RequestOrchestrator {
    pub fn new() -> Self {
        Self {
            inner: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn start_request(
        &self,
        app_handle: AppHandle,
        settings_store: &SettingsStore,
        input: ActivationInput,
    ) -> Result<StartRequestResponse, String> {
        let request_id = format!("req-{}", unix_timestamp_millis());
        let accepted_at = timestamp_string();

        {
            let mut requests = self.inner.lock().expect("orchestrator mutex poisoned");
            requests.insert(
                request_id.clone(),
                ActiveRequest {
                    current_stage: RequestStage::Activating,
                    canceled: false,
                },
            );
        }

        settings_store.remember_mode(input.mode.clone())?;

        let remembered_mode_applied = input.remembered_mode_used;
        let orchestrator = self.clone();
        let background_settings = settings_store.clone();
        let background_request_id = request_id.clone();

        thread::spawn(move || {
            orchestrator.run_mock_pipeline(
                app_handle,
                background_settings,
                background_request_id,
                input,
            );
        });

        Ok(StartRequestResponse {
            request_id,
            accepted_at,
            remembered_mode_applied,
        })
    }

    pub fn cancel_request(&self, _app_handle: AppHandle, request_id: String) -> Result<(), String> {
        let mut requests = self.inner.lock().expect("orchestrator mutex poisoned");
        let request = requests
            .get_mut(&request_id)
            .ok_or_else(|| format!("Unknown request id: {request_id}"))?;

        request.canceled = true;
        Ok(())
    }

    fn run_mock_pipeline(
        &self,
        app_handle: AppHandle,
        settings_store: SettingsStore,
        request_id: String,
        input: ActivationInput,
    ) {
        let method = if input.target_mode == TargetMode::AreaSelection {
            AcquisitionMethod::Visual
        } else {
            AcquisitionMethod::Accessibility
        };

        let stages = if input.target_mode == TargetMode::AreaSelection {
            vec![
                (RequestStage::Activating, "Preparing the request shell"),
                (RequestStage::Targeting, "Resolving the selected target"),
                (
                    RequestStage::CapturingAccessibility,
                    "Attempting structured capture first",
                ),
                (
                    RequestStage::CapturingVisual,
                    "Queueing visual fallback placeholder",
                ),
                (
                    RequestStage::AssemblingContext,
                    "Normalizing request context",
                ),
                (
                    RequestStage::AwaitingProvider,
                    "Waiting for placeholder provider adapter",
                ),
                (RequestStage::ReadyCompact, "Skeleton response is ready"),
            ]
        } else {
            vec![
                (RequestStage::Activating, "Preparing the request shell"),
                (
                    RequestStage::Targeting,
                    "Resolving the active window placeholder",
                ),
                (
                    RequestStage::CapturingAccessibility,
                    "Attempting structured capture first",
                ),
                (
                    RequestStage::AssemblingContext,
                    "Normalizing request context",
                ),
                (
                    RequestStage::AwaitingProvider,
                    "Waiting for placeholder provider adapter",
                ),
                (RequestStage::ReadyCompact, "Skeleton response is ready"),
            ]
        };

        for (stage, message) in stages {
            if self.check_canceled(&request_id) {
                self.emit_canceled(&app_handle, &request_id);
                self.remove_request(&request_id);
                return;
            }

            self.update_stage(&request_id, stage.clone());
            self.emit_stage(&app_handle, &request_id, stage, message.to_string());

            if message.contains("structured capture") {
                let payload = RequestMethodResolvedPayload {
                    request_id: request_id.clone(),
                    method: method.clone(),
                    timestamp: timestamp_string(),
                };

                let _ = app_handle.emit(REQUEST_METHOD_RESOLVED_EVENT, payload);
            }

            thread::sleep(Duration::from_millis(140));
        }

        let settings = settings_store.get_settings();
        let confidence_band = if input
            .free_text
            .as_deref()
            .unwrap_or_default()
            .trim()
            .is_empty()
            && input.mode == crate::context_normalization::ActivationMode::WriteInstruction
        {
            ConfidenceBand::Low
        } else {
            ConfidenceBand::High
        };
        let ambiguity_status = if confidence_band == ConfidenceBand::High {
            AmbiguityStatus::Clear
        } else {
            AmbiguityStatus::Tentative
        };
        let target = build_target_descriptor(&input);
        let acquisition = AcquisitionResult {
            method: method.clone(),
            completeness_score: if method == AcquisitionMethod::Accessibility {
                0.86
            } else {
                0.58
            },
            confidence_band: confidence_band.clone(),
            ambiguity_status: ambiguity_status.clone(),
            uia_summary: Some(
                "Placeholder UIA summary for Batch 1 orchestration wiring.".to_string(),
            ),
            capture_ref: if method == AcquisitionMethod::Visual {
                Some("placeholder://capture-area".to_string())
            } else {
                None
            },
            ocr_blocks: if method == AcquisitionMethod::Visual {
                vec![TextBlock {
                    text: "Visual fallback placeholder block".to_string(),
                    confidence: 0.42,
                }]
            } else {
                Vec::new()
            },
            visual_notes: if method == AcquisitionMethod::Visual {
                vec!["Visual fallback is mocked in Batch 1.".to_string()]
            } else {
                Vec::new()
            },
            low_confidence_reason: if confidence_band == ConfidenceBand::Low
                && settings.low_confidence_compact_reason_enabled
            {
                Some(
                    "The provider and visual reasoning layers are still placeholders in Batch 1."
                        .to_string(),
                )
            } else {
                None
            },
        };

        let request_context = RequestContext {
            request_id: request_id.clone(),
            activation_input: input.clone(),
            target: target.clone(),
            acquisition: acquisition.clone(),
            context_summary: format!(
                "{} request routed through the {} skeleton.",
                mode_label(&input),
                if method == AcquisitionMethod::Accessibility {
                    "accessibility-first"
                } else {
                    "visual-fallback"
                }
            ),
            provenance: vec![
                ProvenanceMarker {
                    source: ProvenanceSource::Activation,
                    summary: format!("Triggered from {:?}.", input.source),
                },
                ProvenanceMarker {
                    source: ProvenanceSource::Targeting,
                    summary: format!(
                        "Target mode {:?} resolved to placeholder target metadata.",
                        input.target_mode
                    ),
                },
                ProvenanceMarker {
                    source: if method == AcquisitionMethod::Accessibility {
                        ProvenanceSource::Accessibility
                    } else {
                        ProvenanceSource::VisualFallback
                    },
                    summary:
                        "Batch 1 emits structured provenance without real capture providers yet."
                            .to_string(),
                },
            ],
            redaction_summary: Some("Redaction hooks are reserved for later batches.".to_string()),
        };

        let response = AssistantResponse {
            compact_answer: "Batch 1 placeholder response: contracts, settings, and lifecycle wiring are in place.".to_string(),
            expanded_answer: "This response is emitted by the native request_orchestrator skeleton so the frontend can validate stage events, confidence handling, and session history before real targeting, OCR, and provider work lands.".to_string(),
            confidence_band: confidence_band.clone(),
            ambiguity_status: ambiguity_status.clone(),
            method_used: method,
            context_summary: request_context.context_summary.clone(),
            low_confidence_reason: acquisition.low_confidence_reason.clone(),
            available_actions: vec![
                ResponseAction::Copy,
                ResponseAction::Expand,
                ResponseAction::Reanalyze,
                ResponseAction::Refine,
            ],
            suggested_next_action: Some("Implement targeting and accessibility adapters in Batch 2/3.".to_string()),
        };

        let completed = RequestCompletedPayload {
            request_id: request_id.clone(),
            session_entry: SessionEntry {
                id: format!("session-entry-{request_id}"),
                request_id: request_id.clone(),
                mode: input.mode,
                created_at: timestamp_string(),
                target,
                context: request_context,
                response: response.clone(),
            },
            response,
            timestamp: timestamp_string(),
        };

        let _ = app_handle.emit(REQUEST_COMPLETED_EVENT, completed);
        self.remove_request(&request_id);
    }

    fn emit_stage(
        &self,
        app_handle: &AppHandle,
        request_id: &str,
        stage: RequestStage,
        message: String,
    ) {
        let payload = RequestStageChangedPayload {
            request_id: request_id.to_string(),
            can_cancel: !matches!(
                stage,
                RequestStage::ReadyCompact | RequestStage::Canceled | RequestStage::Failed
            ),
            message,
            stage,
            timestamp: timestamp_string(),
        };

        let _ = app_handle.emit(REQUEST_STAGE_CHANGED_EVENT, payload);
    }

    fn emit_canceled(&self, app_handle: &AppHandle, request_id: &str) {
        self.emit_stage(
            app_handle,
            request_id,
            RequestStage::Canceled,
            "Request canceled while the skeleton pipeline was still interruptible.".to_string(),
        );

        let payload = RequestFailedPayload {
            request_id: request_id.to_string(),
            stage: RequestStage::Canceled,
            category: FailureCategory::UserCanceled,
            message: "The request was canceled before the placeholder pipeline completed."
                .to_string(),
            next_action: Some("Start a new request when you are ready.".to_string()),
            timestamp: timestamp_string(),
        };

        let _ = app_handle.emit(REQUEST_FAILED_EVENT, payload);
    }

    fn check_canceled(&self, request_id: &str) -> bool {
        self.inner
            .lock()
            .expect("orchestrator mutex poisoned")
            .get(request_id)
            .map(|request| request.canceled)
            .unwrap_or(false)
    }

    fn update_stage(&self, request_id: &str, stage: RequestStage) {
        if let Some(request) = self
            .inner
            .lock()
            .expect("orchestrator mutex poisoned")
            .get_mut(request_id)
        {
            request.current_stage = stage;
        }
    }

    fn remove_request(&self, request_id: &str) {
        self.inner
            .lock()
            .expect("orchestrator mutex poisoned")
            .remove(request_id);
    }
}

fn build_target_descriptor(input: &ActivationInput) -> TargetDescriptor {
    let bounds = if input.target_mode == TargetMode::AreaSelection {
        Some(ScreenBounds {
            x: 320,
            y: 180,
            width: 960,
            height: 540,
        })
    } else {
        Some(ScreenBounds {
            x: 120,
            y: 96,
            width: 1280,
            height: 820,
        })
    };

    TargetDescriptor {
        target_kind: if input.target_mode == TargetMode::AreaSelection {
            TargetKind::CaptureArea
        } else {
            TargetKind::ActiveWindow
        },
        window_handle: if input.target_mode == TargetMode::ActiveWindow {
            Some("0x0012ABCD".to_string())
        } else {
            None
        },
        monitor_id: "primary-monitor".to_string(),
        dpi_scale: 1.25,
        app_name: Some("Xpress_IA Placeholder Target".to_string()),
        process_name: Some("placeholder.exe".to_string()),
        title: Some("Batch 1 contract harness".to_string()),
        bounds,
    }
}

fn mode_label(input: &ActivationInput) -> &'static str {
    match input.mode {
        crate::context_normalization::ActivationMode::HelpMeWithThis => "Help me with this",
        crate::context_normalization::ActivationMode::WriteInstruction => "Write instruction",
    }
}

fn unix_timestamp_millis() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("system time before unix epoch")
        .as_millis()
}

fn timestamp_string() -> String {
    unix_timestamp_millis().to_string()
}
