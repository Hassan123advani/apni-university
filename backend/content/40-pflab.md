@id pflab | code CS101L | sem 1 | credits 1
# Problem Solving & Programming Fundamentals Lab
A trace table records each change to a variable.

## Trace a running total
A trace table records each change to a variable. Start with the value before the first loop iteration and keep one row for each input.

### Worked example

A canteen records sales of 30, 20 and 45 rupees. Start total at zero. For each sale, assign total = total + sale.

The total moves from 0 to 30, then 50, then 95. Resetting total inside the loop would leave only the last sale. Test an empty list too.

### Try it yourself

A refund of 15 is added as a negative sale. What is the new total?

!! A refund of 15 is added as a negative sale. What is the new total? :: 80. Subtract the refund from the accumulated 95. Try tracing the same list in reverse to check the result.
?? A refund of 15 is added as a negative sale. What is the new total?
+ 80
- 110
- -15
= Subtract the refund from the accumulated 95. Try tracing the same list in reverse to check the result.
