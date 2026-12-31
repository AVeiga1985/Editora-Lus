"use client";

import { useSyncExternalStore } from "react";

const subscrever = () => () => {};

/** Controlos que dependem de JavaScript ficam disponíveis após a hidratação. */
export function useHidratado() {
  return useSyncExternalStore(subscrever, () => true, () => false);
}
