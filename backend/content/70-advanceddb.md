@id advanceddb | code CS403 | sem 7 | credits 3
# Advanced Database Systems
A transaction groups related database changes.

## Model a transaction with a rollback
A transaction groups related database changes. Atomicity means all its changes take effect together or none take effect. Define the invariant before writing updates.

### Worked example

A library loan must create a loan row and reduce available copies from 3 to 2. Put both actions in one transaction.

Simulate an insertion error after reducing the count. Roll back the transaction and inspect both tables. A successful retry should create exactly one loan.

### Try it yourself

How many copies are available immediately after the rollback?

!! How many copies are available immediately after the rollback? :: 3. The decrement belonged to the cancelled transaction. Use a conditional update and check the affected row count to prevent lending unavailable copies.
?? How many copies are available immediately after the rollback?
+ 3
- 2
- 1
= The decrement belonged to the cancelled transaction. Use a conditional update and check the affected row count to prevent lending unavailable copies.
