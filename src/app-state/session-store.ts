import {
  ACQUISITION_METHOD,
  REQUEST_STAGE,
  type AcquisitionMethod,
  type ActivationInput,
  type AssistantResponse,
  type CaptureAreaSelectionResult,
  type RequestCompletedPayload,
  type RequestFailedPayload,
  type RequestMethodResolvedPayload,
  type RequestStage,
  type RequestStageChangedPayload,
  type SessionEntry,
} from "../shared/contracts";
import { createStore, useStore } from "./store-core";

interface SessionStoreState {
  sessionId: string;
  entries: SessionEntry[];
  activeRequestId: string | null;
  requestStage: RequestStage;
  statusMessage: string;
  canCancel: boolean;
  activeMethod: AcquisitionMethod | null;
  lastResponse: AssistantResponse | null;
  lastError: RequestFailedPayload | null;
  lastActivationInput: ActivationInput | null;
  captureAreaSelection: CaptureAreaSelectionResult | null;
}

const sessionStore = createStore<SessionStoreState>({
  sessionId: `session-${Date.now()}`,
  entries: [],
  activeRequestId: null,
  requestStage: REQUEST_STAGE.IDLE,
  statusMessage: "Idle",
  canCancel: false,
  activeMethod: null,
  lastResponse: null,
  lastError: null,
  lastActivationInput: null,
  captureAreaSelection: null,
});

export function useSessionStore() {
  return useStore(sessionStore);
}

export function getSessionStoreState() {
  return sessionStore.getState();
}

export function beginRequest(input: ActivationInput, requestId: string) {
  sessionStore.setState((state) => ({
    ...state,
    activeRequestId: requestId,
    requestStage: REQUEST_STAGE.ACTIVATING,
    statusMessage: "Request accepted by the native orchestrator.",
    canCancel: true,
    activeMethod: null,
    lastError: null,
    lastActivationInput: input,
  }));
}

export function handleStageChanged(payload: RequestStageChangedPayload) {
  sessionStore.setState((state) => ({
    ...state,
    activeRequestId: payload.requestId,
    requestStage: payload.stage,
    statusMessage: payload.message,
    canCancel: payload.canCancel,
  }));
}

export function handleMethodResolved(payload: RequestMethodResolvedPayload) {
  sessionStore.setState((state) => ({
    ...state,
    activeMethod: payload.method,
  }));
}

export function handleRequestCompleted(payload: RequestCompletedPayload) {
  sessionStore.setState((state) => ({
    ...state,
    entries: [payload.sessionEntry, ...state.entries],
    activeRequestId: null,
    requestStage: REQUEST_STAGE.READY_COMPACT,
    statusMessage: "Skeleton response is ready.",
    canCancel: false,
    activeMethod: payload.response.methodUsed,
    lastResponse: payload.response,
    lastError: null,
  }));
}

export function handleRequestFailed(payload: RequestFailedPayload) {
  sessionStore.setState((state) => ({
    ...state,
    activeRequestId: null,
    requestStage: payload.stage,
    statusMessage: payload.message,
    canCancel: false,
    lastError: payload,
  }));
}

export function setCaptureAreaSelection(result: CaptureAreaSelectionResult) {
  sessionStore.setState((state) => ({
    ...state,
    captureAreaSelection: result,
    activeMethod: result.target ? ACQUISITION_METHOD.VISUAL : state.activeMethod,
    statusMessage: result.message,
  }));
}

export function resetSessionHistory() {
  sessionStore.setState((state) => ({
    ...state,
    sessionId: `session-${Date.now()}`,
    entries: [],
    lastResponse: null,
    lastError: null,
    requestStage: REQUEST_STAGE.IDLE,
    statusMessage: "Idle",
  }));
}
