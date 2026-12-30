@id architecture | code CS308 | sem 6 | credits 3
# Computer Architecture
A cache keeps frequently used data close to the processor.

## Estimate average memory access time
A cache keeps frequently used data close to the processor. Every access pays the cache lookup time. Only a miss pays the extra cost of fetching from the next level.

### Worked example

A lookup takes 2 nanoseconds and a miss adds 60 nanoseconds. Suppose 5 of every 100 accesses miss.

Over 100 requests, lookups cost 200 nanoseconds and misses add 300. Divide the total by 100 to get an average of 5 nanoseconds.

### Try it yourself

What is the average if the miss rate reaches 10 percent?

!! What is the average if the miss rate reaches 10 percent? :: 8 ns. The expected extra time is 0.10 times 60, or 6 nanoseconds. Add the lookup time of 2.
?? What is the average if the miss rate reaches 10 percent?
+ 8 ns
- 6 ns
- 62 ns
= The expected extra time is 0.10 times 60, or 6 nanoseconds. Add the lookup time of 2.
