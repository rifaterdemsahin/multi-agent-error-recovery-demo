export const TaskType = Object.freeze({
  DATA_FETCH:   'DATA_FETCH',
  DATA_PARSE:   'DATA_PARSE',
  DATA_VALIDATE:'DATA_VALIDATE',
  DATA_ENRICH:  'DATA_ENRICH',
  DATA_PERSIST: 'DATA_PERSIST',
});

export class Task {
  constructor(id, type, payload = {}) {
    this.id = id;
    this.type = type;
    this.payload = payload;
    this.createdAt = Date.now();
  }
}

export class Result {
  constructor(status, data = null, error = null, meta = {}) {
    this.status = status;
    this.data = data;
    this.error = error;
    this.meta = meta;
    this.timestamp = Date.now();
  }

  get isSuccess() { return this.status === 'SUCCESS'; }
  get isDegraded() { return this.status === 'DEGRADED'; }
  get isFailure() { return this.status === 'FAILURE'; }
}

export const Workload = [
  new Task(1, TaskType.DATA_FETCH,    { url: '/api/users' }),
  new Task(2, TaskType.DATA_PARSE,    { format: 'json', size: 'large' }),
  new Task(3, TaskType.DATA_VALIDATE, { schema: 'v2', strict: true }),
  new Task(4, TaskType.DATA_ENRICH,   { source: 'cache' }),
  new Task(5, TaskType.DATA_PERSIST,  { target: 'db' }),
  new Task(6, TaskType.DATA_FETCH,    { url: '/api/orders' }),
  new Task(7, TaskType.DATA_PARSE,    { format: 'xml', size: 'medium' }),
  new Task(8, TaskType.DATA_VALIDATE, { schema: 'v1', strict: false }),
  new Task(9, TaskType.DATA_ENRICH,   { source: 'external-api' }),
  new Task(10, TaskType.DATA_PERSIST, { target: 'queue' }),
];

export const METRIC_NAMES = {
  COORDINATOR_INTERVENTIONS: 'coordinatorInterventions',
  ERROR_RECOVERY_RATE:       'errorRecoveryRate',
  SYSTEM_LATENCY:            'systemLatency',
  THROUGHPUT:                'throughput',
  INPUT_TOKENS:              'inputTokens',
  MEMORY_CONSUMPTION:        'memoryConsumption',
  TOTAL_TASKS:               'totalTasks',
  LOCAL_RECOVERIES:          'localRecoveries',
  UNRECOVERED_ERRORS:        'unrecoveredErrors',
};
