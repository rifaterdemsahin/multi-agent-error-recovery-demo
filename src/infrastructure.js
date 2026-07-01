import { randomLatency, shouldFail, sleep } from './utils.js';

export class AgentError extends Error {
  constructor(message, code, recoverable = false) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.recoverable = recoverable;
  }
}

export class TransientError extends AgentError {
  constructor(message = 'Transient infrastructure failure', code = 'TRANSIENT_ERR') {
    super(message, code, true);
    this.retryable = true;
  }
}

export class FatalError extends AgentError {
  constructor(message = 'Non-recoverable system error', code = 'FATAL_ERR') {
    super(message, code, false);
    this.retryable = false;
  }
}

export class TimeoutError extends AgentError {
  constructor(message = 'Operation timed out', code = 'TIMEOUT_ERR') {
    super(message, code, true);
    this.retryable = true;
  }
}

export class ValidationError extends AgentError {
  constructor(message = 'Data validation failed', code = 'VALIDATION_ERR') {
    super(message, code, false);
    this.retryable = false;
  }
}

const errorDistributions = {
  DATA_FETCH:    [TransientError, TransientError, TimeoutError, FatalError],
  DATA_PARSE:    [TransientError, ValidationError, FatalError],
  DATA_VALIDATE: [ValidationError, FatalError],
  DATA_ENRICH:   [TransientError, TimeoutError, FatalError],
  DATA_PERSIST:  [TransientError, TransientError, FatalError],
};

export async function simulateExternalCall(task, failChance = 0.4) {
  await sleep(randomLatency(8, 25));
  if (shouldFail(failChance)) {
    const errorTypes = errorDistributions[task.type] || [AgentError];
    const ErrorClass = errorTypes[Math.floor(Math.random() * errorTypes.length)];
    throw new ErrorClass(`[${task.type}] Failed on task ${task.id}`);
  }
  return { processed: true, taskId: task.id, timestamp: Date.now() };
}
