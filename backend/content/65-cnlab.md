@id cnlab | code CS306L | sem 6 | credits 1
# Computer Networks Lab
Throughput measures useful data transferred per unit of time.

## Estimate a file transfer time
Throughput measures useful data transferred per unit of time. Convert bytes to bits before comparing file size with a rate in bits per second.

### Worked example

A simulated link carries 8 megabits per second. The payload is 12 decimal megabytes, which equals 96 megabits.

With no other traffic or overhead, divide 96 by 8 to predict 12 seconds. Compare a simulation that adds headers and retransmissions.

### Try it yourself

At 4 megabits per second, what is the ideal transfer time?

!! At 4 megabits per second, what is the ideal transfer time? :: 24 seconds. The same 96 megabits now travel at half the previous rate. The time doubles.
?? At 4 megabits per second, what is the ideal transfer time?
+ 24 seconds
- 3 seconds
- 48 seconds
= The same 96 megabits now travel at half the previous rate. The time doubles.
