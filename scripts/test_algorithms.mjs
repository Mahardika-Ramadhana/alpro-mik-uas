import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSortedAscending,
  linearSearchSteps,
  binarySearchSteps,
  selectionSortSteps,
  insertionSortSteps,
  bubbleSortSteps,
  mergeSortSteps,
  solveKnapsack01,
  solveCoinChange,
  solveMinimumCards,
  solveJobSequencing
} from '../js/algorithms.js';

test('linearSearchSteps finds existing and missing targets without mutating input', () => {
  const input = [40, 10, 30, 20];
  const res = linearSearchSteps(input, 30);
  assert.equal(res.foundIndex, 2);
  assert.equal(res.comparisons, 3);
  assert.deepEqual(input, [40, 10, 30, 20]);

  const missing = linearSearchSteps(input, 99);
  assert.equal(missing.foundIndex, -1);
  assert.equal(missing.comparisons, 4);
});

test('binarySearchSteps matches Python floor-midpoint and rejects unsorted input', () => {
  const rm = [104, 112, 119, 125, 138, 144, 151, 160, 175];
  const res = binarySearchSteps(rm, 160);
  assert.equal(res.steps[0].mid, 4);
  assert.equal(res.steps[0].midValue, 138);
  assert.equal(res.foundIndex, 7);
  assert.equal(res.comparisons, 3);

  const notFound = binarySearchSteps(rm, 140);
  assert.equal(notFound.foundIndex, -1);
  assert.equal(notFound.comparisons, 3);

  assert.equal(isSortedAscending([1, 2, 2, 3]), true);
  assert.equal(isSortedAscending([3, 1, 2]), false);
  assert.throws(() => binarySearchSteps([3, 1, 2], 1), /terurut/);
});

test('sorting algorithms preserve immutability and produce exact UAS passes', () => {
  const input = [7, 3, 9, 2, 5];

  const sel = selectionSortSteps(input);
  assert.deepEqual(input, [7, 3, 9, 2, 5]);
  assert.deepEqual(sel.passes[0].arrayAfter, [2, 3, 9, 7, 5]);
  assert.deepEqual(sel.passes[1].arrayAfter, [2, 3, 9, 7, 5]);
  assert.deepEqual(sel.sorted, [2, 3, 5, 7, 9]);

  const ins = insertionSortSteps(input);
  assert.deepEqual(ins.passes[0].arrayAfter, [3, 7, 9, 2, 5]);
  assert.deepEqual(ins.passes[2].arrayAfter, [2, 3, 7, 9, 5]);
  assert.deepEqual(ins.sorted, [2, 3, 5, 7, 9]);

  const bub = bubbleSortSteps(input);
  assert.deepEqual(bub.passes[0].arrayAfter, [3, 7, 2, 5, 9]);
  assert.deepEqual(bub.sorted, [2, 3, 5, 7, 9]);

  const mrg = mergeSortSteps(input);
  assert.deepEqual(mrg.sorted, [2, 3, 5, 7, 9]);
  assert.ok(mrg.steps.some((s) => s.type === 'divide'));
  assert.ok(mrg.steps.some((s) => s.type === 'merge'));
});

test('sorting handles empty and single-element arrays cleanly', () => {
  assert.deepEqual(selectionSortSteps([]).sorted, []);
  assert.deepEqual(insertionSortSteps([42]).sorted, [42]);
  assert.deepEqual(bubbleSortSteps([1, 2, 3]).passes.length, 1);
});

test('solveKnapsack01 matches PPT 4 Audit RME (Greedy 7 vs DP 8) and Tryout Q3 (Greedy 13 vs DP 14)', () => {
  const rmeItems = [
    { id: 'C', label: 'Poli C', weight: 2, value: 3 },
    { id: 'B', label: 'Poli B', weight: 3, value: 4 },
    { id: 'A', label: 'Poli A', weight: 4, value: 5 }
  ];
  const rme = solveKnapsack01(rmeItems, 6);
  assert.equal(rme.greedyByRatio.value, 7);
  assert.equal(rme.greedyByRatio.isOptimal, false);
  assert.equal(rme.bruteForce.optimal.value, 8);
  assert.equal(rme.dp.optimalValue, 8);
  assert.deepEqual(rme.dp.chosenIds, ['C', 'A']);

  const q3Items = [
    { id: 'P', label: 'Poli P', weight: 3, value: 6 },
    { id: 'Q', label: 'Poli Q', weight: 4, value: 7 },
    { id: 'R', label: 'Poli R', weight: 4, value: 7 }
  ];
  const q3 = solveKnapsack01(q3Items, 8);
  assert.equal(q3.greedyByRatio.value, 13);
  assert.equal(q3.dp.optimalValue, 14);
  assert.deepEqual(q3.dp.chosenIds, ['Q', 'R']);
});

test('solveCoinChange and solveMinimumCards match PPT 4 and PPT 14 exact values', () => {
  const coins = solveCoinChange([1, 3, 4], 6);
  assert.equal(coins.greedy.count, 3);
  assert.equal(coins.greedy.isOptimal, false);
  assert.equal(coins.dp.minCoins, 2);

  const fase3 = solveMinimumCards([1, 3, 4, 6, 8, 9], 14);
  assert.equal(fase3.greedy.count, 3);
  assert.equal(fase3.dp.minCards, 2);

  const fase5 = solveMinimumCards([1, 2, 4, 5, 7, 8, 9], 20);
  assert.equal(fase5.greedy.count, 4);
  assert.equal(fase5.dp.minCards, 3);
});

test('solveJobSequencing matches PPT 4 Job Sequencing (J2 -> J1, profit 157)', () => {
  const jobs = [
    { id: 'J1', label: 'Laporan bulanan', profit: 110, deadline: 2 },
    { id: 'J2', label: 'Rekap harian', profit: 47, deadline: 1 },
    { id: 'J3', label: 'Presentasi mutu', profit: 25, deadline: 2 },
    { id: 'J4', label: 'Update katalog', profit: 20, deadline: 1 }
  ];
  const res = solveJobSequencing(jobs);
  assert.deepEqual(res.schedule, ['J2', 'J1']);
  assert.equal(res.totalProfit, 157);
});
