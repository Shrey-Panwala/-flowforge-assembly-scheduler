import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Validate payload utility
function validatePayload(payload) {
  const { numLines, numStations, processTimes, entryTimes, exitTimes, transferTimes } = payload || {};
  if (!Number.isInteger(numLines) || numLines < 1) return 'numLines must be a positive integer';
  if (!Number.isInteger(numStations) || numStations < 1) return 'numStations must be a positive integer';
  if (!Array.isArray(processTimes) || processTimes.length !== numLines) return 'processTimes must be an array of length numLines';
  if (!Array.isArray(entryTimes) || entryTimes.length !== numLines) return 'entryTimes must be an array of length numLines';
  if (!Array.isArray(exitTimes) || exitTimes.length !== numLines) return 'exitTimes must be an array of length numLines';
  for (let i = 0; i < numLines; i += 1) {
    if (!Array.isArray(processTimes[i]) || processTimes[i].length !== numStations) return `processTimes[${i}] must have length numStations`;
  }
  if (!Array.isArray(transferTimes) || transferTimes.length !== numLines) return 'transferTimes must be an array of length numLines (from line i to others)';
  for (let i = 0; i < numLines; i += 1) {
    if (!Array.isArray(transferTimes[i]) || transferTimes[i].length !== numLines) return `transferTimes[${i}] must be a matrix with numLines columns`;
  }
  return null;
}

// Generalized DP for k lines, n stations with full transfer matrix between lines for each station hop
function computeSchedule({ numLines, numStations, processTimes, entryTimes, exitTimes, transferTimes }) {
  // dp[line][station] = best time to finish station at (line, station)
  const dp = Array.from({ length: numLines }, () => Array(numStations).fill(Infinity));
  const parent = Array.from({ length: numLines }, () => Array(numStations).fill(-1));

  for (let i = 0; i < numLines; i += 1) {
    dp[i][0] = (entryTimes[i] || 0) + (processTimes[i][0] || 0);
    parent[i][0] = -1;
  }

  // Transition through stations
  for (let j = 1; j < numStations; j += 1) {
    for (let i = 0; i < numLines; i += 1) {
      let bestTime = Infinity;
      let bestPrev = -1;
      for (let p = 0; p < numLines; p += 1) {
        const transferCost = p === i ? 0 : (transferTimes[p]?.[i] ?? Infinity);
        const candidate = dp[p][j - 1] + transferCost + (processTimes[i][j] || 0);
        if (candidate < bestTime) {
          bestTime = candidate;
          bestPrev = p;
        }
      }
      dp[i][j] = bestTime;
      parent[i][j] = bestPrev;
    }
  }

  // Add exit times and choose best final line
  let bestFinal = Infinity;
  let bestLine = -1;
  const last = numStations - 1;
  for (let i = 0; i < numLines; i += 1) {
    const total = dp[i][last] + (exitTimes[i] || 0);
    if (total < bestFinal) {
      bestFinal = total;
      bestLine = i;
    }
  }

  // Reconstruct path
  const path = Array(numStations).fill(-1);
  let curLine = bestLine;
  for (let j = last; j >= 0; j -= 1) {
    path[j] = curLine;
    curLine = parent[curLine][j];
  }

  // Bottleneck stations: where incremental cost increase is highest along chosen path
  const cumulative = [];
  const increments = [];
  let running = (entryTimes[path[0]] || 0) + (processTimes[path[0]][0] || 0);
  cumulative.push(running);
  for (let j = 1; j < numStations; j += 1) {
    const prevLine = path[j - 1];
    const nextLine = path[j];
    const transferCost = prevLine === nextLine ? 0 : (transferTimes[prevLine]?.[nextLine] ?? 0);
    const inc = transferCost + (processTimes[nextLine][j] || 0);
    increments.push(inc);
    running += inc;
    cumulative.push(running);
  }
  // Add exit at the end for reporting
  const exitAdded = bestFinal - running;

  // Identify top 3 bottlenecks by increment size
  const bottlenecks = increments
    .map((inc, idx) => ({ station: idx + 1, line: path[idx + 1], increment: inc }))
    .sort((a, b) => b.increment - a.increment)
    .slice(0, 3);

  return {
    bestTime: bestFinal,
    bestFinalLine: bestLine,
    dp,
    parent,
    path,
    cumulative,
    increments,
    exitAdded,
    bottlenecks
  };
}

app.post('/compute-schedule', (req, res) => {
  const error = validatePayload(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const result = computeSchedule(req.body);
    return res.json(result);
  } catch (e) {
    return res.status(500).json({ error: 'Failed to compute schedule', details: String(e?.message || e) });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});


