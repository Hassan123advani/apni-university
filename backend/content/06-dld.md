@id dld | code CS-104 | sem 2 | credits 3+1
# Digital Logic Design
From logic gates to counters: how hardware makes decisions and remembers.
## Logic gates and Boolean algebra
| Gate | Output is 1 when | Expression |
|---|---|---|
| AND | all inputs are 1 | A·B |
| OR | any input is 1 | A + B |
| NOT | the input is 0 | A′ |
| NAND | not all inputs are 1 | (A·B)′ |
| NOR | all inputs are 0 | (A + B)′ |
| XOR | the inputs differ | A ⊕ B |

**NAND and NOR are universal gates:** any circuit can be built from either one alone. For example NOT A = A NAND A.

### Laws you use most
- Identity: A + 0 = A, A·1 = A
- Complement: A + A′ = 1, A·A′ = 0
- Absorption: A + A·B = A
- De Morgan: (A·B)′ = A′ + B′ and (A + B)′ = A′·B′

### Example
F = A·B + A·B′ = A(B + B′) = A·1 = **A**. Two AND gates, one OR and one NOT become a wire.
?? Which gate is universal?
+ NAND
- XOR
- AND
- OR
= NAND (and also NOR) alone can build every other gate.
?? A + A·B simplifies to:
+ A
- B
- A·B
- 1
= A(1 + B) = A · 1 = A. This is the absorption law.
?? XOR of two equal inputs is:
+ 0
- 1
- Undefined
- The same as the input
= XOR is 1 only when its inputs differ.
!! Build AND, OR and NOT with NAND gates only. :: NOT A = A NAND A. AND: (A NAND B) NAND (A NAND B). OR: (A NAND A) NAND (B NAND B), because by De Morgan (A′·B′)′ = A + B.
?? The complement of A·B is:
+ A′ + B′
- A′·B′
- A + B
- (A + B)′
= De Morgan's law turns the AND into an OR of the complements.
?? When does a NOR gate output 1?
+ When all inputs are 0
- When all inputs are 1
- When any input is 1
- When inputs differ
= NOR is an OR followed by NOT.
!! Simplify F = A′B + AB + AB′. :: Group the first two: B(A′ + A) = B. So F = B + AB′. By the rule X + X′Y = X + Y, F = B + A. The circuit needs a single OR gate.
!! Differentiate between SOP and POS forms. :: Sum of Products is an OR of AND terms, such as AB + A′C, built from the rows where the output is 1 (minterms). Product of Sums is an AND of OR terms, such as (A + B)(A′ + C), built from rows where the output is 0 (maxterms).
## Karnaugh maps
A **K-map** arranges the truth table so that neighbouring cells differ in **one variable**. Grouping neighbours removes that variable.

### Rules
1. Column order is 00, 01, **11, 10** (Gray code), not normal counting.
2. Group 1s in rectangles of 1, 2, 4, 8 or 16.
3. Make groups as large as possible; groups may overlap and wrap around edges.
4. Each group gives one term: keep only the variables that do not change.
5. **Don't-care (X)** cells may be used as 1 when that makes a group larger.

### Example
F(A,B,C) = Σ(1, 3, 5, 7)

| A\BC | 00 | 01 | 11 | 10 |
|---|---|---|---|---|
| 0 | 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 1 | 0 |

The four 1s form one group where C = 1 always, so **F = C**.

Σ (sum of products) lists the **minterms** where F = 1. Π (product of sums) lists the **maxterms** where F = 0.
?? K-map columns follow which order?
+ 00, 01, 11, 10
- 00, 01, 10, 11
- 11, 10, 01, 00
- Any order
= Neighbouring cells must differ in one variable, which is Gray code order.
?? A group of 4 cells removes how many variables?
+ 2
- 1
- 4
- 3
= Each doubling of a group removes one variable: 4 = 2².
?? A don't-care cell can be treated as:
+ 0 or 1, whichever helps
- Always 0
- Always 1
- An error
= That input never occurs or does not matter, so you use it only when it makes a larger group.
!! Simplify F(A,B,C) = Σ(0, 2, 4, 6). :: All these minterms have C = 0. They form one group of four, with the first and last columns wrapping around. So F = C′.
?? Which group size is not allowed?
+ 6
- 1
- 2
- 8
= Groups must have a size that is a power of two.
?? In a K-map, cells at opposite edges are:
+ Adjacent
- Never grouped
- Always don't-care
- Equal to 0
= The map wraps around, because those cells also differ in one variable.
!! What is a prime implicant and an essential prime implicant? :: A prime implicant is a group of 1s that cannot be made larger. It is essential if it covers at least one 1 that no other prime implicant covers. The final answer must contain all the essential ones.
!! Write the steps to simplify with a K-map. :: Fill the 1s and don't-cares. Make the largest groups of 1, 2, 4, 8 cells, letting them wrap and overlap. Cover every 1 with as few groups as possible. For each group keep the variables that do not change. OR the terms together.
## Combinational circuits
The output depends **only on the present inputs**. There is no memory.

- **Half adder:** Sum = A ⊕ B, Carry = A·B
- **Full adder:** Sum = A ⊕ B ⊕ Cin, Cout = A·B + Cin(A ⊕ B). It can be made from two half adders and an OR gate.
- **Ripple-carry adder:** n full adders in a chain. It is simple but slow because the carry must travel through all of them.
- **Multiplexer (MUX):** 2ⁿ inputs, n select lines, 1 output. It works as a data selector.
- **Demultiplexer:** 1 input to one of 2ⁿ outputs.
- **Decoder:** n inputs to 2ⁿ outputs, one active at a time. Used to select memory chips.
- **Encoder:** the reverse of a decoder.

### Design steps
Write the problem → truth table → K-map → expression → circuit.
?? The sum output of a half adder is:
+ A XOR B
- A AND B
- A OR B
- A NAND B
= The sum is 1 when exactly one input is 1. The carry is A AND B.
?? How many select lines does an 8-to-1 MUX need?
+ 3
- 8
- 2
- 4
= 2³ = 8, so three lines can pick any of the eight inputs.
?? A 3-to-8 decoder has how many active outputs at a time?
+ 1
- 3
- 8
- 0
= The three inputs form a number, and only that output line is active.
!! Differentiate between a multiplexer and a decoder. :: A multiplexer has 2ⁿ data inputs, n select lines and one output; it chooses which data passes. A decoder has n inputs and 2ⁿ outputs and activates exactly one output for each input code; it has no data inputs except an optional enable.
?? A full adder has how many inputs?
+ 3
- 2
- 4
- 1
= Two bits and the carry from the previous position.
?? Which circuit converts 8 input lines into a 3-bit code?
+ Encoder
- Decoder
- Multiplexer
- Counter
= An encoder does the reverse of a decoder.
!! Write the equations of a full adder. :: Sum = A ⊕ B ⊕ Cin. Carry out = AB + Cin(A ⊕ B). It can be made from two half adders and one OR gate.
!! Differentiate between combinational and sequential circuits. :: In a combinational circuit the output depends only on the present inputs: adders, multiplexers. In a sequential circuit it also depends on stored past values, so it has memory and usually a clock: flip-flops, counters, registers.
## Flip-flops, counters and registers
**Sequential circuits** have memory: the output depends on inputs *and* the present state.

- **Latch:** changes while the enable is active (level triggered).
- **Flip-flop:** changes only on the clock edge (edge triggered).

| Type | Behaviour |
|---|---|
| SR | S = 1 sets, R = 1 resets, both 1 is not allowed |
| D | Q takes the value of D |
| JK | like SR, but J = K = 1 toggles |
| T | T = 1 toggles, T = 0 holds |

### Registers and counters
n flip-flops store n bits: a **register**. A **shift register** moves bits by one place on each clock.
A counter with n flip-flops has up to 2ⁿ states. A **MOD-10** counter needs 4 flip-flops, because 2³ = 8 is less than 10.
In a **ripple (asynchronous)** counter each flip-flop clocks the next, so delays add up. In a **synchronous** counter all share one clock and it is faster.
?? With J = K = 1, a JK flip-flop will:
+ Toggle
- Set
- Reset
- Hold
= JK removes the forbidden state of SR: both inputs at 1 invert the output.
?? Flip-flops needed for a MOD-10 counter:
+ 4
- 3
- 10
- 5
= 3 flip-flops count only 8 states, so 4 are needed for 10.
?? The main difference between a latch and a flip-flop:
+ A flip-flop is edge triggered
- A latch has no output
- A flip-flop has no memory
- A latch needs a clock edge
= A latch follows its input as long as it is enabled. A flip-flop changes only at the clock edge.
!! Compare synchronous and asynchronous counters. :: Synchronous: all flip-flops get the same clock, change together, are faster and need more logic. Asynchronous: the output of one flip-flop clocks the next, the circuit is simpler but propagation delay accumulates and short wrong states appear.
?? Which flip-flop is used to store one bit just as it is given?
+ D
- T
- JK
- SR
= The output takes the value of D at each clock edge.
?? A 4-bit shift register needs how many clock pulses to load serially?
+ 4
- 1
- 8
- 16
= One bit enters with each pulse.
!! What is the race-around condition and how is it removed? :: In a level-triggered JK flip-flop with J = K = 1, the output keeps toggling while the clock is high, so the final value is unknown. It is removed with edge triggering or a master-slave design, which allows only one change per clock pulse.
!! What are the types of shift registers? :: SISO: serial in, serial out. SIPO: serial in, parallel out, used to receive serial data. PISO: parallel in, serial out, used to send it. PIPO: parallel in, parallel out, used for temporary storage.
