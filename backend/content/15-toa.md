@id toa | code CS-302 | sem 5 | credits 3+0
# Theory of Automata
What can a machine compute, and what can no machine ever compute?
## Finite automata
A **DFA** is (Q, Σ, δ, q₀, F): states, alphabet, transition function, start state and final states. For each state and symbol there is **exactly one** move.

An **NFA** may have zero, one or many moves, and also ε-moves. It accepts if *any* path ends in a final state. NFAs are easier to draw, but **NFA and DFA have equal power**: every NFA converts to a DFA by *subset construction*, with up to 2ⁿ states.

### Example: strings over {0,1} ending in 01
| State | 0 | 1 |
|---|---|---|
| → A (nothing useful) | B | A |
| B (last was 0) | B | C |
| \*C (last were 01) | B | A |

Trace `1101`: A → A → A → B → C, so it is accepted.

### How to design
Ask *what must the machine remember?* Each different memory is one state. For "even number of a's" you need two states: even and odd.

**Minimization:** remove unreachable states, then merge states that no string can tell apart.
?? A DFA has how many moves for each state and symbol?
+ Exactly one
- Zero or more
- At most two
- Unlimited
= "Deterministic" means there is never a choice or a missing move.
?? Compared with a DFA, an NFA is:
+ Equal in power
- More powerful
- Less powerful
- Not comparable
= Every NFA can be turned into a DFA that accepts the same language.
?? An NFA with 3 states may need a DFA with up to:
+ 8 states
- 3 states
- 6 states
- 9 states
= Each DFA state is a set of NFA states, and there are 2³ sets.
!! Design a DFA for binary strings divisible by 3. :: Use three states for the remainder: R0 (start and final), R1, R2. Reading bit b changes the remainder r to (2r + b) mod 3: R0 on 0→R0, 1→R1; R1 on 0→R2, 1→R0; R2 on 0→R1, 1→R2.
?? A DFA has memory in the form of:
+ Its current state only
- A stack
- A tape
- A counter
= That is why it cannot count without limit, as aⁿbⁿ needs.
?? A Moore machine's output depends on:
+ The state only
- The state and the input
- The input only
- The stack
= In a Mealy machine it depends on both.
!! Give the formal definition of a DFA. :: A 5-tuple (Q, Σ, δ, q₀, F): a finite set of states, the input alphabet, a transition function δ: Q × Σ → Q, a start state and a set of accepting states. A string is accepted if it ends in a state of F.
!! How is a DFA minimized? :: Remove states that cannot be reached. Split the rest into accepting and non-accepting groups. Keep splitting a group if its states go to different groups on some symbol. When no split is possible, each group becomes one state.
## Regular expressions and the pumping lemma
| Expression | Language |
|---|---|
| (a+b)* | all strings over {a, b} |
| a(a+b)* | starts with a |
| (a+b)*ab | ends with ab |
| (a+b)*aa(a+b)* | contains aa |
| b*(ab*ab*)* | even number of a's |

Here `+` means *or* and `*` means *zero or more*.

**Kleene's theorem:** regular expressions, NFAs and DFAs describe exactly the same languages, the **regular languages**. These are closed under union, concatenation, star, complement and intersection.

### Pumping lemma: proving that a language is NOT regular
If L is regular, there is a p such that every string s in L with |s| ≥ p splits into s = xyz with |xy| ≤ p, |y| > 0, and xyⁱz in L for all i ≥ 0.

**Proof that aⁿbⁿ is not regular:** suppose it is. Take s = aᵖbᵖ. Since |xy| ≤ p, y has only a's. Then xy²z has more a's than b's, so it is not in L. Contradiction. ∎

The reason in words: a finite automaton has finite memory and cannot count without a limit.
?? Which language is not regular?
+ aⁿbⁿ
- a*b*
- (ab)*
- Strings ending in ab
= It needs to remember how many a's came, without any limit.
?? The pumping lemma is used to:
+ Prove that a language is not regular
- Prove that a language is regular
- Minimize a DFA
- Build a parser
= It gives a contradiction for non-regular languages. Passing it does not prove a language regular.
?? (a+b)*ab describes strings that:
+ End with ab
- Start with ab
- Contain only ab
- Have even length
= Anything may come first, but the last two symbols must be ab.
!! Write a regular expression for strings over {a, b} with exactly two a's. :: b*ab*ab*. Any number of b's may come before, between and after the two a's.
?? Which string does a*b* not generate?
+ ba
- ab
- aab
- The empty string
= All a's must come before all b's.
?? Regular languages are closed under:
+ Union, intersection and complement
- Union only
- Intersection only
- None of these
= The result of these operations on regular languages is regular again.
!! Prove that L = {aⁿbⁿ} is not regular. :: Assume it is, with pumping length p. Take s = aᵖbᵖ. Any split s = xyz with |xy| ≤ p and |y| > 0 puts only a's in y. Then xy²z has more a's than b's and is not in L. This contradicts the lemma, so L is not regular.
!! State Kleene's theorem. :: Regular expressions, NFAs and DFAs describe exactly the same languages, the regular ones. Any of them can be converted to the others: expression to NFA (Thompson), NFA to DFA (subset construction), DFA to expression (state elimination).
## Context-free grammars and PDA
A **CFG** has variables, terminals, rules and a start symbol.

- aⁿbⁿ: `S → aSb | ε`
- Palindromes: `S → aSa | bSb | a | b | ε`
- Balanced brackets: `S → (S)S | ε`

### Ambiguity
A grammar is **ambiguous** if some string has two different parse trees. `E → E+E | E*E | id` is ambiguous for `id+id*id`. Fix it with levels, which also gives `*` priority:

```
E → E + T | T
T → T * F | F
F → (E) | id
```

### Pushdown automaton
PDA = finite automaton + a **stack**. It accepts exactly the context-free languages. For aⁿbⁿ: push for every a, pop for every b, accept when the stack is empty at the end.

Unlike finite automata, a nondeterministic PDA is **more powerful** than a deterministic one.

### Chomsky normal form
All rules are A → BC or A → a. It is needed by the CYK parsing algorithm. aⁿbⁿcⁿ is **not** context-free: one stack cannot check three equal counts.
?? A PDA is a finite automaton with a:
+ Stack
- Queue
- Tape
- Counter only
= The stack lets it count and match, as with brackets.
?? A grammar is ambiguous when a string has:
+ Two different parse trees
- No parse tree
- Two start symbols
- A null rule
= Two trees can mean two meanings, such as two results for 2 + 3 * 4.
?? Which language is not context-free?
+ aⁿbⁿcⁿ
- aⁿbⁿ
- Palindromes
- Balanced brackets
= A single stack can match two groups, but not three.
!! Show that S → SS | a is ambiguous. :: The string aaa has two parse trees: S → S(S S), grouping as a(aa), and S → (S S)S, grouping as (aa)a. Two trees for one string prove ambiguity.
?? In Chomsky normal form each rule is:
+ A → BC or A → a
- A → aB
- A → aBC
- A → B
= Two variables or a single terminal. The CYK algorithm needs this form.
?? Which language needs a PDA and not a DFA?
+ Balanced brackets
- Strings ending in 0
- Strings of even length
- a*b*
= The depth of nesting has no limit, so a stack is needed.
!! Write a CFG for palindromes over {a, b}. :: S → aSa | bSb | a | b | ε. Each step adds the same symbol to both ends. The rules a and b end strings of odd length, and ε ends those of even length.
!! Compare DFA, PDA and Turing machine. :: DFA: no extra memory, accepts regular languages. PDA: one stack, accepts context-free languages. Turing machine: an endless tape that can be read and written in both directions, accepts recursively enumerable languages. Each is more powerful than the one before.
## Turing machines and decidability
A **Turing machine** has an endless tape and a head that can read, write and move left or right. The **Church–Turing thesis** says that anything we can compute by an algorithm, a Turing machine can compute.

### Chomsky hierarchy
| Type | Language | Machine |
|---|---|---|
| 3 | regular | finite automaton |
| 2 | context-free | pushdown automaton |
| 1 | context-sensitive | linear bounded automaton |
| 0 | recursively enumerable | Turing machine |

- **Decidable (recursive):** the machine always halts with yes or no.
- **Recognizable (r.e.):** it halts for yes, but may run forever for no.

### The halting problem
No program H can decide, for every program P and input x, whether P halts on x.

**Proof idea:** suppose H exists. Build D(P): if H says P(P) halts, loop forever; otherwise halt. Now run D(D). If it halts, H said it does not; if it loops, H said it halts. Contradiction, so H cannot exist.

That is why no tool can find *every* infinite loop in *every* program.

**P and NP:** P can be solved in polynomial time; NP can be *checked* in polynomial time. Whether P = NP is still open.
?? The halting problem is:
+ Undecidable
- Decidable
- Regular
- Context-free
= No algorithm can decide it for every program and input.
?? Which machine accepts recursively enumerable languages?
+ Turing machine
- PDA
- DFA
- NFA
= It accepts every string of the language, but may run forever on others.
?? NP problems have solutions that can be:
+ Checked in polynomial time
- Never checked
- Always found in linear time
- Solved only by a DFA
= Finding a solution may be slow, but checking one is quick.
!! Differentiate between recursive and recursively enumerable languages. :: Recursive: some Turing machine halts on every input and answers yes or no. Recursively enumerable: some machine halts and accepts strings in the language, but may loop forever on others. Every recursive language is r.e.; the language of the halting problem is r.e. but not recursive.
?? The Church-Turing thesis says that:
+ Any algorithm can be done by a Turing machine
- Every problem can be solved
- P equals NP
- Turing machines are fast
= It is a widely accepted claim, not a theorem.
?? A Turing machine with several tapes is, compared with one tape:
+ Equal in power
- More powerful
- Less powerful
- Unable to halt
= It can be faster, but one tape can simulate it.
!! Show why the halting problem is undecidable. :: Assume H(P, x) always tells whether P halts on x. Build D(P): if H(P, P) says "halts", loop forever, otherwise halt. Now run D(D). If it halts, H said it does not, and if it loops, H said it halts. This contradiction shows that H cannot exist.
!! Give the formal definition of a Turing machine. :: A 7-tuple (Q, Σ, Γ, δ, q₀, q_accept, q_reject): states, input alphabet, tape alphabet with the blank symbol, a transition function δ: Q × Γ → Q × Γ × {L, R}, a start state, an accept state and a reject state.
