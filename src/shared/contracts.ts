export const ACTIVATION_SOURCE = {
  FLOATING_BUTTON: "floating_button",
  TRAY: "tray",
  HOTKEY: "hotkey",
  COMMAND_PALETTE: "command_palette",
} as const;

export const ACTIVATION_MODE = {
  HELP_ME_WITH_THIS: "help_me_with_this",
  WRITE_INSTRUCTION: "write_instruction",
} as const;

export const TARGET_MODE = {
  ACTIVE_WINDOW: "active_window",
  AREA_SELECTION: "area_selection",
} as const;

export const TARGET_KIND = {
  ACTIVE_WINDOW: "active_window",
  CAPTURE_AREA: "capture_area",
} as const;

export const ACQUISITION_METHOD = {
  ACCESSIBILITY: "accessibility",
  HYBRID: "hybrid",
  VISUAL: "visual",
} as const;

export const CONFIDENCE_BAND = {
  HIGH: "high",
  LOW: "low",
  VERY_LOW: "very_low",
} as const;

export const AMBIGUITY_STATUS = {
  CLEAR: "clear",
  TENTATIVE: "tentative",
  NEEDS_CONFIRMATION: "needs_confirmation",
} as const;

export const REQUEST_STAGE = {
  IDLE: "idle",
  ACTIVATING: "activating",
  TARGETING: "targeting",
  CAPTURING_ACCESSIBILITY: "capturing_accessibility",
  CAPTURING_VISUAL: "capturing_visual",
  ASSEMBLING_CONTEXT: "assembling_context",
  AWAITING_PROVIDER: "awaiting_provider",
  READY_COMPACT: "ready_compact",
  AWAITING_USER_DECISION: "awaiting_user_decision",
  CANCELED: "canceled",
  FAILED: "failed",
} as const;

export const RESPONSE_ACTION = {
  COPY: "copy",
  EXPAND: "expand",
  REANALYZE: "reanalyze",
  REFINE: "refine",
} as const;

export const FAILURE_CATEGORY = {
  NOT_IMPLEMENTED: "not_implemented",
  CAPTURE_UNAVAILABLE: "capture_unavailable",
  CONFIGURATION: "configuration",
  PROVIDER_TIMEOUT: "provider_timeout",
  USER_CANCELED: "user_canceled",
} as const;

export const PROVENANCE_SOURCE = {
  ACTIVATION: "activation",
  TARGETING: "targeting",
  ACCESSIBILITY: "accessibility",
  VISUAL_FALLBACK: "visual_fallback",
  USER_INSTRUCTION: "user_instruction",
} as const;

export const RETENTION_POLICY = {
  PROCESSING_ONLY: "processing_only",
  UNTIL_APP_EXIT: "until_app_exit",
  MANUAL_CLEANUP: "manual_cleanup",
} as const;

export type ActivationSource =
  (typeof ACTIVATION_SOURCE)[keyof typeof ACTIVATION_SOURCE];
export type ActivationMode =
  (typeof ACTIVATION_MODE)[keyof typeof ACTIVATION_MODE];
export type TargetMode = (typeof TARGET_MODE)[keyof typeof TARGET_MODE];
export type TargetKind = (typeof TARGET_KIND)[keyof typeof TARGET_KIND];
export type AcquisitionMethod =
  (typeof ACQUISITION_METHOD)[keyof typeof ACQUISITION_METHOD];
export type ConfidenceBand =
  (typeof CONFIDENCE_BAND)[keyof typeof CONFIDENCE_BAND];
export type AmbiguityStatus =
  (typeof AMBIGUITY_STATUS)[keyof typeof AMBIGUITY_STATUS];
export type RequestStage = (typeof REQUEST_STAGE)[keyof typeof REQUEST_STAGE];
export type ResponseAction =
  (typeof RESPONSE_ACTION)[keyof typeof RESPONSE_ACTION];
export type FailureCategory =
  (typeof FAILURE_CATEGORY)[keyof typeof FAILURE_CATEGORY];
export type ProvenanceSource =
  (typeof PROVENANCE_SOURCE)[keyof typeof PROVENANCE_SOURCE];
export type RetentionPolicy =
  (typeof RETENTION_POLICY)[keyof typeof RETENTION_POLICY];

export interface ScreenBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ActivationInput {
  source: ActivationSource;
  mode: ActivationMode;
  quickAction: string | null;
  freeText: string | null;
  targetMode: TargetMode;
  rememberedModeUsed: boolean;
}

export interface TargetDescriptor {
  targetKind: TargetKind;
  windowHandle: string | null;
  monitorId: string;
  dpiScale: number;
  appName: string | null;
  processName: string | null;
  title: string | null;
  bounds: ScreenBounds | null;
}

export interface TextBlock {
  text: string;
  confidence: number;
}

export interface AcquisitionResult {
  method: AcquisitionMethod;
  completenessScore: number;
  confidenceBand: ConfidenceBand;
  ambiguityStatus: AmbiguityStatus;
  uiaSummary: string | null;
  captureRef: string | null;
  ocrBlocks: TextBlock[];
  visualNotes: string[];
  lowConfidenceReason: string | null;
}

export interface ProvenanceMarker {
  source: ProvenanceSource;
  summary: string;
}

export interface RequestContext {
  requestId: string;
  activationInput: ActivationInput;
  target: TargetDescriptor;
  acquisition: AcquisitionResult;
  contextSummary: string;
  provenance: ProvenanceMarker[];
  redactionSummary: string | null;
}

export interface AssistantResponse {
  compactAnswer: string;
  expandedAnswer: string;
  confidenceBand: ConfidenceBand;
  ambiguityStatus: AmbiguityStatus;
  methodUsed: AcquisitionMethod;
  contextSummary: string;
  lowConfidenceReason: string | null;
  availableActions: ResponseAction[];
  suggestedNextAction: string | null;
}

export interface SessionEntry {
  id: string;
  requestId: string;
  mode: ActivationMode;
  createdAt: string;
  target: TargetDescriptor;
  context: RequestContext;
  response: AssistantResponse;
}

export interface RequestStageChangedPayload {
  requestId: string;
  stage: RequestStage;
  message: string;
  canCancel: boolean;
  timestamp: string;
}

export interface RequestMethodResolvedPayload {
  requestId: string;
  method: AcquisitionMethod;
  timestamp: string;
}

export interface RequestCompletedPayload {
  requestId: string;
  sessionEntry: SessionEntry;
  response: AssistantResponse;
  timestamp: string;
}

export interface RequestFailedPayload {
  requestId: string;
  stage: RequestStage;
  category: FailureCategory;
  message: string;
  nextAction: string | null;
  timestamp: string;
}

export interface StartRequestResponse {
  requestId: string;
  acceptedAt: string;
  rememberedModeApplied: boolean;
}

export interface CaptureAreaSelectionResult {
  canceledByUser: boolean;
  target: TargetDescriptor | null;
  message: string;
}

export interface ButtonBehavior {
  hoverExpands: boolean;
  showStatusGlow: boolean;
}

export interface WindowPlacement {
  anchor: string;
  x: number;
  y: number;
}

export interface UserSettings {
  hotkey: string;
  floatingButtonVisible: boolean;
  edgeSnapEnabled: boolean;
  freePositioningEnabled: boolean;
  lastModeMemoryEnabled: boolean;
  lastMode: ActivationMode | null;
  autoCopyEnabled: boolean;
  soundEnabled: boolean;
  retentionPolicy: RetentionPolicy;
  lowConfidenceCompactReasonEnabled: boolean;
  firstRunGuideDismissed: boolean;
  buttonBehavior: ButtonBehavior;
  windowPlacement: WindowPlacement;
}

export interface ButtonBehaviorPatch {
  hoverExpands?: boolean;
  showStatusGlow?: boolean;
}

export interface WindowPlacementPatch {
  anchor?: string;
  x?: number;
  y?: number;
}

export interface UpdateUserSettingsInput {
  hotkey?: string;
  floatingButtonVisible?: boolean;
  edgeSnapEnabled?: boolean;
  freePositioningEnabled?: boolean;
  lastModeMemoryEnabled?: boolean;
  lastMode?: ActivationMode;
  autoCopyEnabled?: boolean;
  soundEnabled?: boolean;
  retentionPolicy?: RetentionPolicy;
  lowConfidenceCompactReasonEnabled?: boolean;
  firstRunGuideDismissed?: boolean;
  buttonBehavior?: ButtonBehaviorPatch;
  windowPlacement?: WindowPlacementPatch;
}

export const DEFAULT_SETTINGS: UserSettings = {
  hotkey: "Alt+Space",
  floatingButtonVisible: true,
  edgeSnapEnabled: true,
  freePositioningEnabled: false,
  lastModeMemoryEnabled: true,
  lastMode: null,
  autoCopyEnabled: false,
  soundEnabled: false,
  retentionPolicy: RETENTION_POLICY.PROCESSING_ONLY,
  lowConfidenceCompactReasonEnabled: true,
  firstRunGuideDismissed: false,
  buttonBehavior: {
    hoverExpands: true,
    showStatusGlow: true,
  },
  windowPlacement: {
    anchor: "right",
    x: 0,
    y: 140,
  },
};
