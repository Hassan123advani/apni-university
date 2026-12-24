@id discrete | code CS-103 | sem 2 | credits 3+0
# Discrete Structures
Logic, sets, counting and graphs: the mathematics behind algorithms and databases.
## Propositional logic
A **proposition** is a sentence that is either true or false. "2 + 2 = 5" is one (false). "Close the door" is not.

| p | q | p∧q | p∨q | p⊕q | p→q | p↔q |
|---|---|---|---|---|---|---|
| T | T | T | T | F | T | T |
| T | F | F | T | T | F | F |
| F | T | F | T | T | T | F |
| F | F | F | F | F | T | T |

`p → q` is false in **one case only**: p true and q false. A promise is broken only when the condition happens and the result does not.

### Related forms of p → q
- Converse: q → p
- Inverse: ¬p → ¬q
- Contrapositive: ¬q → ¬p, which is always **equivalent** to the original

### De Morgan's laws
¬(p ∧ q) ≡ ¬p ∨ ¬q and ¬(p ∨ q) ≡ ¬p ∧ ¬q

A **tautology** is always true (p ∨ ¬p). A **contradiction** is always false (p ∧ ¬p).

### Quantifiers
∀x P(x): true for every x. ∃x P(x): true for at least one. Negation swaps them: ¬∀x P(x) ≡ ∃x ¬P(x).
?? p → q is false only when:
+ p is true and q is false
- p is false and q is true
- Both are false
- Both are true
= A promise is broken only if the condition happened and the result did not.
?? Which is equivalent to p → q?
+ ¬q → ¬p
- q → p
- ¬p → ¬q
- p ∧ q
= This is the contrapositive. The converse q → p is not equivalent.
?? The negation of "all students passed" is:
+ At least one student did not pass
- No student passed
- All students failed
- Some students passed
= To deny "all", one counterexample is enough.
!! Show that p → q ≡ ¬p ∨ q. :: Truth table: for (T,T) both are T; (T,F) both are F; (F,T) both are T; (F,F) both are T. The columns match in every row, so they are equivalent.
?? A statement that is always true is a:
+ Tautology
- Contradiction
- Contingency
- Predicate
= For example p ∨ ¬p is true in every row of its truth table.
?? How many rows does a truth table with 4 variables have?
+ 16
- 8
- 4
- 32
= Each variable has two values, so there are 2⁴ rows.
!! State De Morgan's laws with an example. :: ¬(p ∧ q) ≡ ¬p ∨ ¬q and ¬(p ∨ q) ≡ ¬p ∧ ¬q. Example: "It is not true that I have a pen and a book" means "I have no pen or I have no book".
!! Define converse, inverse and contrapositive of p → q. :: Converse: q → p. Inverse: ¬p → ¬q. Contrapositive: ¬q → ¬p. The contrapositive is equivalent to the original statement. The converse and inverse are equivalent to each other, but not to the original.
## Sets, relations and functions
### Sets
Union A ∪ B, intersection A ∩ B, difference A − B and complement A′. A set with n elements has **2ⁿ subsets**; the set of all of them is the power set.

|A ∪ B| = |A| + |B| − |A ∩ B| (inclusion–exclusion)

### Relations on a set A
- **Reflexive:** (a, a) for every a
- **Symmetric:** (a, b) means (b, a)
- **Antisymmetric:** (a, b) and (b, a) only if a = b
- **Transitive:** (a, b) and (b, c) means (a, c)

**Equivalence relation** = reflexive + symmetric + transitive (for example, "same remainder when divided by 3"). It splits the set into separate classes.
**Partial order** = reflexive + antisymmetric + transitive (for example ≤ or "divides").

### Functions
- **One-to-one (injective):** different inputs give different outputs.
- **Onto (surjective):** every element of the codomain is reached.
- **Bijective:** both, so an inverse exists.
?? How many subsets does a set of 5 elements have?
+ 32
- 25
- 10
- 31
= Each element is in or out, so there are 2⁵ subsets, including the empty one.
?? An equivalence relation is:
+ Reflexive, symmetric and transitive
- Reflexive and antisymmetric
- Symmetric only
- Transitive only
= These three properties split the set into separate classes.
?? A function has an inverse when it is:
+ Bijective
- Injective only
- Surjective only
- Constant
= Each output must come from exactly one input, so the arrow can be reversed.
!! 40 students take Maths, 30 take Physics, 12 take both. How many take at least one? :: |M ∪ P| = 40 + 30 − 12 = 58.
?? "Divides" on positive integers is:
+ A partial order
- An equivalence relation
- Symmetric
- Not transitive
= It is reflexive, antisymmetric and transitive. 2 divides 4, but 4 does not divide 2.
?? If A has 3 elements and B has 4, A × B has:
+ 12 elements
- 7 elements
- 64 elements
- 81 elements
= Every element of A pairs with every element of B.
!! Differentiate between one-to-one and onto functions. :: One-to-one (injective): different inputs give different outputs. Onto (surjective): every element of the codomain is an output of some input. A function that is both is bijective. f(x) = 2x on the integers is one-to-one but not onto, since odd numbers are never reached.
!! Show that congruence modulo n is an equivalence relation. :: Let a ~ b mean n divides a − b. Reflexive: n divides 0 = a − a. Symmetric: if n divides a − b, it divides −(a − b) = b − a. Transitive: if n divides a − b and b − c, it divides their sum a − c.
## Counting, permutations and induction
- **Product rule:** steps done one after the other multiply.
- **Sum rule:** separate choices add.
- **Permutation** (order matters): P(n, r) = n! / (n − r)!
- **Combination** (order does not matter): C(n, r) = n! / (r!(n − r)!)

*Choosing a president and a secretary from 5 people:* P(5,2) = 20. *Choosing a committee of 2:* C(5,2) = 10.

### Pigeonhole principle
If n + 1 objects go into n boxes, some box holds at least two. Among 13 people, two share a birth month.

### Mathematical induction
Prove P(n) for all n ≥ 1:
1. **Base:** show P(1).
2. **Step:** assume P(k), then prove P(k + 1).

*Example:* 1 + 2 + … + n = n(n+1)/2. Base: 1 = 1. Step: k(k+1)/2 + (k+1) = (k+1)(k+2)/2, which is the formula for k + 1. ∎

Induction and recursion are the same idea: a base case and a step.
?? C(5,2) equals:
+ 10
- 20
- 25
- 7
= 5!/(2!·3!) = 10. The order does not matter.
?? Arranging 4 different books on a shelf can be done in:
+ 24 ways
- 16 ways
- 4 ways
- 12 ways
= Order matters here: 4! = 24.
?? Among 13 people, at least two share a birth month by the:
+ Pigeonhole principle
- Product rule
- Induction
- Binomial theorem
= There are 12 months for 13 people, so one month must repeat.
!! Prove by induction that 1 + 3 + 5 + … + (2n − 1) = n². :: Base n = 1: 1 = 1². Assume the sum for k is k². For k + 1, add (2k + 1): k² + 2k + 1 = (k + 1)². So it holds for all n ≥ 1.
?? In how many ways can a president and a secretary be chosen from 10 people?
+ 90
- 45
- 100
- 20
= The posts differ, so order matters: 10 × 9.
?? How many 3-letter arrangements of A, B, C have no repeats?
+ 6
- 3
- 9
- 27
= 3 × 2 × 1 = 6.
!! Differentiate between permutation and combination. :: A permutation counts arrangements, where order matters: P(n, r) = n!/(n − r)!. A combination counts selections, where order does not matter: C(n, r) = n!/(r!(n − r)!). A password is a permutation. A committee is a combination.
!! How many arrangements does the word MISSISSIPPI have? :: 11 letters with I four times, S four times and P twice. Divide by the repeats: 11!/(4!·4!·2!) = 39916800/1152 = 34650.
## Graphs and trees
A graph G = (V, E) has vertices and edges. The **degree** of a vertex is the number of edges at it.

**Handshaking theorem:** the sum of all degrees = 2 × number of edges. So the number of odd-degree vertices is always even.

- **Complete graph Kₙ:** every pair is joined, with n(n−1)/2 edges.
- **Bipartite graph:** two groups with edges only between the groups; it has no odd cycle.
- **Euler circuit:** uses every *edge* once. A connected graph has one exactly when every degree is even.
- **Hamiltonian circuit:** visits every *vertex* once. No simple test is known.

### Trees
A tree is a connected graph without cycles. A tree with n vertices has exactly **n − 1 edges**, and there is exactly one path between any two vertices.

### Storing a graph
| | Adjacency matrix | Adjacency list |
|---|---|---|
| Memory | V² | V + E |
| Check one edge | instant | needs a scan |
| Best for | dense graphs | sparse graphs |
?? A tree with 10 vertices has how many edges?
+ 9
- 10
- 11
- 45
= A tree with n vertices always has n − 1 edges.
?? A connected graph has an Euler circuit when:
+ All degrees are even
- All degrees are odd
- It is a tree
- It has no cycle
= You must leave a vertex each time you enter it, so edges come in pairs.
?? Number of edges in K₆:
+ 15
- 30
- 36
- 12
= n(n − 1)/2 = 6 × 5/2 = 15.
!! Can a graph have 5 vertices, each of degree 3? :: No. The sum of degrees would be 15, which is odd, but by the handshaking theorem the sum must be 2E, an even number.
?? The sum of all degrees in a graph with 7 edges is:
+ 14
- 7
- 49
- 21
= Every edge adds one to the degree of both its ends.
?? A Hamiltonian circuit visits:
+ Every vertex once
- Every edge once
- Only odd vertices
- The shortest path
= It returns to the start after visiting each vertex once. An Euler circuit is about edges.
!! State the handshaking theorem and one result of it. :: The sum of the degrees of all vertices equals twice the number of edges, since each edge has two ends. As a result, the number of vertices with odd degree is always even.
!! What is a bipartite graph? :: A graph whose vertices split into two sets, with every edge joining one set to the other. Example: students and the courses they take. A graph is bipartite exactly when it has no cycle of odd length, so it can be coloured with two colours.
