#!/usr/bin/env python3
"""
Verifikasi otomatis konten Klinik UAS Alpro MIK:
1. Validasi JSON & aturan wajib (label Data Fiktif, atribusi sumber dosen, struktur opsi).
2. Eksekusi setiap python_code di modules.json & uas-tryout.json dengan python3 asli.
3. Hitung ulang seluruh jawaban Searching, Sorting, Knapsack, dan Minimum Cards secara independen.
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODULES_PATH = os.path.join(ROOT, "data", "modules.json")
TRYOUT_PATH = os.path.join(ROOT, "data", "uas-tryout.json")


def run_python_snippet(code: str) -> str:
    proc = subprocess.run(
        [sys.executable, "-c", code],
        capture_output=True,
        text=True,
        timeout=5,
    )
    if proc.returncode != 0:
        raise AssertionError(f"Python snippet failed:\n{code}\nStderr:\n{proc.stderr}")
    return proc.stdout.strip()


def binary_search_trace(arr, target):
    assert arr == sorted(arr), "Array must be sorted ascending"
    low, high = 0, len(arr) - 1
    steps = []
    found = -1
    while low <= high:
        mid = (low + high) // 2
        val = arr[mid]
        steps.append((low, high, mid, val))
        if val == target:
            found = mid
            break
        elif val < target:
            low = mid + 1
        else:
            high = mid - 1
    return steps, found


def linear_search_trace(arr, target):
    for idx, val in enumerate(arr):
        if val == target:
            return idx + 1, idx
    return len(arr), -1


def selection_sort_passes(arr):
    a = list(arr)
    passes = []
    for i in range(len(a) - 1):
        min_idx = i
        for j in range(i + 1, len(a)):
            if a[j] < a[min_idx]:
                min_idx = j
        a[i], a[min_idx] = a[min_idx], a[i]
        passes.append(list(a))
    return passes


def insertion_sort_passes(arr):
    a = list(arr)
    passes = []
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
        passes.append(list(a))
    return passes


def solve_knapsack(items, capacity):
    ranked = sorted(items, key=lambda x: (-round(x["value"] / x["weight"], 6), x["weight"]))
    rem = capacity
    greedy_val = 0
    for it in ranked:
        if it["weight"] <= rem:
            rem -= it["weight"]
            greedy_val += it["value"]

    n = len(items)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w_i = items[i - 1]["weight"]
        v_i = items[i - 1]["value"]
        for w in range(capacity + 1):
            dp[i][w] = dp[i - 1][w]
            if w_i <= w:
                dp[i][w] = max(dp[i][w], dp[i - 1][w - w_i] + v_i)
    return greedy_val, dp


def solve_min_cards(cards, target):
    rem = target
    greedy_cnt = 0
    for c in sorted(cards, reverse=True):
        if c <= rem:
            rem -= c
            greedy_cnt += 1
    assert rem == 0

    inf = 10**9
    n = len(cards)
    dp = [[inf] * (target + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        dp[i][0] = 0
    for i in range(1, n + 1):
        val = cards[i - 1]
        for s in range(target + 1):
            dp[i][s] = dp[i - 1][s]
            if val <= s:
                dp[i][s] = min(dp[i][s], dp[i - 1][s - val] + 1)
    return greedy_cnt, dp[n][target]


def verify_algo_spec(spec, item_id):
    algo = spec["algo"]
    if algo == "binarySearchFirstMid":
        steps, _ = binary_search_trace(spec["array"], spec["target"])
        _, _, mid, val = steps[0]
        assert mid == spec["expectedMid"] and val == spec["expectedMidVal"], f"{item_id}: {steps[0]}"
    elif algo == "binarySearchComparisons":
        steps, found = binary_search_trace(spec["array"], spec["target"])
        assert len(steps) == spec["expectedComparisons"], f"{item_id}: len={len(steps)}"
        assert found == spec["expectedFoundIndex"], f"{item_id}: found={found}"
    elif algo == "binaryAndLinearCompare":
        b_steps, _ = binary_search_trace(spec["array"], spec["target"])
        l_cnt, _ = linear_search_trace(spec["array"], spec["target"])
        assert len(b_steps) == spec["expectedBinaryComparisons"], f"{item_id}: b={len(b_steps)}"
        assert l_cnt == spec["expectedLinearComparisons"], f"{item_id}: l={l_cnt}"
    elif algo == "selectionSortPass":
        passes = selection_sort_passes(spec["array"])
        assert passes[spec["passIndex"]] == spec["expectedArray"], f"{item_id}: {passes}"
    elif algo == "selectionSortMultiPass":
        passes = selection_sort_passes(spec["array"])
        for idx, exp in enumerate(spec["expectedPasses"]):
            assert passes[idx] == exp, f"{item_id} pass {idx}: {passes[idx]} != {exp}"
    elif algo == "insertionSortPass":
        passes = insertion_sort_passes(spec["array"])
        assert passes[spec["passIndex"]] == spec["expectedArray"], f"{item_id}: {passes}"
    elif algo == "knapsack01":
        g_val, dp = solve_knapsack(spec["items"], spec["capacity"])
        assert g_val == spec["expectedGreedyValue"], f"{item_id}: greedy={g_val}"
        assert dp[-1][-1] == spec["expectedDpValue"], f"{item_id}: dp={dp[-1][-1]}"
    elif algo == "knapsackCell":
        _, dp = solve_knapsack(spec["items"], spec["capacity"])
        val = dp[spec["row"]][spec["col"]]
        assert val == spec["expectedCellValue"], f"{item_id}: cell={val}"
    elif algo == "minCards":
        g_cnt, dp_cnt = solve_min_cards(spec["cards"], spec["target"])
        assert g_cnt == spec["expectedGreedyCount"], f"{item_id}: g={g_cnt}"
        assert dp_cnt == spec["expectedDpCount"], f"{item_id}: dp={dp_cnt}"
    else:
        raise ValueError(f"Unknown verifyAlgo: {algo}")


def main():
    with open(MODULES_PATH, encoding="utf-8") as f:
        modules = json.load(f)
    with open(TRYOUT_PATH, encoding="utf-8") as f:
        tryout = json.load(f)

    assert "Fakhrurrifqi" in modules.get("sourceCredit", ""), "Missing source attribution"
    assert "Data Fiktif" in modules.get("sourceCredit", ""), "Missing Data Fiktif notice in modules"
    assert "Data Fiktif" in tryout.get("dataNotice", ""), "Missing Data Fiktif notice in tryout"
    assert len(tryout.get("questions", [])) == 4, "UAS tryout must have exactly 4 questions"

    checked_python = 0
    checked_algos = 0
    checked_questions = 0

    for pillar in modules["pillars"]:
        for drill in pillar["drills"]:
            checked_questions += 1
            if drill["kind"] == "mcq":
                assert 0 <= drill["correctIndex"] < len(drill["options"]), drill["id"]
            if drill["kind"] == "parsons":
                assert len(drill["blocks"]) == len(drill["initialOrder"]), drill["id"]
            if "python_code" in drill:
                out = run_python_snippet(drill["python_code"])
                assert out == drill["expected_output"], f"{drill['id']}: {out!r} != {drill['expected_output']!r}"
                checked_python += 1
            if "verifyAlgo" in drill:
                verify_algo_spec(drill["verifyAlgo"], drill["id"])
                checked_algos += 1

    for q in tryout["questions"]:
        for part in q["parts"]:
            checked_questions += 1
            assert 0 <= part["correctIndex"] < len(part["options"]), part["id"]
            if "python_code" in part:
                out = run_python_snippet(part["python_code"])
                assert out == part["expected_output"], f"{part['id']}: {out!r} != {part['expected_output']!r}"
                checked_python += 1
            if "verifyAlgo" in part:
                verify_algo_spec(part["verifyAlgo"], part["id"])
                checked_algos += 1

    print(
        f"PASS: {checked_questions} soal/drill tervalidasi, "
        f"{checked_python} skrip Python dieksekusi & cocok, "
        f"{checked_algos} kunci algoritma diverifikasi ulang."
    )


if __name__ == "__main__":
    main()
