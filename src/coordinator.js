import { METRIC_NAMES } from './domain.js';

export class Coordinator {
  constructor(name) {
    this.name = name;
    this.metrics = {
      [METRIC_NAMES.COORDINATOR_INTERVENTIONS]: 0,
      [METRIC_NAMES.ERROR_RECOVERY_RATE]: 0,
      [METRIC_NAMES.SYSTEM_LATENCY]: 0,
      [METRIC_NAMES.THROUGHPUT]: 0,
      [METRIC_NAMES.INPUT_TOKENS]: 0,
      [METRIC_NAMES.MEMORY_CONSUMPTION]: 0,
      [METRIC_NAMES.TOTAL_TASKS]: 0,
      [METRIC_NAMES.LOCAL_RECOVERIES]: 0,
      [METRIC_NAMES.UNRECOVERED_ERRORS]: 0,
    };
    this.eventLog = [];
  }

  async executeAll(tasks, subagentProcess) {
    const startTime = Date.now();
    const heapBefore = process.memoryUsage().heapUsed;
    this.metrics[METRIC_NAMES.TOTAL_TASKS] = tasks.length;

    for (const task of tasks) {
      let result;
      try {
        result = await subagentProcess(task);
      } catch (err) {
        this.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS]++;
        this.metrics[METRIC_NAMES.UNRECOVERED_ERRORS]++;
        this.eventLog.push({
          taskId: task.id,
          type: 'RAW_EXCEPTION',
          message: err.message,
          handled: false,
        });
        continue;
      }

      this.metrics[METRIC_NAMES.INPUT_TOKENS] += result.meta.inputTokens || 0;

      if (result.isFailure) {
        this.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS]++;
        this.metrics[METRIC_NAMES.UNRECOVERED_ERRORS]++;
        this.eventLog.push({
          taskId: task.id,
          type: 'ESCALATED_FAILURE',
          message: result.error?.message,
          handled: false,
        });
      } else if (result.isDegraded) {
        this.metrics[METRIC_NAMES.LOCAL_RECOVERIES]++;
        this.eventLog.push({
          taskId: task.id,
          type: 'LOCAL_RECOVERY',
          message: 'Recovered with fallback',
          handled: true,
        });
      } else {
        if ((result.meta.attempt || 1) > 1) {
          this.metrics[METRIC_NAMES.LOCAL_RECOVERIES]++;
          this.eventLog.push({
            taskId: task.id,
            type: 'RETRY_SUCCESS',
            message: `Succeeded after ${result.meta.attempt} attempts`,
            handled: true,
          });
        } else {
          this.eventLog.push({
            taskId: task.id,
            type: 'SUCCESS',
            message: 'Completed first attempt',
            handled: true,
          });
        }
      }
    }

    const heapAfter = process.memoryUsage().heapUsed;
    const elapsed = Date.now() - startTime;

    this.metrics[METRIC_NAMES.SYSTEM_LATENCY] = elapsed;
    this.metrics[METRIC_NAMES.THROUGHPUT] = Math.round(tasks.length / (elapsed / 1000));
    this.metrics[METRIC_NAMES.MEMORY_CONSUMPTION] = Math.max(0, heapAfter - heapBefore);

    const totalProblems = this.metrics[METRIC_NAMES.LOCAL_RECOVERIES] + this.metrics[METRIC_NAMES.UNRECOVERED_ERRORS];
    this.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE] = totalProblems > 0
      ? Math.round((this.metrics[METRIC_NAMES.LOCAL_RECOVERIES] / totalProblems) * 100)
      : 100;

    return this.metrics;
  }
}
