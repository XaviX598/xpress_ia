use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ActivationSource {
    FloatingButton,
    Tray,
    Hotkey,
    CommandPalette,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ActivationMode {
    HelpMeWithThis,
    WriteInstruction,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TargetMode {
    ActiveWindow,
    AreaSelection,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TargetKind {
    ActiveWindow,
    CaptureArea,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AcquisitionMethod {
    Accessibility,
    Hybrid,
    Visual,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ConfidenceBand {
    High,
    Low,
    VeryLow,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AmbiguityStatus {
    Clear,
    Tentative,
    NeedsConfirmation,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RequestStage {
    Idle,
    Activating,
    Targeting,
    CapturingAccessibility,
    CapturingVisual,
    AssemblingContext,
    AwaitingProvider,
    ReadyCompact,
    AwaitingUserDecision,
    Canceled,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ResponseAction {
    Copy,
    Expand,
    Reanalyze,
    Refine,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FailureCategory {
    NotImplemented,
    CaptureUnavailable,
    Configuration,
    ProviderTimeout,
    UserCanceled,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ProvenanceSource {
    Activation,
    Targeting,
    Accessibility,
    VisualFallback,
    UserInstruction,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreenBounds {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivationInput {
    pub source: ActivationSource,
    pub mode: ActivationMode,
    pub quick_action: Option<String>,
    pub free_text: Option<String>,
    pub target_mode: TargetMode,
    pub remembered_mode_used: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TargetDescriptor {
    pub target_kind: TargetKind,
    pub window_handle: Option<String>,
    pub monitor_id: String,
    pub dpi_scale: f64,
    pub app_name: Option<String>,
    pub process_name: Option<String>,
    pub title: Option<String>,
    pub bounds: Option<ScreenBounds>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TextBlock {
    pub text: String,
    pub confidence: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AcquisitionResult {
    pub method: AcquisitionMethod,
    pub completeness_score: f64,
    pub confidence_band: ConfidenceBand,
    pub ambiguity_status: AmbiguityStatus,
    pub uia_summary: Option<String>,
    pub capture_ref: Option<String>,
    pub ocr_blocks: Vec<TextBlock>,
    pub visual_notes: Vec<String>,
    pub low_confidence_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProvenanceMarker {
    pub source: ProvenanceSource,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RequestContext {
    pub request_id: String,
    pub activation_input: ActivationInput,
    pub target: TargetDescriptor,
    pub acquisition: AcquisitionResult,
    pub context_summary: String,
    pub provenance: Vec<ProvenanceMarker>,
    pub redaction_summary: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssistantResponse {
    pub compact_answer: String,
    pub expanded_answer: String,
    pub confidence_band: ConfidenceBand,
    pub ambiguity_status: AmbiguityStatus,
    pub method_used: AcquisitionMethod,
    pub context_summary: String,
    pub low_confidence_reason: Option<String>,
    pub available_actions: Vec<ResponseAction>,
    pub suggested_next_action: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionEntry {
    pub id: String,
    pub request_id: String,
    pub mode: ActivationMode,
    pub created_at: String,
    pub target: TargetDescriptor,
    pub context: RequestContext,
    pub response: AssistantResponse,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RequestStageChangedPayload {
    pub request_id: String,
    pub stage: RequestStage,
    pub message: String,
    pub can_cancel: bool,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RequestMethodResolvedPayload {
    pub request_id: String,
    pub method: AcquisitionMethod,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RequestCompletedPayload {
    pub request_id: String,
    pub session_entry: SessionEntry,
    pub response: AssistantResponse,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RequestFailedPayload {
    pub request_id: String,
    pub stage: RequestStage,
    pub category: FailureCategory,
    pub message: String,
    pub next_action: Option<String>,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartRequestResponse {
    pub request_id: String,
    pub accepted_at: String,
    pub remembered_mode_applied: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureAreaSelectionResult {
    pub canceled_by_user: bool,
    pub target: Option<TargetDescriptor>,
    pub message: String,
}
