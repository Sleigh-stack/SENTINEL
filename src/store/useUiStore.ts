import { create } from "zustand";

export type ToastKind = "success" | "info" | "warn" | "critical";

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface UiState {
  toasts: Toast[];
  paletteOpen: boolean;
  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: number) => void;
  setPaletteOpen: (open: boolean) => void;
}

let toastSeq = 1;

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  paletteOpen: false,
  pushToast: (t) => {
    const id = toastSeq++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
    }, 4200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  setPaletteOpen: (open) => set({ paletteOpen: open }),
}));

export const toast = {
  success: (title: string, message?: string) => useUiStore.getState().pushToast({ kind: "success", title, message }),
  info: (title: string, message?: string) => useUiStore.getState().pushToast({ kind: "info", title, message }),
  warn: (title: string, message?: string) => useUiStore.getState().pushToast({ kind: "warn", title, message }),
  critical: (title: string, message?: string) => useUiStore.getState().pushToast({ kind: "critical", title, message }),
};
