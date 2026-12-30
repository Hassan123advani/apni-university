@id compiler | code SKILL | sem 9 | credits Skill
# Compiler Construction
From source text to machine code, phase by phase.
## Phases of a compiler and lexical analysis
Source → **Lexical** → **Syntax** → **Semantic** → **Intermediate code** → **Optimization** → **Code generation**. The *symbol table* and the *error handler* work with all phases.

The first three or four are the **front end** (depends on the language); the rest is the **back end** (depends on the machine).

### Example: `total = price * 2`
1. Lexical: `<id,1> <=> <id,2> <*> <num,2>`
2. Syntax: a tree with `=` at the top and `*` under it
3. Semantic: price is float, so convert 2 to 2.0
4. Intermediate: `t1 = id2 * 2.0`, `id1 = t1`
5. Code: load, multiply, store

### Lexer terms
- **Token:** the class, such as *identifier*.
- **Lexeme:** the actual text, such as `price`.
- **Pattern:** the rule, such as `[a-zA-Z_][a-zA-Z0-9_]*`.

The lexer follows the **longest match**: `<=` is one token, not two. It removes spaces and comments. It is built from regular expressions → NFA → DFA, for example by Lex/Flex.
?? Which phase makes tokens?
+ Lexical analysis
- Syntax analysis
- Semantic analysis
- Code generation
= It groups characters into words such as identifiers and numbers.
?? In `count = 5`, the text `count` is a:
+ Lexeme
- Pattern
- Phase
- Grammar
= The lexeme is the actual text. Its token is "identifier".
?? A type mismatch is found by:
+ The semantic analyzer
- The lexer
- The parser
- The linker
= The grammar is fine, but the meaning breaks the type rules.
!! How many tokens are in `int x = a + 10;`? :: Seven: `int`, `x`, `=`, `a`, `+`, `10`, `;`. Spaces are not tokens.
?? Tokens are usually described with:
+ Regular expressions
- Context-free grammars
- Truth tables
- Flowcharts
= A tool like Lex turns them into a finite automaton.
?? Which structure stores names and their types?
+ Symbol table
- Parse tree
- Stack frame
- Token list
= All phases of the compiler use it.
!! Name the phases of a compiler in order. :: Lexical analysis, syntax analysis, semantic analysis, intermediate code generation, code optimization, code generation. The symbol table and the error handler work with all of them. The first four are the front end, the rest the back end.
!! Differentiate between token, pattern and lexeme. :: A token is a class of words, such as NUMBER. A pattern is the rule for it, such as one or more digits. A lexeme is the real text that matches, such as 42.
## Parsing
The parser checks the token order against a grammar and builds a tree.

| | Top-down (LL) | Bottom-up (LR) |
|---|---|---|
| Starts from | the start symbol | the input |
| Derivation | leftmost | rightmost, in reverse |
| Problem with | left recursion | shift/reduce conflicts |
| Power | smaller | larger |
| Tools | recursive descent, ANTLR | Yacc, Bison |

### Prepare a grammar for LL(1)
**Remove left recursion:** A → Aα | β becomes A → βA′, A′ → αA′ | ε
So E → E + T | T becomes **E → T E′, E′ → + T E′ | ε**.

**Left factoring:** A → αβ | αγ becomes A → αA′, A′ → β | γ.

### FIRST and FOLLOW
FIRST(X): the terminals that can start X. FOLLOW(X): the terminals that can come right after X.
For E → T E′, E′ → + T E′ | ε, T → id:
- FIRST(E) = {id}, FIRST(E′) = {+, ε}
- FOLLOW(E) = {$}, FOLLOW(T) = {+, $}

A grammar is LL(1) when every cell of the parsing table has at most one rule.

**Strength of LR parsers:** LR(0) < SLR < LALR < CLR. Yacc uses LALR.
?? Left recursion is a problem for:
+ Top-down parsers
- Bottom-up parsers
- Lexers
- Linkers
= A rule like E → E + T makes the parser call itself forever.
?? The strongest of these is:
+ CLR
- SLR
- LALR
- LR(0)
= CLR(1) accepts the most grammars, then LALR, SLR and LR(0).
?? Yacc generates which parser?
+ LALR
- LL(1)
- LR(0)
- Recursive descent
= LALR is nearly as strong as CLR with much smaller tables.
!! Remove the left recursion from T → T * F | F. :: T → F T′ and T′ → * F T′ | ε.
?? Which set tells what can come right after a non-terminal?
+ FOLLOW
- FIRST
- CLOSURE
- GOTO
= It decides when to use an ε rule in LL(1).
?? Bottom-up parsing builds:
+ A rightmost derivation in reverse
- A leftmost derivation
- No tree
- A truth table
= It reduces the input step by step up to the start symbol.
!! When is a grammar LL(1)? :: For each pair of rules A → α | β: FIRST(α) and FIRST(β) have nothing in common, at most one of them can give ε, and if β can give ε then FIRST(α) and FOLLOW(A) have nothing in common. Then each cell of the parsing table has at most one rule.
!! What are shift-reduce and reduce-reduce conflicts? :: Shift-reduce: the parser could read another symbol or reduce now, as in the dangling else. Reduce-reduce: two rules fit for reducing. Both show that the grammar is ambiguous or too hard for that parser. Rewriting it or adding precedence rules helps.
## Intermediate code, optimization and code generation
### Three-address code
At most one operator on the right side. `a = b + c * d` becomes:
```
t1 = c * d
t2 = b + t1
a  = t2
```
It can be stored as **quadruples** (op, arg1, arg2, result) or **triples** (without the result field).

### Optimizations
| Name | Before | After |
|---|---|---|
| Constant folding | `x = 2 * 8` | `x = 16` |
| Constant propagation | `n = 5; y = n + 1` | `y = 6` |
| Common sub-expression | `a = b*c; d = b*c` | `a = b*c; d = a` |
| Dead code removal | code after `return` | removed |
| Strength reduction | `x * 2` | `x + x` |
| Loop-invariant motion | `y*z` inside a loop | calculated once before it |

An optimization must never change the meaning of the program.

A **basic block** is a run of statements with one entry and one exit. Blocks joined by jumps form the **control flow graph**.

### Code generation
Three jobs: choose instructions, choose their order and **allocate registers**. Register allocation is often solved by *graph colouring*: variables alive at the same time are joined by an edge and need different colours (registers). If there are not enough, some are **spilled** to memory.
?? Replacing `2 * 8` with 16 at compile time is:
+ Constant folding
- Dead code removal
- Loop unrolling
- Inlining
= The operands are constants, so there is no need to calculate at run time.
?? Register allocation is often modelled as:
+ Graph colouring
- Sorting
- Shortest path
- Hashing
= Variables that are alive at the same time are joined and must get different colours (registers).
?? Three-address code allows at most:
+ One operator on the right side
- Three operators
- Three lines
- Three registers
= So long expressions are broken into small steps with temporaries.
!! Write three-address code for x = (a + b) * (a + b) and optimize it. :: Before: t1 = a + b; t2 = a + b; t3 = t1 * t2; x = t3. After removing the common sub-expression: t1 = a + b; x = t1 * t1.
?? Moving a calculation that never changes out of a loop is:
+ Loop-invariant code motion
- Constant folding
- Dead code elimination
- Inlining
= It then runs once and not on every round.
?? A basic block is code with:
+ One entry and one exit
- Only one line
- Only loops
- No variables
= If the first statement runs, all of them run, so it is easy to optimize.
!! Compare quadruples, triples and indirect triples. :: Quadruple: operator, two arguments and a named result, so code can be moved easily. Triple: no result field, other lines refer to its number, saves space, but moving code breaks the references. Indirect triple: a list of pointers to triples, so the order can change without breaking them.
!! Name four machine-independent optimizations. :: Constant folding: 2 * 8 becomes 16. Common subexpression elimination: calculate a + b once. Dead code elimination: remove code whose result is never used. Strength reduction: replace a costly operation by a cheap one, such as x * 2 by x + x.
