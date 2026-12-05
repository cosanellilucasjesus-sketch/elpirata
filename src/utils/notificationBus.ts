import type { Product } from '../types';

export interface ToastPayload {
  message: string;
  undoFavorite?: Product | null;
}

export interface EmailErrorAlertPayload {
  title: string;
  message: string;
  recipient: string;
  provider: string;
}

export interface NotificationState {
  toast: ToastPayload | null;
  emailErrorAlert: EmailErrorAlertPayload | null;
}

type NotificationListener = (state: NotificationState) => void;

const listeners = new Set<NotificationListener>();
let state: NotificationState = {
  toast: null,
  emailErrorAlert: null,
};

let toastTimer: number | null = null;
let emailAlertTimer: number | null = null;

function emit() {
  for (const listener of listeners) {
    listener(state);
  }
}

export function getNotificationSnapshot(): NotificationState {
  return state;
}

export function subscribeNotifications(
  listener: NotificationListener
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function showToast(
  msg: string,
  opts?: { undoFavorite?: Product | null }
): void {
  state = {
    ...state,
    toast: {
      message: msg,
      undoFavorite: opts?.undoFavorite ?? null,
    },
  };
  emit();

  if (typeof window !== 'undefined') {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    const durationMs = opts?.undoFavorite ? 4200 : 3000;
    toastTimer = window.setTimeout(() => {
      toastTimer = null;
      state = { ...state, toast: null };
      emit();
    }, durationMs);
  }
}

export function dismissToast(): void {
  if (typeof window !== 'undefined' && toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (!state.toast) return;
  state = { ...state, toast: null };
  emit();
}

export function showEmailErrorAlert(payload: EmailErrorAlertPayload): void {
  state = {
    ...state,
    emailErrorAlert: payload,
  };
  emit();

  if (typeof window !== 'undefined') {
    if (emailAlertTimer !== null) {
      window.clearTimeout(emailAlertTimer);
    }
    emailAlertTimer = window.setTimeout(() => {
      emailAlertTimer = null;
      state = { ...state, emailErrorAlert: null };
      emit();
    }, 15000);
  }
}

export function dismissEmailErrorAlert(): void {
  if (typeof window !== 'undefined' && emailAlertTimer !== null) {
    window.clearTimeout(emailAlertTimer);
    emailAlertTimer = null;
  }
  if (!state.emailErrorAlert) return;
  state = { ...state, emailErrorAlert: null };
  emit();
}
