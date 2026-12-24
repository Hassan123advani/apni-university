@id algo | code CS-304 | sem 6 | credits 3+0
# Design and Analysis of Algorithms
Prove an algorithm is correct and fast, and learn the four ways to design one.
## Recurrences and divide and conquer
**Divide and conquer:** split, solve the parts, combine. Its time is a **recurrence**.

Merge sort: T(n) = 2T(n/2) + n

### Master theorem
For T(n) = aT(n/b) + Θ(nᵈ), compare d with log_b a:

| Case | Result |
|---|---|
| d < log_b a | Θ(n^(log_b a)) |
| d = log_b a | Θ(nᵈ log n) |
| d > log_b a | Θ(nᵈ) |

- Merge sort: a = 2, b = 2, d = 1, log₂2 = 1, equal → **Θ(n log n)**
- Binary search: a = 1, b = 2, d = 0 → **Θ(log n)**
- T(n) = 8T(n/2) + n²: log₂8 = 3 > 2 → **Θ(n³)**
- Strassen: 7T(n/2) + n² → Θ(n^2.81)

### Recursion tree
Draw the levels and add the cost of each one. For merge sort every level costs n and there are log n + 1 levels.

T(n) = T(n − 1) + n gives n + (n−1) + … = **Θ(n²)**, which is the worst case of quick sort.
?? T(n) = 2T(n/2) + n solves to:
+ Θ(n log n)
- Θ(n)
- Θ(n²)
- Θ(log n)
= a = 2, b = 2, f(n) = n equals n^(log₂2), so a log factor is added. This is merge sort.
?? T(n) = 8T(n/2) + n² solves to:
+ Θ(n³)
- Θ(n²)
- Θ(n² log n)
- Θ(n log n)
= n^(log₂8) = n³ is larger than n², so it wins.
?? T(n) = T(n−1) + n is:
+ Θ(n²)
- Θ(n)
- Θ(n log n)
- Θ(2ⁿ)
= n + (n−1) + … + 1 = n(n+1)/2.
!! Solve T(n) = 3T(n/4) + n. :: a = 3, b = 4, d = 1. log₄3 ≈ 0.79 < 1, so d is larger and T(n) = Θ(n).
?? T(n) = T(n/2) + 1 solves to:
+ Θ(log n)
- Θ(n)
- Θ(n log n)
- Θ(1)
= This is binary search: the size halves with constant work each time.
?? Strassen's algorithm multiplies matrices in about:
+ O(n^2.81)
- O(n³)
- O(n²)
- O(n log n)
= It uses 7 products in place of 8, and log₂7 ≈ 2.81.
!! State the three cases of the Master Theorem. :: For T(n) = aT(n/b) + f(n), compare f(n) with n^(log_b a). If f is smaller by a polynomial factor: Θ(n^(log_b a)). If equal: Θ(n^(log_b a) · log n). If larger by a polynomial factor, and af(n/b) ≤ cf(n) for some c < 1: Θ(f(n)).
!! What are the three steps of divide and conquer? :: Divide the problem into smaller ones of the same kind. Conquer them by recursion, solving tiny ones directly. Combine the answers. In merge sort: split the array, sort both halves, merge them.
## Greedy algorithms
A greedy algorithm takes the choice that looks best now and never goes back. It is right only when the problem has the **greedy-choice property** and **optimal substructure**.

### Works
- **Activity selection:** always take the activity that *finishes earliest*.
- **Fractional knapsack:** take the highest value/weight first.
- **Huffman coding:** join the two least frequent symbols again and again.
- **Minimum spanning tree:** Kruskal (sort edges, skip those that make a cycle) and Prim (grow one tree by its cheapest edge).
- **Dijkstra:** shortest paths with **non-negative** weights.

### Fails
**0/1 knapsack:** capacity 50, items (60, 10 kg), (100, 20 kg), (120, 30 kg). Greedy by ratio takes the first two = 160. The best is the last two = **220**.
Coins {1, 3, 4} for 6: greedy gives 4+1+1 (3 coins); the best is 3+3 (2 coins).

### Times
Kruskal O(E log E), Prim and Dijkstra with a binary heap O((V + E) log V).

To prove a greedy algorithm, use an **exchange argument**: swap the greedy choice into any best solution and show that it does not get worse.
?? Which knapsack does the greedy method solve exactly?
+ Fractional
- 0/1
- Both
- Neither
= You may take a part of an item, so the best value per kilo always comes first. For 0/1 use DP.
?? Activity selection picks the activity that:
+ Finishes earliest
- Starts earliest
- Is shortest
- Is longest
= Finishing early leaves the most time for the others.
?? Dijkstra can fail when a graph has:
+ Negative edges
- Cycles
- Many vertices
- Equal weights
= It fixes a distance as final, and a later negative edge could make it smaller.
!! Build a Huffman code for a:5, b:9, c:12, d:13, e:16, f:45. :: Merge 5+9=14, 12+13=25, 14+16=30, 25+30=55, 45+55=100. The code lengths are f:1, c:3, d:3, e:3, a:4, b:4. Total bits = 45·1 + (12+13+16)·3 + (5+9)·4 = 224, against 300 with a fixed 3-bit code.
?? Kruskal's algorithm avoids cycles by using:
+ Union-find
- A queue
- A stack
- Hashing
= It joins two trees only if their ends are in different sets.
?? Which two algorithms find a minimum spanning tree?
+ Prim and Kruskal
- Dijkstra and Prim
- BFS and DFS
- Floyd and Kruskal
= Prim grows one tree. Kruskal adds the cheapest safe edges anywhere.
!! When does a greedy algorithm give the best answer? :: When the problem has the greedy-choice property (a best local choice is part of some best solution) and optimal substructure (what remains is a smaller problem of the same type). Both must be proved, often by an exchange argument.
!! Compare Prim's and Kruskal's algorithms. :: Prim starts at a vertex and always adds the cheapest edge that leaves the tree: O(E log V) with a heap, good for dense graphs. Kruskal sorts all edges and adds the cheapest that makes no cycle: O(E log E), good for sparse graphs.
## Dynamic programming
Use DP when the same **sub-problems repeat** and the best answer is built from best sub-answers. Solve each once and store it.

- **Memoization:** recursion + a table (top-down)
- **Tabulation:** fill a table with loops (bottom-up)

Plain recursive Fibonacci is exponential; with DP it is O(n).

### 0/1 knapsack
K[i][w] = best value with the first i items and capacity w

K[i][w] = max( K[i−1][w], value[i] + K[i−1][w − weight[i]] )

Time O(nW).

### Longest common subsequence
```
if a[i] == b[j]:  L[i][j] = L[i-1][j-1] + 1
else:             L[i][j] = max(L[i-1][j], L[i][j-1])
```
LCS of ABCBDAB and BDCABA has length 4 (for example BCBA). `diff` in Git uses the same idea.

### Steps for any DP problem
1. What does one table cell mean? 2. Write the recurrence. 3. Set the base cases. 4. Choose the fill order. 5. Read the answer.
?? DP is useful when sub-problems:
+ Overlap
- Are all different
- Are sorted
- Are random
= Each sub-problem is solved once and its answer is reused.
?? The time of the 0/1 knapsack DP is:
+ O(nW)
- O(n)
- O(log n)
- O(n + W)
= The table has n items by W capacities, and each cell takes constant time.
?? Memoization is:
+ Top-down with a table
- Bottom-up with loops
- A greedy method
- A sorting method
= Recursion saves results. Tabulation fills the table from the bottom up.
!! Differentiate between divide and conquer and dynamic programming. :: Both split a problem. In divide and conquer the sub-problems are independent (merge sort), so nothing is stored. In DP the sub-problems repeat (Fibonacci, LCS), so each result is stored and used again.
?? The LCS of "ABCB" and "BCB" has length:
+ 3
- 2
- 4
- 1
= "BCB" itself appears in order inside "ABCB".
?? Plain recursive Fibonacci is slow because it:
+ Solves the same sub-problems again
- Uses too many variables
- Sorts the data
- Has no base case
= It takes exponential time. With DP it takes O(n).
!! Write the recurrence for the 0/1 knapsack. :: K(i, w) = K(i−1, w) if wᵢ > w. Otherwise K(i, w) = max(K(i−1, w), vᵢ + K(i−1, w − wᵢ)). K(0, w) = 0. The answer is K(n, W): either skip item i or take it and use the remaining capacity.
!! Compare memoization and tabulation. :: Memoization is top-down: normal recursion that saves answers, solves only needed sub-problems, but uses the call stack. Tabulation is bottom-up: loops fill a table in order, no recursion, and memory can often be reduced, but it solves every sub-problem.
## Graph algorithms and NP-completeness
| Algorithm | Solves | Time |
|---|---|---|
| BFS | shortest path, no weights | O(V + E) |
| Dijkstra | one source, weights ≥ 0 | O((V + E) log V) |
| Bellman–Ford | one source, negative weights, finds negative cycles | O(VE) |
| Floyd–Warshall | all pairs | O(V³) |
| Topological sort | order of tasks in a DAG | O(V + E) |

Floyd–Warshall: `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`, with **k as the outer loop**.

### Complexity classes
- **P:** solved in polynomial time.
- **NP:** a given answer can be checked in polynomial time.
- **NP-hard:** at least as hard as everything in NP.
- **NP-complete:** NP-hard *and* in NP: SAT, vertex cover, Hamiltonian cycle, subset sum.

To prove that X is NP-complete: (1) show X is in NP; (2) reduce a known NP-complete problem **to X** in polynomial time. Doing the reduction in the wrong direction is the most common exam mistake.

### What to do with an NP-hard problem
Use approximation, heuristics, backtracking with pruning, or solve only the small cases.
?? Which algorithm handles negative edges?
+ Bellman-Ford
- Dijkstra
- BFS
- Prim
= It relaxes all edges V − 1 times and can also find negative cycles.
?? Floyd-Warshall runs in:
+ O(V³)
- O(V²)
- O(VE)
- O(V + E)
= It uses three nested loops over the vertices and finds paths between all pairs.
?? To prove X is NP-complete you reduce:
+ A known NP-complete problem to X
- X to a known NP-complete problem
- X to P
- P to NP
= This shows X is at least as hard. You also show that X is in NP.
!! What does it mean if one NP-complete problem is solved in polynomial time? :: Every problem in NP reduces to it in polynomial time, so all of NP could be solved in polynomial time, which means P = NP.
?? Topological sort works only on:
+ A directed graph without cycles
- Any graph
- An undirected graph
- A complete graph
= In a cycle no vertex could come first.
?? Which is known to be in P?
+ Shortest path with positive weights
- Travelling salesman (decision)
- SAT
- 3-colouring
= Dijkstra solves it in polynomial time. The others are NP-complete.
!! Differentiate between P, NP, NP-complete and NP-hard. :: P: solvable in polynomial time. NP: a given solution can be checked in polynomial time. NP-hard: at least as hard as everything in NP. NP-complete: in NP and NP-hard. The halting problem is NP-hard but not in NP.
!! Compare Dijkstra, Bellman-Ford and Floyd-Warshall. :: Dijkstra: one source, no negative edges, O(E log V) with a heap. Bellman-Ford: one source, allows negative edges and finds negative cycles, O(VE). Floyd-Warshall: all pairs, allows negative edges but no negative cycles, O(V³).
