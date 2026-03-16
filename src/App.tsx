import { useEffect, useState } from "react";
import {
  ACTIVATION_MODE,
  ACTIVATION_SOURCE,
  REQUEST_STAGE,
  RETENTION_POLICY,
  TARGET_MODE,
  type ActivationInput,
  type ActivationMode,
  type TargetMode,
} from "./shared/contracts";
import {
  beginRequest,
  getSessionStoreState,
  resetSessionHistory,
  setCaptureAreaSelection,
  useSessionStore,
} from "./app-state/session-store";
import {
  patchSettings,
  useSettingsStore,
} from "./app-state/settings-store";
import { cancelRequest, selectCaptureArea, startRequest } from "./tauri/bridge";

const QUICK_ACTIONS = ["Responder", "Explicar", "Resumir", "Redactar"] as const;

function App() {
  const sessionState = useSessionStore();
  const settingsState = useSettingsStore();
  const [selectedMode, setSelectedMode] = useState<ActivationMode>(
    ACTIVATION_MODE.HELP_ME_WITH_THIS,
  );
  const [targetMode, setTargetMode] = useState<TargetMode>(
    TARGET_MODE.ACTIVE_WINDOW,
  );
  const [quickAction, setQuickAction] = useState<string>(QUICK_ACTIONS[0]);
  const [freeText, setFreeText] = useState("");

  useEffect(() => {
    if (
      settingsState.hydrated &&
      settingsState.settings.lastModeMemoryEnabled &&
      settingsState.settings.lastMode
    ) {
      setSelectedMode(settingsState.settings.lastMode);
    }
  }, [
    settingsState.hydrated,
    settingsState.settings.lastMode,
    settingsState.settings.lastModeMemoryEnabled,
  ]);

  async function handleStartRequest(mode: ActivationMode) {
    const input: ActivationInput = {
      source: ACTIVATION_SOURCE.FLOATING_BUTTON,
      mode,
      quickAction:
        mode === ACTIVATION_MODE.WRITE_INSTRUCTION ? quickAction : null,
      freeText: freeText.trim() ? freeText.trim() : null,
      targetMode,
      rememberedModeUsed:
        settingsState.settings.lastModeMemoryEnabled &&
        settingsState.settings.lastMode === mode,
    };

    const response = await startRequest(input);
    beginRequest(input, response.requestId);
    setSelectedMode(mode);
  }

  async function handleCancelRequest() {
    const activeRequestId = sessionState.activeRequestId;

    if (!activeRequestId) {
      return;
    }

    await cancelRequest(activeRequestId);
  }

  async function handleSelectArea() {
    const selection = await selectCaptureArea();
    setCaptureAreaSelection(selection);
    setTargetMode(TARGET_MODE.AREA_SELECTION);
  }

  const pending = sessionState.requestStage !== REQUEST_STAGE.IDLE &&
    sessionState.requestStage !== REQUEST_STAGE.READY_COMPACT &&
    sessionState.requestStage !== REQUEST_STAGE.CANCELED &&
    sessionState.requestStage !== REQUEST_STAGE.FAILED;

  return (
    <main className="shell">
      <section className="hero card">
        <div>
          <p className="eyebrow">Xpress_IA / Batch 1</p>
          <h1>Windows-first Tauri foundation and contract harness</h1>
          <p className="lede">
            This shell is intentionally thin: it exercises the Tauri bridge,
            shared contracts, durable settings, and session-only frontend
            history before real targeting, OCR, and provider work lands.
          </p>
        </div>
        <div className="hero-meta">
          <span className={`badge stage-${sessionState.requestStage}`}>
            {sessionState.requestStage}
          </span>
          <span className="badge secondary">
            {sessionState.activeMethod ?? "method_pending"}
          </span>
        </div>
      </section>

      <section className="grid">
        <article className="card stack">
          <div className="section-heading">
            <h2>Request skeleton</h2>
            <p>Start mocked requests against the native orchestrator.</p>
          </div>

          <div className="segment-group">
            <button
              className={selectedMode === ACTIVATION_MODE.HELP_ME_WITH_THIS ? "active" : ""}
              onClick={() => setSelectedMode(ACTIVATION_MODE.HELP_ME_WITH_THIS)}
              type="button"
            >
              Ayudame con esto
            </button>
            <button
              className={selectedMode === ACTIVATION_MODE.WRITE_INSTRUCTION ? "active" : ""}
              onClick={() => setSelectedMode(ACTIVATION_MODE.WRITE_INSTRUCTION)}
              type="button"
            >
              Escribir instruccion
            </button>
          </div>

          <div className="field-group">
            <label htmlFor="target-mode">Target mode</label>
            <select
              id="target-mode"
              onChange={(event) => setTargetMode(event.currentTarget.value as TargetMode)}
              value={targetMode}
            >
              <option value={TARGET_MODE.ACTIVE_WINDOW}>Active window</option>
              <option value={TARGET_MODE.AREA_SELECTION}>Area selection</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="quick-action">Quick action</label>
            <select
              id="quick-action"
              onChange={(event) => setQuickAction(event.currentTarget.value)}
              value={quickAction}
            >
              {QUICK_ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="instruction-text">Optional text refinement</label>
            <textarea
              id="instruction-text"
              onChange={(event) => setFreeText(event.currentTarget.value)}
              placeholder="Add optional clarification for the request skeleton"
              rows={4}
              value={freeText}
            />
          </div>

          <div className="action-row">
            <button onClick={() => void handleStartRequest(selectedMode)} type="button">
              Start request
            </button>
            <button onClick={() => void handleSelectArea()} type="button">
              Select capture area
            </button>
            <button
              disabled={!sessionState.activeRequestId || !sessionState.canCancel}
              onClick={() => void handleCancelRequest()}
              type="button"
            >
              Cancel request
            </button>
          </div>

          <div className="status-panel">
            <p>{sessionState.statusMessage}</p>
            <div className="status-meta">
              <span>pending: {String(pending)}</span>
              <span>request: {sessionState.activeRequestId ?? "none"}</span>
            </div>
            {sessionState.captureAreaSelection ? (
              <p className="muted">{sessionState.captureAreaSelection.message}</p>
            ) : null}
            {sessionState.lastError ? (
              <p className="error">
                {sessionState.lastError.category}: {sessionState.lastError.message}
              </p>
            ) : null}
          </div>
        </article>

        <article className="card stack">
          <div className="section-heading">
            <h2>Durable settings</h2>
            <p>Native JSON-backed preferences mirrored into the frontend store.</p>
          </div>

          <div className="toggle-grid">
            <label>
              <input
                checked={settingsState.settings.floatingButtonVisible}
                onChange={(event) => {
                  void patchSettings({
                    floatingButtonVisible: event.currentTarget.checked,
                  });
                }}
                type="checkbox"
              />
              Floating button visible
            </label>
            <label>
              <input
                checked={settingsState.settings.edgeSnapEnabled}
                onChange={(event) => {
                  void patchSettings({ edgeSnapEnabled: event.currentTarget.checked });
                }}
                type="checkbox"
              />
              Edge snap enabled
            </label>
            <label>
              <input
                checked={settingsState.settings.freePositioningEnabled}
                onChange={(event) => {
                  void patchSettings({
                    freePositioningEnabled: event.currentTarget.checked,
                  });
                }}
                type="checkbox"
              />
              Free positioning
            </label>
            <label>
              <input
                checked={settingsState.settings.lastModeMemoryEnabled}
                onChange={(event) => {
                  void patchSettings({
                    lastModeMemoryEnabled: event.currentTarget.checked,
                  });
                }}
                type="checkbox"
              />
              Remember last mode
            </label>
            <label>
              <input
                checked={settingsState.settings.autoCopyEnabled}
                onChange={(event) => {
                  void patchSettings({ autoCopyEnabled: event.currentTarget.checked });
                }}
                type="checkbox"
              />
              Auto-copy compact answer
            </label>
            <label>
              <input
                checked={settingsState.settings.soundEnabled}
                onChange={(event) => {
                  void patchSettings({ soundEnabled: event.currentTarget.checked });
                }}
                type="checkbox"
              />
              Sound feedback enabled
            </label>
            <label>
              <input
                checked={settingsState.settings.lowConfidenceCompactReasonEnabled}
                onChange={(event) => {
                  void patchSettings({
                    lowConfidenceCompactReasonEnabled:
                      event.currentTarget.checked,
                  });
                }}
                type="checkbox"
              />
              Low-confidence mini reason
            </label>
            <label>
              <input
                checked={settingsState.settings.firstRunGuideDismissed}
                onChange={(event) => {
                  void patchSettings({
                    firstRunGuideDismissed: event.currentTarget.checked,
                  });
                }}
                type="checkbox"
              />
              First-run guide dismissed
            </label>
          </div>

          <div className="field-group">
            <label htmlFor="retention-policy">Retention policy</label>
            <select
              id="retention-policy"
              onChange={(event) => {
                void patchSettings({
                  retentionPolicy: event.currentTarget.value as typeof RETENTION_POLICY[keyof typeof RETENTION_POLICY],
                });
              }}
              value={settingsState.settings.retentionPolicy}
            >
              <option value={RETENTION_POLICY.PROCESSING_ONLY}>Processing only</option>
              <option value={RETENTION_POLICY.UNTIL_APP_EXIT}>Until app exit</option>
              <option value={RETENTION_POLICY.MANUAL_CLEANUP}>Manual cleanup</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="hotkey">Hotkey</label>
            <input
              id="hotkey"
              onBlur={(event) => {
                void patchSettings({ hotkey: event.currentTarget.value.trim() || "Alt+Space" });
              }}
              defaultValue={settingsState.settings.hotkey}
              type="text"
            />
          </div>

          <div className="status-panel">
            <p>Settings hydrated: {String(settingsState.hydrated)}</p>
            <div className="status-meta">
              <span>syncing: {String(settingsState.syncing)}</span>
              <span>last mode: {settingsState.settings.lastMode ?? "none"}</span>
            </div>
            {settingsState.lastError ? (
              <p className="error">{settingsState.lastError}</p>
            ) : null}
          </div>
        </article>
      </section>

      <section className="grid bottom-grid">
        <article className="card stack">
          <div className="section-heading">
            <h2>Last response</h2>
            <p>Compact and expanded response contracts coming from Rust.</p>
          </div>

          {sessionState.lastResponse ? (
            <>
              <p className="response-copy">{sessionState.lastResponse.compactAnswer}</p>
              <p className="muted">{sessionState.lastResponse.expandedAnswer}</p>
              <div className="status-meta">
                <span>confidence: {sessionState.lastResponse.confidenceBand}</span>
                <span>ambiguity: {sessionState.lastResponse.ambiguityStatus}</span>
              </div>
              {sessionState.lastResponse.lowConfidenceReason ? (
                <p className="muted">{sessionState.lastResponse.lowConfidenceReason}</p>
              ) : null}
            </>
          ) : (
            <p className="muted">No response yet. Fire the skeleton request first.</p>
          )}
        </article>

        <article className="card stack">
          <div className="section-heading">
            <h2>Session history</h2>
            <p>Entries live in memory only, matching the MVP privacy boundary.</p>
          </div>

          <div className="action-row compact">
            <button onClick={() => resetSessionHistory()} type="button">
              Reset session
            </button>
            <span className="muted">{getSessionStoreState().sessionId}</span>
          </div>

          <div className="history-list">
            {sessionState.entries.length > 0 ? (
              sessionState.entries.map((entry) => (
                <article className="history-item" key={entry.id}>
                  <div className="status-meta">
                    <span>{entry.mode}</span>
                    <span>{entry.response.methodUsed}</span>
                  </div>
                  <p>{entry.response.compactAnswer}</p>
                  <p className="muted">{entry.context.contextSummary}</p>
                </article>
              ))
            ) : (
              <p className="muted">Session history is empty.</p>
            )}
          </div>
        </article>
      </section>
    </main>
  );
}

export default App;
