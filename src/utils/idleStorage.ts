type PendingTask = {
  value: unknown;
  timerId: number | null;
  idleId: number | null;
};

const pendingTasks = new Map<string, PendingTask>();
const lastCommittedRefs = new Map<string, unknown>();
const lastCommittedSignatures = new Map<string, string>();
let lifecycleListenersBound = false;

function computeCompactSignature(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((i & 0xff) << 8);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${str.length}:${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`;
}

export function areJsonEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

type WindowWithIdleCallback = Window & {
  requestIdleCallback?: (
    cb: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout?: number }
  ) => number;
  cancelIdleCallback?: (id: number) => void;
};

function commitKeyNow(key: string): void {
  const task = pendingTasks.get(key);
  if (!task) return;

  if (task.timerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(task.timerId);
  }
  if (task.idleId !== null && typeof window !== 'undefined') {
    (window as WindowWithIdleCallback).cancelIdleCallback?.(task.idleId);
  }
  pendingTasks.delete(key);

  try {
    const serialized = JSON.stringify(task.value);
    const sig = computeCompactSignature(serialized);
    if (lastCommittedSignatures.get(key) === sig) {
      lastCommittedRefs.set(key, task.value);
      return;
    }
    localStorage.setItem(key, serialized);
    lastCommittedRefs.set(key, task.value);
    lastCommittedSignatures.set(key, sig);
  } catch {
    // Ignore storage quota or private mode errors gracefully
  }
}

const pendingCallbacks = new Map<string, number>();

export function flushPendingIdleStorageWrites(): void {
  if (pendingTasks.size === 0) return;
  for (const key of Array.from(pendingTasks.keys())) {
    commitKeyNow(key);
  }
}

function handlePageHideLifecycle(): void {
  flushPendingIdleStorageWrites();
  if (typeof window !== 'undefined') {
    for (const timerId of pendingCallbacks.values()) {
      window.clearTimeout(timerId);
    }
  }
  pendingCallbacks.clear();
}

function ensureLifecycleFlushListeners(): void {
  if (lifecycleListenersBound || typeof window === 'undefined') return;
  lifecycleListenersBound = true;

  window.addEventListener('pagehide', handlePageHideLifecycle);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushPendingIdleStorageWrites();
      }
    });
  }
}

/**
 * Persists a JSON-serializable value to localStorage asynchronously outside the
 * critical interaction frame, deduplicating identical object references without
 * retaining multi-megabyte JSON string copies in memory.
 */
export function scheduleIdleStorageWrite(
  key: string,
  value: unknown,
  debounceMs = 220
): void {
  if (typeof window === 'undefined') return;
  if (lastCommittedRefs.get(key) === value && !pendingTasks.has(key)) {
    return;
  }

  ensureLifecycleFlushListeners();

  const existing = pendingTasks.get(key);
  if (existing) {
    if (existing.timerId !== null) window.clearTimeout(existing.timerId);
    if (existing.idleId !== null) {
      (window as WindowWithIdleCallback).cancelIdleCallback?.(existing.idleId);
    }
  }

  const task: PendingTask = {
    value,
    timerId: null,
    idleId: null,
  };
  pendingTasks.set(key, task);

  const scheduleCommit = () => {
    const win = window as WindowWithIdleCallback;
    if (typeof win.requestIdleCallback === 'function') {
      task.idleId = win.requestIdleCallback(() => commitKeyNow(key), {
        timeout: 1200,
      });
    } else {
      commitKeyNow(key);
    }
  };

  task.timerId = window.setTimeout(() => {
    task.timerId = null;
    scheduleCommit();
  }, debounceMs);
}

export function scheduleIdleTask(
  key: string,
  fn: () => void,
  debounceMs = 180
): void {
  if (typeof window === 'undefined') return;
  ensureLifecycleFlushListeners();
  const prevTimer = pendingCallbacks.get(key);
  if (prevTimer !== undefined) {
    window.clearTimeout(prevTimer);
  }
  const timerId = window.setTimeout(() => {
    pendingCallbacks.delete(key);
    const win = window as WindowWithIdleCallback;
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(() => {
        try {
          fn();
        } catch {}
      }, { timeout: 1200 });
    } else {
      try {
        fn();
      } catch {}
    }
  }, debounceMs);
  pendingCallbacks.set(key, timerId);
}

