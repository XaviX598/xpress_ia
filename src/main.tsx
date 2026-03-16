import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./App.css";
import {
  handleMethodResolved,
  handleRequestCompleted,
  handleRequestFailed,
  handleStageChanged,
} from "./app-state/session-store";
import {
  getSettingsStoreState,
  hydrateSettings,
} from "./app-state/settings-store";
import { registerNativeEventHandlers } from "./tauri/bridge";
import type { RequestCompletedPayload } from "./shared/contracts";

async function maybeAutoCopy(payload: RequestCompletedPayload) {
  const { settings } = getSettingsStoreState();

  if (!settings.autoCopyEnabled || !navigator.clipboard) {
    return;
  }

  try {
    await navigator.clipboard.writeText(payload.response.compactAnswer);
  } catch {
    // Clipboard write failures are non-fatal for the skeleton.
  }
}

async function bootstrap() {
  const rootElement = document.getElementById("root");

  if (!rootElement) {
    throw new Error("Root element not found.");
  }

  await hydrateSettings();

  const stopListening = await registerNativeEventHandlers({
    onStageChanged: handleStageChanged,
    onMethodResolved: handleMethodResolved,
    onCompleted: (payload) => {
      handleRequestCompleted(payload);
      void maybeAutoCopy(payload);
    },
    onFailed: handleRequestFailed,
  });

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      stopListening();
    });
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
