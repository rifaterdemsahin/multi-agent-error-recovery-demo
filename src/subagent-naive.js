import { Result } from './domain.js';
import { simulateExternalCall } from './infrastructure.js';

let tokenCounter = 0;

export async function process(task) {
  const raw = await simulateExternalCall(task);
  return new Result('SUCCESS', raw, null, {
    agent: 'naive',
    taskId: task.id,
    inputTokens: ++tokenCounter,
  });
}
