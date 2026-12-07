/**
 * Pure, immutable algorithm engines for Searching, Sorting, and Algorithm Strategies.
 * Shared between browser simulators and Node.js automated verification tests.
 */

/**
 * Validate that an array is sorted in ascending order.
 * @param {number[]} arr
 * @returns {boolean}
 */
export function isSortedAscending(arr) {
  for (let i = 1; i < arr.length; i += 1) {
    if (arr[i] < arr[i - 1]) return false;
  }
  return true;
}

/**
 * Perform step-by-step Linear Search from left to right.
 * @param {number[]} arr
 * @param {number} target
 */
export function linearSearchSteps(arr, target) {
  const data = [...arr];
  const steps = [];
  let foundIndex = -1;

  for (let i = 0; i < data.length; i += 1) {
    const match = data[i] === target;
    steps.push({
      step: i + 1,
      index: i,
      value: data[i],
      match,
      explanation: match
        ? `Indeks ${i} bernilai ${data[i]} = ${target}. Data ditemukan di langkah ke-${i + 1}!`
        : `Indeks ${i} bernilai ${data[i]} ≠ ${target}. Lanjut ke indeks berikutnya.`
    });
    if (match) {
      foundIndex = i;
      break;
    }
  }

  return {
    initial: data,
    target,
    steps,
    foundIndex,
    comparisons: steps.length
  };
}

/**
 * Perform step-by-step Binary Search on an ascending-sorted array.
 * Uses mid = Math.floor((low + high) / 2), matching Python's (low + high) // 2.
 * @param {number[]} arr
 * @param {number} target
 */
export function binarySearchSteps(arr, target) {
  const data = [...arr];
  if (!isSortedAscending(data)) {
    throw new Error('Binary Search membutuhkan data yang sudah terurut naik.');
  }

  const steps = [];
  let low = 0;
  let high = data.length - 1;
  let foundIndex = -1;
  let stepNum = 0;

  while (low <= high) {
    stepNum += 1;
    const mid = Math.floor((low + high) / 2);
    const midValue = data[mid];

    if (midValue === target) {
      steps.push({
        step: stepNum,
        low,
        high,
        mid,
        midValue,
        comparison: 'equal',
        nextAction: `Cocok! Target ${target} ditemukan pada indeks ${mid}.`,
        explanation: `low=${low}, high=${high} → mid=(${low}+${high})//2=${mid} (nilai ${midValue}). Sama dengan ${target}, ketemu!`
      });
      foundIndex = mid;
      break;
    }

    if (midValue < target) {
      const nextLow = mid + 1;
      steps.push({
        step: stepNum,
        low,
        high,
        mid,
        midValue,
        comparison: 'less',
        nextAction: nextLow > high
          ? `Cari di kanan: low menjadi ${nextLow} > high (${high}) → berhenti, tidak ditemukan.`
          : `Karena ${midValue} < ${target}, buang kiri: low = ${mid} + 1 = ${nextLow}.`,
        explanation: `low=${low}, high=${high} → mid=${mid} (nilai ${midValue} < ${target}). Geser low ke ${nextLow}.`
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      steps.push({
        step: stepNum,
        low,
        high,
        mid,
        midValue,
        comparison: 'greater',
        nextAction: low > nextHigh
          ? `Cari di kiri: high menjadi ${nextHigh} < low (${low}) → berhenti, tidak ditemukan.`
          : `Karena ${midValue} > ${target}, buang kanan: high = ${mid} - 1 = ${nextHigh}.`,
        explanation: `low=${low}, high=${high} → mid=${mid} (nilai ${midValue} > ${target}). Geser high ke ${nextHigh}.`
      });
      high = nextHigh;
    }
  }

  return {
    initial: data,
    target,
    steps,
    foundIndex,
    comparisons: steps.length
  };
}

/**
 * Perform Selection Sort (ascending) and record every pass for UAS tracing.
 * @param {number[]} arr
 */
export function selectionSortSteps(arr) {
  const data = [...arr];
  const initial = [...arr];
  const passes = [];

  for (let i = 0; i < data.length - 1; i += 1) {
    let minIndex = i;
    for (let j = i + 1; j < data.length; j += 1) {
      if (data[j] < data[minIndex]) {
        minIndex = j;
      }
    }
    const minValue = data[minIndex];
    const originalAtI = data[i];
    const swapped = minIndex !== i;
    if (swapped) {
      const temp = data[i];
      data[i] = data[minIndex];
      data[minIndex] = temp;
    }
    passes.push({
      pass: i + 1,
      minIndex,
      minValue,
      swappedWith: i,
      swapped,
      arrayAfter: [...data],
      explanation: swapped
        ? `Pass ${i + 1}: nilai terkecil dari sisa kanan adalah ${minValue} (indeks ${minIndex}), ditukar dengan indeks ${i} (${originalAtI}).`
        : `Pass ${i + 1}: nilai indeks ${i} (${originalAtI}) sudah paling kecil di sisa kanan, tidak perlu ditukar.`
    });
  }

  return {
    initial,
    passes,
    sorted: [...data]
  };
}

/**
 * Perform Insertion Sort (ascending) and record every pass (starting at index 1).
 * @param {number[]} arr
 */
export function insertionSortSteps(arr) {
  const data = [...arr];
  const initial = [...arr];
  const passes = [];

  for (let i = 1; i < data.length; i += 1) {
    const key = data[i];
    let j = i - 1;
    let shiftedCount = 0;
    while (j >= 0 && data[j] > key) {
      data[j + 1] = data[j];
      j -= 1;
      shiftedCount += 1;
    }
    const insertedAt = j + 1;
    data[insertedAt] = key;

    passes.push({
      pass: i,
      key,
      insertedAt,
      shiftedCount,
      arrayAfter: [...data],
      explanation: shiftedCount > 0
        ? `Pass ${i}: ambil key=${key} (indeks ${i}), geser ${shiftedCount} elemen lebih besar ke kanan, sisipkan di indeks ${insertedAt}.`
        : `Pass ${i}: ambil key=${key} (indeks ${i}), sudah ≥ elemen kirinya, tetap di indeks ${insertedAt}.`
    });
  }

  return {
    initial,
    passes,
    sorted: [...data]
  };
}

/**
 * Perform Bubble Sort (ascending) and record every pass.
 * @param {number[]} arr
 */
export function bubbleSortSteps(arr) {
  const data = [...arr];
  const initial = [...arr];
  const passes = [];

  for (let i = 0; i < data.length - 1; i += 1) {
    let swaps = 0;
    for (let j = 0; j < data.length - 1 - i; j += 1) {
      if (data[j] > data[j + 1]) {
        const temp = data[j];
        data[j] = data[j + 1];
        data[j + 1] = temp;
        swaps += 1;
      }
    }
    passes.push({
      pass: i + 1,
      swaps,
      arrayAfter: [...data],
      explanation: swaps > 0
        ? `Pass ${i + 1}: lakukan ${swaps} pertukaran bersebelahan; elemen terbesar di bagian belum terurut mengapung ke indeks ${data.length - 1 - i}.`
        : `Pass ${i + 1}: 0 pertukaran (data sudah terurut sempurna, proses bisa berhenti).`
    });
    if (swaps === 0) break;
  }

  return {
    initial,
    passes,
    sorted: [...data]
  };
}

/**
 * Perform Merge Sort (ascending) and record divide/merge steps.
 * @param {number[]} arr
 */
export function mergeSortSteps(arr) {
  const initial = [...arr];
  const steps = [];

  function merge(left, right) {
    const merged = [];
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
      if (left[i] <= right[j]) {
        merged.push(left[i]);
        i += 1;
      } else {
        merged.push(right[j]);
        j += 1;
      }
    }
    while (i < left.length) {
      merged.push(left[i]);
      i += 1;
    }
    while (j < right.length) {
      merged.push(right[j]);
      j += 1;
    }
    steps.push({
      type: 'merge',
      left: [...left],
      right: [...right],
      result: [...merged],
      explanation: `Combine (Merge): gabungkan [${left.join(', ')}] dan [${right.join(', ')}] secara terurut → [${merged.join(', ')}].`
    });
    return merged;
  }

  function sort(sub) {
    if (sub.length <= 1) return [...sub];
    const mid = Math.floor(sub.length / 2);
    const leftSlice = sub.slice(0, mid);
    const rightSlice = sub.slice(mid);
    steps.push({
      type: 'divide',
      left: [...leftSlice],
      right: [...rightSlice],
      result: [...sub],
      explanation: `Divide: pecah [${sub.join(', ')}] menjadi kiri [${leftSlice.join(', ')}] dan kanan [${rightSlice.join(', ')}].`
    });
    const sortedLeft = sort(leftSlice);
    const sortedRight = sort(rightSlice);
    return merge(sortedLeft, sortedRight);
  }

  const sorted = sort(initial);
  return { initial, steps, sorted };
}

/**
 * Solve 0/1 Knapsack using Brute Force, Greedy (value/weight ratio), and Dynamic Programming.
 * @param {{id: string, label: string, weight: number, value: number}[]} items
 * @param {number} capacity
 */
export function solveKnapsack01(items, capacity) {
  const n = items.length;

  // 1. Brute Force: enumerate all 2^n subsets
  const subsets = [];
  let bestBF = { subsetIds: [], weight: 0, value: 0, valid: true };
  const totalMasks = 1 << n;
  for (let mask = 0; mask < totalMasks; mask += 1) {
    const subsetIds = [];
    let weight = 0;
    let value = 0;
    for (let i = 0; i < n; i += 1) {
      if ((mask & (1 << i)) !== 0) {
        subsetIds.push(items[i].id);
        weight += items[i].weight;
        value += items[i].value;
      }
    }
    const valid = weight <= capacity;
    subsets.push({ subsetIds, weight, value, valid });
    if (valid && value > bestBF.value) {
      bestBF = { subsetIds, weight, value, valid: true };
    }
  }

  // 2. Greedy by value/weight ratio descending
  const ranked = [...items]
    .map((item) => ({
      ...item,
      ratio: Number((item.value / item.weight).toFixed(2))
    }))
    .sort((a, b) => b.ratio - a.ratio || a.weight - b.weight);

  let remaining = capacity;
  const greedySteps = [];
  const greedyChosenIds = [];
  let greedyWeight = 0;
  let greedyValue = 0;

  for (const item of ranked) {
    if (item.weight <= remaining) {
      remaining -= item.weight;
      greedyChosenIds.push(item.id);
      greedyWeight += item.weight;
      greedyValue += item.value;
      greedySteps.push({
        id: item.id,
        ratio: item.ratio,
        weight: item.weight,
        value: item.value,
        accepted: true,
        remainingAfter: remaining,
        note: `Pilih ${item.id} (rasio ${item.ratio}, waktu ${item.weight}, poin ${item.value}) → sisa ${remaining}.`
      });
    } else {
      greedySteps.push({
        id: item.id,
        ratio: item.ratio,
        weight: item.weight,
        value: item.value,
        accepted: false,
        remainingAfter: remaining,
        note: `Lewati ${item.id} (butuh ${item.weight}, sisa hanya ${remaining}).`
      });
    }
  }

  // 3. Dynamic Programming 2D table dp[i][w]
  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));
  const cellMeta = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(null));

  for (let i = 0; i <= n; i += 1) {
    for (let w = 0; w <= capacity; w += 1) {
      if (i === 0 || w === 0) {
        cellMeta[i][w] = {
          i,
          w,
          value: 0,
          formula: i === 0 ? 'Basis: belum ada item → 0' : 'Basis: kapasitas 0 → 0'
        };
      } else {
        const item = items[i - 1];
        const skipVal = dp[i - 1][w];
        if (item.weight > w) {
          dp[i][w] = skipVal;
          cellMeta[i][w] = {
            i,
            w,
            value: skipVal,
            tookItem: false,
            formula: `${item.id} butuh ${item.weight} > batas ${w}, salin atas DP[${i - 1}][${w}] = ${skipVal}`
          };
        } else {
          const takeVal = dp[i - 1][w - item.weight] + item.value;
          const best = Math.max(skipVal, takeVal);
          dp[i][w] = best;
          const tookItem = takeVal > skipVal;
          cellMeta[i][w] = {
            i,
            w,
            value: best,
            tookItem,
            formula: `max(tidak ambil: ${skipVal}, ambil ${item.id}: DP[${i - 1}][${w - item.weight}]+${item.value} = ${dp[i - 1][w - item.weight]}+${item.value} = ${takeVal}) = ${best}`
          };
        }
      }
    }
  }

  // Backtrack optimal DP items
  const dpChosenIds = [];
  const pathCells = [];
  let remW = capacity;
  for (let i = n; i >= 1; i -= 1) {
    pathCells.push({ i, w: remW });
    const item = items[i - 1];
    if (remW >= item.weight && dp[i][remW] === dp[i - 1][remW - item.weight] + item.value && dp[i][remW] !== dp[i - 1][remW]) {
      dpChosenIds.push(item.id);
      remW -= item.weight;
    }
  }
  pathCells.push({ i: 0, w: remW });
  dpChosenIds.reverse();

  return {
    capacity,
    bruteForce: {
      subsets,
      optimal: bestBF
    },
    greedyByRatio: {
      ranked,
      steps: greedySteps,
      chosenIds: greedyChosenIds,
      weight: greedyWeight,
      value: greedyValue,
      isOptimal: greedyValue === dp[n][capacity]
    },
    dp: {
      table: dp,
      cellMeta,
      optimalValue: dp[n][capacity],
      chosenIds: dpChosenIds,
      pathCells
    }
  };
}

/**
 * Solve unbounded Coin Change using Greedy (largest coin first) vs Dynamic Programming.
 * @param {number[]} coins
 * @param {number} target
 */
export function solveCoinChange(coins, target) {
  const sortedDesc = [...coins].sort((a, b) => b - a);
  let rem = target;
  const greedyUsed = [];
  for (const c of sortedDesc) {
    while (rem >= c) {
      greedyUsed.push(c);
      rem -= c;
    }
  }

  const INF = Number.MAX_SAFE_INTEGER;
  const dp = Array(target + 1).fill(INF);
  const choice = Array(target + 1).fill(null);
  dp[0] = 0;

  for (let x = 1; x <= target; x += 1) {
    for (const c of coins) {
      if (c <= x && dp[x - c] !== INF && dp[x - c] + 1 < dp[x]) {
        dp[x] = dp[x - c] + 1;
        choice[x] = c;
      }
    }
  }

  const dpUsed = [];
  if (dp[target] !== INF) {
    let cur = target;
    while (cur > 0 && choice[cur] !== null) {
      dpUsed.push(choice[cur]);
      cur -= choice[cur];
    }
  }

  return {
    target,
    greedy: {
      used: greedyUsed,
      count: rem === 0 ? greedyUsed.length : null,
      exact: rem === 0,
      isOptimal: rem === 0 && greedyUsed.length === dp[target]
    },
    dp: {
      table: dp,
      minCoins: dp[target] === INF ? null : dp[target],
      used: dpUsed
    }
  };
}

/**
 * Solve 0/1 Minimum Card Challenge (each card used at most once) with Greedy vs DP.
 * @param {number[]} cards
 * @param {number} target
 */
export function solveMinimumCards(cards, target) {
  const sortedDesc = [...cards].sort((a, b) => b - a);
  let rem = target;
  const greedyUsed = [];
  for (const c of sortedDesc) {
    if (c <= rem) {
      greedyUsed.push(c);
      rem -= c;
    }
  }

  const INF = Number.MAX_SAFE_INTEGER;
  const n = cards.length;
  const dp = Array.from({ length: n + 1 }, () => Array(target + 1).fill(INF));
  for (let i = 0; i <= n; i += 1) dp[i][0] = 0;

  for (let i = 1; i <= n; i += 1) {
    const val = cards[i - 1];
    for (let s = 0; s <= target; s += 1) {
      dp[i][s] = dp[i - 1][s];
      if (val <= s && dp[i - 1][s - val] !== INF) {
        dp[i][s] = Math.min(dp[i][s], dp[i - 1][s - val] + 1);
      }
    }
  }

  const dpUsed = [];
  let s = target;
  if (dp[n][target] !== INF) {
    for (let i = n; i >= 1 && s > 0; i -= 1) {
      const val = cards[i - 1];
      if (val <= s && dp[i - 1][s - val] !== INF && dp[i][s] === dp[i - 1][s - val] + 1) {
        dpUsed.push(val);
        s -= val;
      }
    }
    dpUsed.reverse();
  }

  return {
    target,
    greedy: {
      used: greedyUsed,
      exact: rem === 0,
      count: rem === 0 ? greedyUsed.length : null,
      isOptimal: rem === 0 && greedyUsed.length === dp[n][target]
    },
    dp: {
      minCards: dp[n][target] === INF ? null : dp[n][target],
      used: dpUsed
    }
  };
}

/**
 * Solve Job Sequencing with Deadlines using Greedy (highest profit first, latest free slot).
 * @param {{id: string, label: string, profit: number, deadline: number}[]} jobs
 */
export function solveJobSequencing(jobs) {
  const maxDeadline = jobs.reduce((m, j) => Math.max(m, j.deadline), 0);
  const sorted = [...jobs].sort((a, b) => b.profit - a.profit);
  const slots = Array(maxDeadline).fill(null);
  const steps = [];
  let totalProfit = 0;

  for (const job of sorted) {
    let placedSlot = -1;
    for (let s = Math.min(maxDeadline, job.deadline) - 1; s >= 0; s -= 1) {
      if (slots[s] === null) {
        slots[s] = job.id;
        placedSlot = s;
        totalProfit += job.profit;
        break;
      }
    }
    steps.push({
      jobId: job.id,
      profit: job.profit,
      deadline: job.deadline,
      placedSlot,
      slotsSnapshot: [...slots],
      note: placedSlot >= 0
        ? `Jadwalkan ${job.id} (profit ${job.profit}, deadline hari ke-${job.deadline}) di Slot ${placedSlot + 1}.`
        : `Lewati ${job.id} (profit ${job.profit}, deadline hari ke-${job.deadline}) karena slot ≤ ${job.deadline} sudah penuh.`
    });
  }

  return {
    maxDeadline,
    sortedByProfit: sorted,
    steps,
    schedule: slots,
    totalProfit
  };
}
