import { Result } from './domain.js';
import { simulateExternalCall, TransientError, TimeoutError } from './infrastructure.js';
import { sleep } from './utils.js';

let tokenCounter = 0;

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 10;

export async function process(task) {
  const attemptLog = [];
  let lastError = null;

  for (let attempt = 1; attempt <= 1 + MAX_RETRIES; attempt++) {
    try {
      const raw = await simulateExternalCall(task);
      return new Result('SUCCESS', raw, null, {
        agent: 'resilient',
        taskId: task.id,
        attempt,
        attemptLog,
        inputTokens: ++tokenCounter,
      });
    } catch (err) {
      lastError = err;
      attemptLog.push({ attempt, code: err.code, recoverable: err.recoverable });

      if (err.recoverable && attempt <= MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      if (err.recoverable === false) {
        return new Result('FAILURE', null, {
          message: err.message,
          code: err.code,
          recoverable: false,
        }, {
          agent: 'resilient',
          taskId: task.id,
          attempt,
          attemptLog,
          inputTokens: ++tokenCounter,
          escalated: true,
        });
      }

      return new Result('DEGRADED', { fallback: true }, {
        message: err.message,
        code: err.code,
      }, {
        agent: 'resilient',
        taskId: task.id,
        attempt,
        attemptLog,
        inputTokens: ++tokenCounter,
        escalated: false,
      });
    }
  }

  return new Result('FAILURE', null, {
    message: lastError.message,
    code: lastError.code,
  }, {
    agent: 'resilient',
    taskId: task.id,
    attempts: 1 + MAX_RETRIES,
    attemptLog,
    inputTokens: ++tokenCounter,
    escalated: true,
  });
}
