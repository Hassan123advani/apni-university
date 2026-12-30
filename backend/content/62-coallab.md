@id coallab | code CS303L | sem 5 | credits 1
# Computer Organization and Assembly Language Lab
An accumulator holds a partial result.

## Trace an accumulator loop
An accumulator holds a partial result. Draw registers as labelled boxes and update them one instruction at a time. Use a separate counter for loop control.

### Worked example

Set the accumulator to 0 and a counter to 3. Add the counter value into the accumulator, decrease the counter by one and repeat while it is positive.

After the first iteration the pair is (3,2). The second gives (5,1). The last gives (6,0). Branching now stops the loop.

### Try it yourself

What is the accumulator after two iterations?

!! What is the accumulator after two iterations? :: 5. The first two additions use 3 and 2. Counting the final 1 too would give the state after three iterations.
?? What is the accumulator after two iterations?
+ 5
- 3
- 6
= The first two additions use 3 and 2. Counting the final 1 too would give the state after three iterations.
