@id dldlab | code CS204L | sem 4 | credits 1
# Digital Logic Design Lab
A half adder combines two single bits.

## Build a half adder
A half adder combines two single bits. Its sum is the low bit of the answer and its carry is the next bit. List all four input pairs.

### Worked example

With inputs 00 the result is 00. Inputs 01 and 10 both give 01. Two ones add to binary 10, written in carry then sum order.

Wire an XOR gate for sum and an AND gate for carry in a simulator. Toggle both inputs and compare each result with the predicted table.

### Try it yourself

What is the sum bit when both inputs are one?

!! What is the sum bit when both inputs are one? :: 0. Two decimal units make one pair with no single unit left over. A half adder has no incoming carry.
?? What is the sum bit when both inputs are one?
+ 0
- 1
- It depends on an external carry
= Two decimal units make one pair with no single unit left over. A half adder has no incoming carry.
