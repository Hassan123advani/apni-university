@id ooplab | code CS104L | sem 2 | credits 1
# Object Oriented Programming Lab
Encapsulation puts the rules for changing a value next to the data.

## Protect a balance with a class
Encapsulation puts the rules for changing a value next to the data. Clients request operations and the object maintains its invariant.

### Worked example

Build a Wallet with a private balance of 100. Its withdraw method rejects amounts below or equal to zero and amounts greater than the balance.

Withdraw 30, then try 90. The first call succeeds. The second must fail without changing the remaining 70. Check both return values and state.

### Try it yourself

Which extra test exercises the exact boundary?

!! Which extra test exercises the exact boundary? :: Withdraw 70 from 70. Equality is where greater-than and greater-than-or-equal differ. A permitted full withdrawal should leave zero.
?? Which extra test exercises the exact boundary?
+ Withdraw 70 from 70
- Withdraw 3 from 70
- Withdraw 12 from 70
= Equality is where greater-than and greater-than-or-equal differ. A permitted full withdrawal should leave zero.
