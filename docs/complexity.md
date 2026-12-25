# 🧮 Complexity Assertions

For exercises with `evaluate_complexity = 1`, a helper library (`_helpers.js`) is injected into the sandboxed VM before the test cases run. It lets test cases **empirically verify** that a student's solution actually has the declared time complexity, instead of only checking correctness — catching, for example, a "binary search" that's secretly O(n).

The core idea: the student's function is called on inputs of growing size (default scale ×10), while a `Proxy` counts how many times the algorithm touches the data structure (array indices, tree fields, graph/matrix cells). The observed growth ratio between consecutive sizes is then compared — with a ±55% tolerance — against the ratio expected for the declared complexity class.

**Supported complexity classes** (`classKey`): `O(1)`, `O(log n)` (`LOGN`), `O(n)` (`N`), `O(n log n)` (`NLOGN`), `O(n^2)` (`N2`), `O(V+E)` (`V_E`).

**Available assertions**, one per data structure:

| Function | Use for | `generator(n)` returns |
|---|---|---|
| `assertArrayComplexity(fn, classKey, generator, sizes?)` | array-based algorithms | an array of length ≈ n |
| `assertTreeComplexity(fn, classKey, generator, sizes?)` | binary trees (`{val, sx, dx}`) | the root of a tree with ≈ n nodes |
| `assertGraphComplexity(fn, classKey, generator, sizes?)` | adjacency-list graphs | `G`, an array of n adjacency arrays |
| `assertMatrixComplexity(fn, classKey, generator, sizes)` | 2D matrices | an n×n (or n×m) array of arrays |

All four throw an `Error` with a detailed pass/fail breakdown per size if the growth doesn't match — that error becomes the failed test case's message, shown to the student in the workspace.

**Example test case** (checking that a search is truly `O(log n)`):

```js
assertArrayComplexity(
    (arr) => binarySearch(arr, arr[Math.floor(arr.length / 2)]),
    "O(log n)",
    (n) => Array.from({ length: n }, (_, i) => i) // sorted array generator
);
```

`sizes` defaults to `[100, 1000, 10000, 100000]` for arrays/graphs and `[50, 500, 5000, 50000]` for trees (matrices require it explicitly) — override it only if the default range is impractical for the exercise (e.g. a very slow O(n²) reference generator).

**Forbidding native methods:** call `avoidNative__()` in a test case to reject solutions that rely on built-ins like `sort`, `map`, `filter`, `indexOf`, `includes`, etc. (full default list in `_helpers.js`), useful for "implement it from scratch" exercises (sorting, searching). Pass a custom array to override the default forbidden-methods list. Detection is AST-based (via `acorn`) on the student's submitted code, done by the executor before the VM runs — omit this call entirely for exercises that legitimately require native structures (e.g. `Map`/`Set` for a hash-table exercise).
