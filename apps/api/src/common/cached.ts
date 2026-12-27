/**
 * Keeps the last result of an expensive aggregate in memory.
 * shortcut: per process and time based, move to Redis when the API runs on several instances
 * that must agree.
 */
export function cached<T>(load: () => Promise<T>, ttlMs = 10 * 60_000) {
  let value: Promise<T> | undefined;
  let expiresAt = 0;
  return () => {
    if (!value || Date.now() > expiresAt) {
      expiresAt = Date.now() + ttlMs;
      value = load();
      value.catch(() => (value = undefined));
    }
    return value;
  };
}
