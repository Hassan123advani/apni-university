@id dsalab | code CS201L | sem 3 | credits 1
# Data Structures Lab
A queue removes items in arrival order.

## Trace a circular queue
A queue removes items in arrival order. In a circular array, advance an index with (index + 1) modulo capacity. Track the number of items separately.

### Worked example

Use three slots numbered 0, 1 and 2. Enqueue A, B and C. Dequeue A. The front moves to 1 and the count falls to two.

Enqueue D into slot 0. Reading from the front gives B, C, D even though the physical array is D, B, C. Test a fourth insertion when full.

### Try it yourself

What is removed next?

!! What is removed next? :: B. Slot 1 holds the oldest remaining item. Advancing the front after removal leaves C and D.
?? What is removed next?
+ B
- C
- D
= Slot 1 holds the oldest remaining item. Advancing the front after removal leaves C and D.
