export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export const randomLatency = (min = 5, max = 30) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export const shouldFail = (probability = 0.35) =>
  Math.random() < probability;

export function formatMs(ms) {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function estimateInputTokens(contextLength) {
  const avgTokensPerChar = 0.25;
  return Math.round(contextLength * avgTokensPerChar);
}

export function formatMetricTable(rows) {
  const colWidths = {};
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      const len = String(v).length;
      if (!colWidths[k] || len > colWidths[k]) colWidths[k] = len;
      const headerLen = k.length;
      if (!colWidths[k] || headerLen > colWidths[k]) colWidths[k] = headerLen;
    }
  }

  const sep = (ch) => '+' + Object.values(colWidths).map(w => ch.repeat(w + 2)).join('+') + '+';
  const fmtRow = (obj) => '| ' + Object.entries(colWidths).map(([k, w]) =>
    String(obj[k] ?? '').padEnd(w)
  ).join(' | ') + ' |';

  const header = fmtRow(Object.fromEntries(Object.keys(colWidths).map(k => [k, k])));
  return [
    sep('-'),
    header,
    sep('='),
    ...rows.map(r => fmtRow(r)),
    sep('-'),
  ].join('\n');
}
