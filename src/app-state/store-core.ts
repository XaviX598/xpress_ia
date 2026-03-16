import { useSyncExternalStore } from "react";

type Listener = () => void;

export interface StoreApi<TState> {
  getState: () => TState;
  setState: (nextState: TState | ((state: TState) => TState)) => void;
  subscribe: (listener: Listener) => () => void;
}

export function createStore<TState>(initialState: TState): StoreApi<TState> {
  let state = initialState;
  const listeners = new Set<Listener>();

  function getState() {
    return state;
  }

  function setState(nextState: TState | ((currentState: TState) => TState)) {
    state =
      typeof nextState === "function"
        ? (nextState as (currentState: TState) => TState)(state)
        : nextState;

    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: Listener) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getState,
    setState,
    subscribe,
  };
}

export function useStore<TState>(store: StoreApi<TState>) {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}
