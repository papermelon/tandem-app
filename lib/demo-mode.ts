import { readStorage, removeStorage, writeStorage } from "@/lib/local-storage";

export const FORCE_DEMO_DATA_STORAGE_KEY = "tandem-force-demo-data-v1";
export const CARE_DEMO_STORAGE_KEY = "tandem-demo-state-v1";

export function shouldForceDemoData() {
  return readStorage(FORCE_DEMO_DATA_STORAGE_KEY) === "true";
}

export function setForceDemoData(enabled: boolean) {
  if (enabled) {
    writeStorage(FORCE_DEMO_DATA_STORAGE_KEY, "true");
    return;
  }
  removeStorage(FORCE_DEMO_DATA_STORAGE_KEY);
}

export function clearCareDemoData() {
  removeStorage(CARE_DEMO_STORAGE_KEY);
}
