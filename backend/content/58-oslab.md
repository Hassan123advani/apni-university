@id oslab | code CS205L | sem 4 | credits 1
# Operating Systems Lab
Round robin gives each ready process up to one time quantum.

## Simulate round robin scheduling
Round robin gives each ready process up to one time quantum. After its turn a process with work remaining moves to the back of the queue.

### Worked example

A and B arrive together with CPU bursts of 5 and 3 units. Start with A. Set the quantum to 2 and ignore switching cost.

A runs from 0 to 2, B from 2 to 4, then A from 4 to 6. B needs just one more unit, so A can resume at time 7.

### Try it yourself

When does B finish?

!! When does B finish? :: 7. B has consumed two units by time 4 and one more by time 7. A finishes the final unit at time 8.
?? When does B finish?
+ 7
- 6
- 8
= B has consumed two units by time 4 and one more by time 7. A finishes the final unit at time 8.
