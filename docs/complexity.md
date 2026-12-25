# 🧮 Complexity Assertions

For exercises with `evaluate_complexity = 1`, a helper library is added to the sandbox before the test cases run. It lets a test case check **how the cost of a solution grows**, not only whether its result is correct. For example, it catches a "binary search" that is actually O(n).

- [How it works](#how-it-works)
- [Writing a test case](#writing-a-test-case)
- [Complexity classes](#complexity-classes)
- [Function reference](#function-reference)
  - [`assertArrayComplexity`](#assertarraycomplexity)
  - [`assertTreeComplexity`](#asserttreecomplexity)
  - [`assertGraphComplexity`](#assertgraphcomplexity)
  - [`assertMatrixComplexity`](#assertmatrixcomplexity)
  - [`avoidNative__`](#avoidnative__)
- [Reading a failure](#reading-a-failure)
- [Limits](#limits)
- [Source files](#source-files)

## How it works

1. The assertion calls `generator(n)` to build an input for each size in `sizes`.
2. The input is wrapped in a `Proxy` that counts accesses to the data: array indices, tree fields, graph or matrix cells.
3. The student's function runs once per size, and the number of accesses is recorded.
4. For each pair of consecutive sizes, the observed growth is compared with the growth expected for the declared class:

```text
observed = accesses(n1) / accesses(n0)
expected = f(n1) / f(n0)

pass if   0.45 × expected  ≤  observed  ≤  1.55 × expected
```

For example, going from n = 1,000 to n = 10,000, the number of accesses should grow by about 10× for O(n), 100× for O(n²), and only 1.33× for O(log n).

The assertion counts accesses instead of measuring time, so the result does not depend on how fast or busy the server is.

## Writing a test case

1. In the exercise editor, choose the programming type and enable the complexity evaluation checkbox. Without it, the functions on this page are not defined and the test case fails.
2. Add a test case that calls one of the assertions. The student's functions are available by name.
3. Keep separate test cases for correctness: the assertions ignore the value returned by the function.

A complete set of test cases for a "write a binary search" exercise:

```js
// Test case 1: correctness
assert.equal(binarySearch([1, 3, 5, 7], 5), 2);
assert.equal(binarySearch([1, 3, 5, 7], 4), -1);
```

```js
// Test case 2: complexity
assertArrayComplexity(
    (arr) => binarySearch(arr, -1),
    "O(log n)",
    (n) => Array.from({ length: n }, (_, i) => i)
);
```

```js
// Test case 3: no built-in search methods
avoidNative__();
```

Each test case runs in its own context, so a generator defined in one is not visible in the others.

## Complexity classes

| `classKey` | Alias | Expected growth when n grows 10× |
|---|---|---|
| `"O(1)"` | – | 1× |
| `"O(log n)"` | `"LOGN"` | 1.25× to 1.5× with the default array sizes |
| `"O(n)"` | `"N"` | 10× |
| `"O(n log n)"` | `"NLOGN"` | 12.5× to 15× with the default array sizes |
| `"O(n^2)"` | `"N2"` | 100× |
| `"O(V+E)"` | `"V_E"` | 10× |

- Any other value throws `Classe di complessità non riconosciuta`.
- `O(log n)` has one more rule: the count must increase at every size, which excludes constant-time solutions.
- `O(V+E)` is treated as linear in n, so the generator must build **sparse** graphs, where the number of edges is proportional to the number of vertices.

## Function reference

| Function | Input | Default `sizes` |
|---|---|---|
| `assertArrayComplexity(fn, classKey, generator, sizes?)` | array | `[100, 1000, 10000, 100000]` |
| `assertTreeComplexity(fn, classKey, generator, sizes?)` | binary tree `{ val, sx, dx }` | `[50, 500, 5000, 50000]` |
| `assertGraphComplexity(fn, classKey, generator, sizes?)` | adjacency lists | `[100, 1000, 10000]` |
| `assertMatrixComplexity(fn, classKey, generator, sizes)` | array of arrays | none, required |
| `avoidNative__(forbidden?)` | – | – |

The four `assert…Complexity` functions share the same parameters:

| Parameter | Description |
|---|---|
| `fn` | Function to test. It receives the wrapped input as its only argument; use an arrow function to pass other arguments. |
| `classKey` | One of the [complexity classes](#complexity-classes). |
| `generator` | Function that receives `n` and returns an input of that size. |
| `sizes` | Increasing input sizes, at least two. Keep a 10× step, because closer sizes make the classes harder to tell apart. |

They return nothing when the check passes and throw an `Error` when it fails.

### `assertArrayComplexity`

Counts every read and write of an array element. Reading `length` is not counted.

**Linear: sum of the elements**

```js
assertArrayComplexity(
    sum,
    "O(n)",
    (n) => Array.from({ length: n }, (_, i) => i)
);
```

**Linearithmic: merge sort**, on arrays in reverse order

```js
assertArrayComplexity(
    mergeSort,
    "O(n log n)",
    (n) => Array.from({ length: n }, (_, i) => n - i)
);
```

**Quadratic: bubble sort**, with smaller sizes, because 100,000 elements would need billions of operations

```js
assertArrayComplexity(
    bubbleSort,
    "O(n^2)",
    (n) => Array.from({ length: n }, (_, i) => n - i),
    [10, 100, 1000]
);
```

Only the array passed to `fn` is wrapped. Work done on a copy or on another structure is not counted.

### `assertTreeComplexity`

Counts every read of `val`, `sx` and `dx`. Child nodes are wrapped too, so the whole visit is measured. Writes are not counted.

Both examples use a balanced tree. Repeat the generator in each test case:

```js
function balanced(n) {
    const build = (lo, hi) => {
        if (lo > hi) return null;
        const mid = (lo + hi) >> 1;
        return { val: mid, sx: build(lo, mid - 1), dx: build(mid + 1, hi) };
    };
    return build(0, n - 1);
}
```

**Logarithmic: search in a balanced binary search tree**

```js
assertTreeComplexity((root) => search(root, -1), "O(log n)", balanced);
```

**Linear: count the nodes**

```js
assertTreeComplexity(countNodes, "O(n)", balanced);
```

Avoid generators that build a chain of nodes: with 50,000 levels, a correct recursive solution can overflow the stack.

### `assertGraphComplexity`

The graph is an array where `G[i]` is the list of the neighbours of vertex `i`. Counts every read of `G[i]` (visiting a vertex) and `G[i][j]` (following an edge). Writes are not counted.

**Breadth-first search from vertex 0**, on a ring where each vertex has two neighbours

```js
assertGraphComplexity(
    (G) => bfs(G, 0),
    "O(V+E)",
    (n) => Array.from({ length: n }, (_, i) => [(i + 1) % n, (i + n - 1) % n])
);
```

The graph must be connected. Otherwise the visit stops early and the count does not grow with n.

### `assertMatrixComplexity`

Counts reads and writes of both rows (`M[i]`) and cells (`M[i][j]`). `sizes` is required.

`n` is the value passed to the generator, not the number of cells. Visiting every cell of an n×n matrix is therefore `O(n^2)`.

**Quadratic: sum of all the cells**

```js
assertMatrixComplexity(
    matrixSum,
    "O(n^2)",
    (n) => Array.from({ length: n }, () => new Array(n).fill(1)),
    [10, 100, 1000]
);
```

**Linear: sum of the diagonal**

```js
assertMatrixComplexity(
    trace,
    "O(n)",
    (n) => Array.from({ length: n }, () => new Array(n).fill(1)),
    [10, 100, 1000]
);
```

### `avoidNative__`

Rejects solutions that call forbidden methods. Use it for "implement it from scratch" exercises, such as sorting and searching, and leave it out when built-in structures are allowed.

**Default list**

```js
avoidNative__();
```

This forbids `sort`, `indexOf`, `lastIndexOf`, `includes`, `find`, `findIndex`, `findLast`, `findLastIndex`, `some`, `every`, `map`, `filter`, `reduce`, `reduceRight`, `flat`, `flatMap`, `fill`, `copyWithin`, `reverse`, `splice`, `toSorted`, `toReversed` and `toSpliced`.

**Custom list**, which replaces the default one

```js
avoidNative__(["max", "min", "sort"]); // Math.max, Math.min and any .sort()
```

The student's code (compiled to JavaScript first, for TypeScript exercises) is parsed with `acorn` before it runs, and the names of all the methods it calls are collected. This has some consequences:

- `arr.sort()`, `arr["sort"]()` and `arr?.sort()` are all detected.
- Only the name matters: a method called `find` in a class written by the student is rejected too.
- A method that is not called directly is not detected, for example `const s = arr.sort; s.call(arr)`.

## Reading a failure

The error message becomes the result of the failed test case, shown to the student. This is a linear search tested as `O(log n)`:

```text
Verifica complessità FALLITA (attesa: O(log n)):
  ✗ n=1000 | rapporto operazioni: 10.00× (atteso ≈ 1.50×)
  ✗ n=10000 | rapporto operazioni: 10.00× (atteso ≈ 1.33×)
  ✗ n=100000 | rapporto operazioni: 10.00× (atteso ≈ 1.25×)
```

The accesses grow 10× at each step, exactly like n, so the solution is linear.

`zero operazioni registrate al passo precedente` means that the function never accessed the wrapped input at the previous size.

## Limits

- **Close classes are not separated.** An O(n) solution also passes as `O(n log n)`, and an O(log n) solution also passes as `O(1)`. The check reliably separates logarithmic, linear and quadratic growth.
- **Only one input per size is tested.** The generator should produce the worst case, such as searching for a missing value.
- **Only accesses to the input are counted**, not calculations or work on other structures.
- **Time:** each test case has 20 seconds, but all the test cases of a run share a total of about 21 seconds. If the total is exceeded, they are all reported as failed.
- **Memory:** the sandbox process has a 256 MB heap limit. Large matrices reach it quickly.

## Source files

| File | Role |
|---|---|
| [`complexity/_helpers.js`](../backend/routes/corsi_workspace/complexity/_helpers.js) | Assertions and `avoidNative__`, injected into the sandbox |
| [`complexity/complexityHelpers.js`](../backend/routes/corsi_workspace/complexity/complexityHelpers.js) | Loads the helpers and finds the methods called by the student |
| [`executecode.js`](../backend/routes/corsi_workspace/executecode.js) | Prepares JavaScript and TypeScript solutions |
| [`sandbox/processExecutor.js`](../backend/routes/corsi_workspace/sandbox/processExecutor.js) | Starts the restricted process, with time and memory limits |
| [`sandbox/runner.js`](../backend/routes/corsi_workspace/sandbox/runner.js) | Runs each test case in a separate `node:vm` context |
