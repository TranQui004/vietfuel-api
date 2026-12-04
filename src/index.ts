import { app } from './app.js';
import { runScheduledSync } from './services/orchestrator.js';
import type { AppBindings } from './types/index.js';

export { app, createApp } from './app.js';

export default {
  fetch: app.fetch,

  async scheduled(
    _event: ScheduledEvent,
    env: AppBindings,
    ctx: ExecutionContext
  ): Promise<void> {
    const task = (async () => {
      console.log('[Cron] Starting scheduled Vietnam fuel price sync...');
      const report = await runScheduledSync(env);
      console.log(
        `[Cron] Completed in ${report.durationMs}ms — succeeded: ${report.succeeded.length}, failed: ${report.failed.length}`
      );
      if (report.failed.length > 0) {
        console.warn('[Cron] Failed sources:', report.failed);
      }
    })();

    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(task);
    } else {
      await task;
    }
  },
};
