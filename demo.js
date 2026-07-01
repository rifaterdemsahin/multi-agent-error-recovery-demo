#!/usr/bin/env node

import { Workload, METRIC_NAMES } from './src/domain.js';
import { Coordinator } from './src/coordinator.js';
import { formatMetricTable } from './src/utils.js';

const args = process.argv.slice(2);
const runNaive = args.includes('--naive') || args.length === 0;
const runResilient = args.includes('--resilient') || args.length === 0;

async function runScenario(label, subagentModulePath) {
  const { process } = await import(subagentModulePath);
  const coord = new Coordinator(label);
  const metrics = await coord.executeAll(Workload, process);
  return { label, metrics, events: coord.eventLog };
}

async function main() {
  console.log('\n  ⚡  Multi-Agent Error Recovery Architecture Demo  ⚡\n');
  console.log('  Comparing: ❌  Naive (raw exception bubbling) vs ✅  Resilient (local recovery)\n');

  const results = [];

  if (runNaive) {
    const r = await runScenario('Naive ❌', './src/subagent-naive.js');
    results.push(r);
  }

  if (runResilient) {
    const r = await runScenario('Resilient ✅', './src/subagent-resilient.js');
    results.push(r);
  }

  for (const { label, metrics, events } of results) {
    console.log(`  ── ${label} ──\n`);

    const eventSummary = events.map(e =>
      `  Task #${e.taskId}: ${e.type} ${e.handled ? '✅' : '❌'}`
    ).join('\n');
    console.log(eventSummary);
    console.log();
  }

  if (results.length === 2) {
    console.log('  ── Side-by-Side Comparison ──\n');

    const [naive, resilient] = results;
    const rows = [
      {
        Metric: 'Total Tasks',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.TOTAL_TASKS]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.TOTAL_TASKS]),
      },
      {
        Metric: 'Coordinator Interventions',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS]),
      },
      {
        Metric: 'Local Recoveries',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.LOCAL_RECOVERIES]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.LOCAL_RECOVERIES]),
      },
      {
        Metric: 'Unrecovered Errors',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.UNRECOVERED_ERRORS]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.UNRECOVERED_ERRORS]),
      },
      {
        Metric: 'Error Recovery Rate',
        'Naive ❌': `${naive.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE]}%`,
        'Resilient ✅': `${resilient.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE]}%`,
      },
      {
        Metric: 'System Latency',
        'Naive ❌': `${naive.metrics[METRIC_NAMES.SYSTEM_LATENCY]}ms`,
        'Resilient ✅': `${resilient.metrics[METRIC_NAMES.SYSTEM_LATENCY]}ms`,
      },
      {
        Metric: 'Throughput (tasks/s)',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.THROUGHPUT]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.THROUGHPUT]),
      },
      {
        Metric: 'Memory (bytes)',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.MEMORY_CONSUMPTION]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.MEMORY_CONSUMPTION]),
      },
      {
        Metric: 'Input Tokens Consumed',
        'Naive ❌': String(naive.metrics[METRIC_NAMES.INPUT_TOKENS]),
        'Resilient ✅': String(resilient.metrics[METRIC_NAMES.INPUT_TOKENS]),
      },
    ];

    console.log(formatMetricTable(rows));
    console.log();

    const naiveInterventions = naive.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS];
    const resilientInterventions = resilient.metrics[METRIC_NAMES.COORDINATOR_INTERVENTIONS];
    const tokenSavings = naive.metrics[METRIC_NAMES.INPUT_TOKENS] - resilient.metrics[METRIC_NAMES.INPUT_TOKENS];
    const tokenSavingsPct = naive.metrics[METRIC_NAMES.INPUT_TOKENS] > 0
      ? Math.round((tokenSavings / naive.metrics[METRIC_NAMES.INPUT_TOKENS]) * 100)
      : 0;

    console.log('  📊  Key Takeaways:\n');
    console.log(`  🛡️  Naive: 0% local recovery — ALL errors become RAW exceptions for coordinator`);
    console.log(`  ✅  Resilient: ${resilient.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE]}% local recovery — transient errors handled autonomously`);
    console.log(`  🎯  Error recovery rate improved from ${naive.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE]}% → ${resilient.metrics[METRIC_NAMES.ERROR_RECOVERY_RATE]}%`);
    console.log(`  💡  Resilient may use more tokens due to retries, but provides structured results with full audit trails`);
    console.log();
  }

  if (results.length === 1) {
    const { label, metrics } = results[0];
    const rows = Object.entries(metrics).map(([k, v]) => ({
      Metric: k,
      Value: typeof v === 'number' ? String(v) : JSON.stringify(v),
    }));
    console.log(formatMetricTable(rows));
    console.log();
  }
}

main().catch(console.error);
