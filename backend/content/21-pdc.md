@id pdc | code CS-402 | sem 7 | credits 3+0
# Parallel and Distributed Computing
Use many cores and many machines to solve bigger problems.
## Parallel computing basics
**Parallel:** many processors work on one problem at the same time. **Concurrent:** many tasks are in progress, maybe on one core.

### Flynn's classification
| | Single data | Multiple data |
|---|---|---|
| **Single instruction** | SISD (old CPU) | SIMD (GPU-style, vector) |
| **Multiple instruction** | MISD (rare) | MIMD (multicore, cluster) |

### Speed-up
Speed-up S = T₁ / Tₚ. Efficiency E = S / p.

**Amdahl's law:** S = 1 / ((1 − f) + f/p), where f is the parallel part.
*Example:* 90% parallel on 10 processors: 1 / (0.1 + 0.09) = **5.26**. Even with endless processors the maximum is 1 / 0.1 = **10**. The serial part is the limit.

**Gustafson's law** looks at it differently: with more processors we solve *bigger* problems, so the speed-up can keep growing.

### Memory
- **Shared memory:** threads, OpenMP. Easy, but needs locks.
- **Distributed memory:** each node has its own; use messages, MPI. It scales better.

```c
#pragma omp parallel for reduction(+:sum)
for (int i = 0; i < n; i++) sum += a[i];
```
Without `reduction`, all threads would fight over `sum`: a race condition.
?? 90% of a program is parallel. The maximum speed-up is:
+ 10
- 90
- 9
- Unlimited
= Amdahl's law: 1/(1 − 0.9) = 10, even with endless cores.
?? Multicore CPUs belong to:
+ MIMD
- SISD
- MISD
- SIMD only
= Each core runs its own instructions on its own data.
?? MPI is used for:
+ Message passing between nodes
- Drawing graphics
- Locking files
- Compiling code
= The nodes do not share memory. OpenMP is for threads that do.
!! A program takes 100 s on one core and 25 s on 8 cores. Find the speed-up and efficiency. :: Speed-up = 100/25 = 4. Efficiency = 4/8 = 0.5, or 50%.
?? GPUs mostly follow which class?
+ SIMD
- SISD
- MISD
- None
= The same instruction runs on many pieces of data at once.
?? Efficiency equals:
+ Speed-up divided by cores
- Cores divided by speed-up
- Time × cores
- Speed-up × cores
= 1.0 would mean each core is fully useful.
!! Use Amdahl's law: 80% of a program is parallel. Find the speed-up on 4 cores. :: S = 1/((1 − p) + p/n) = 1/(0.2 + 0.8/4) = 1/0.4 = 2.5. Even with endless cores the limit is 1/0.2 = 5.
!! Compare shared memory and distributed memory. :: Shared: all cores use the same memory, communication is easy, but needs locks and the memory bus limits growth (OpenMP). Distributed: each node has its own memory and they send messages. It grows to thousands of nodes, but communication is slower and harder to program (MPI).
## Distributed systems
Many computers that look like one system to the user.

### Why it is hard
Messages can be lost or late, clocks differ, and one part can fail while the rest works.

### CAP theorem
When the network **partitions**, a system must choose:
- **CP:** refuse some requests to stay consistent (bank balance).
- **AP:** answer, maybe with old data (likes on a post).

Partitions cannot be avoided, so the real choice is between C and A during one.

### Time and order
**Lamport clocks:** add 1 on each event; on receiving a message, take max(own, received) + 1. If a → b then L(a) < L(b), but not the other way round. **Vector clocks** can also show that two events are concurrent.

### Agreement
**Raft** and **Paxos** let nodes agree although some fail. They need a majority, so 5 nodes survive 2 failures.
**Two-phase commit:** *prepare* (can everyone do it?), then *commit*. If the coordinator fails in between, the others are blocked.

### Scaling patterns
Replication (copies for reading and safety), sharding (split the data), load balancing, caching, message queues.

**MapReduce:** *map* makes (key, value) pairs, *shuffle* groups by key, *reduce* combines. Word count is the classic example.
?? During a network partition, a CP system gives up:
+ Availability
- Consistency
- Partition tolerance
- Durability
= It refuses some requests so that nobody gets old data.
?? How many failures can a 5-node Raft cluster survive?
+ 2
- 1
- 3
- 4
= A majority of 3 must remain.
?? Splitting data across servers is called:
+ Sharding
- Replication
- Caching
- Polling
= Replication is different: it keeps copies of the same data.
!! Explain MapReduce with word count. :: Map: each worker reads a part of the text and emits (word, 1). Shuffle: pairs with the same word go to the same reducer. Reduce: each reducer adds the numbers and outputs (word, total). Workers run in parallel, and a failed task is simply run again.
?? Eventual consistency means:
+ Copies become equal after some time
- Copies are always equal
- Data is never equal
- Only one copy exists
= If writes stop, all copies reach the same value.
?? Lamport clocks are used to:
+ Order events without a common clock
- Show the real time
- Encrypt data
- Balance load
= If one event causes another, its number is smaller.
!! Explain the CAP theorem. :: When the network splits, a distributed system must choose between consistency (every read gets the latest write) and availability (every request gets an answer). Partitions cannot be avoided, so the real choice is CP, as in banking, or AP, as in social media feeds.
!! What is two-phase commit? :: A way for several nodes to commit together. Phase 1: the coordinator asks all to prepare, and each votes yes or no. Phase 2: if all said yes it orders commit, otherwise abort. Its weakness: if the coordinator fails after the votes, nodes are blocked.
