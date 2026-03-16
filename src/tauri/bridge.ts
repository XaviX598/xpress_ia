import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import type {
  ActivationInput,
  CaptureAreaSelectionResult,
  RequestCompletedPayload,
  RequestFailedPayload,
  RequestMethodResolvedPayload,
  RequestStageChangedPayload,
  StartRequestResponse,
  UpdateUserSettingsInput,
  UserSettings,
} from "../shared/contracts";

export const NATIVE_EVENT = {
  REQUEST_STAGE_CHANGED: "request_stage_changed",
  REQUEST_METHOD_RESOLVED: "request_method_resolved",
  REQUEST_COMPLETED: "request_completed",
  REQUEST_FAILED: "request_failed",
} as const;

interface NativeEventHandlers {
  onStageChanged: (payload: RequestStageChangedPayload) => void;
  onMethodResolved: (payload: RequestMethodResolvedPayload) => void;
  onCompleted: (payload: RequestCompletedPayload) => void;
  onFailed: (payload: RequestFailedPayload) => void;
}

export function startRequest(input: ActivationInput) {
  return invoke<StartRequestResponse>("start_request", { input });
}

export function cancelRequest(requestId: string) {
  return invoke<void>("cancel_request", { requestId });
}

export function selectCaptureArea() {
  return invoke<CaptureAreaSelectionResult>("select_capture_area");
}

export function getSettings() {
  return invoke<UserSettings>("get_settings");
}

export function updateSettings(input: UpdateUserSettingsInput) {
  return invoke<UserSettings>("update_settings", { input });
}

export async function registerNativeEventHandlers(handlers: NativeEventHandlers) {
  const unlisteners = await Promise.all([
    listen<RequestStageChangedPayload>(
      NATIVE_EVENT.REQUEST_STAGE_CHANGED,
      (event) => {
        handlers.onStageChanged(event.payload);
      },
    ),
    listen<RequestMethodResolvedPayload>(
      NATIVE_EVENT.REQUEST_METHOD_RESOLVED,
      (event) => {
        handlers.onMethodResolved(event.payload);
      },
    ),
    listen<RequestCompletedPayload>(NATIVE_EVENT.REQUEST_COMPLETED, (event) => {
      handlers.onCompleted(event.payload);
    }),
    listen<RequestFailedPayload>(NATIVE_EVENT.REQUEST_FAILED, (event) => {
      handlers.onFailed(event.payload);
    }),
  ]);

  return () => {
    unlisteners.forEach((unlisten) => {
      void unlisten();
    });
  };
}
