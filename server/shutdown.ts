const FORCE_EXIT_AFTER_MS = 2000;

/**
 * Stops accepting connections and closes every open one, idle or active.
 * Once the server has closed, `afterClose` runs and the process exits with 0.
 * If that has not happened after `forceAfterMs`, the process exits with 1.
 */
export function stopServer(
  server: { close(callback: () => void): unknown; closeAllConnections(): void },
  afterClose: () => void,
  exit: (code: number) => void,
  forceAfterMs = FORCE_EXIT_AFTER_MS,
): void {
  const timer = setTimeout(() => {
    exit(1);
  }, forceAfterMs);
  server.close(() => {
    clearTimeout(timer);
    afterClose();
    exit(0);
  });
  server.closeAllConnections();
}
