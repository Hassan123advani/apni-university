@id pdclab | code CL305 | sem 6 | credits 1
# Parallel & Distributed Computing Lab
Speedup compares serial runtime with parallel runtime for the same workload.

## Measure parallel speedup
Speedup compares serial runtime with parallel runtime for the same workload. Efficiency divides speedup by the number of workers. Include coordination in the measured time.

### Worked example

A single worker sums a large array in 24 seconds. Four workers split the same array and combine partial sums in 8 seconds altogether.

Speedup is 24 divided by 8, or 3. Divide 3 by 4 for an efficiency of 75 percent. Check that both versions return the same sum.

### Try it yourself

What is the speedup if four workers now take 6 seconds?

!! What is the speedup if four workers now take 6 seconds? :: 4 times. Divide the unchanged serial time of 24 seconds by 6. Compare several runs because startup and communication may vary.
?? What is the speedup if four workers now take 6 seconds?
+ 4 times
- 6 times
- 18 times
= Divide the unchanged serial time of 24 seconds by 6. Compare several runs because startup and communication may vary.
