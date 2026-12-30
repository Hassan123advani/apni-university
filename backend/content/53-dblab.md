@id dblab | code CS202L | sem 3 | credits 1
# Database Systems Lab
A left join preserves each row of the first table.

## Count related records with a left join
A left join preserves each row of the first table. COUNT on a column ignores null values. COUNT(*) counts every joined row.

### Worked example

Create Students with ids 1 and 2. Add two Loans for student 1 and none for 2. Give every loan a non-null id.

Run SELECT s.id, COUNT(l.id) FROM Students s LEFT JOIN Loans l ON l.student = s.id GROUP BY s.id. Check the result against the rows you inserted.

### Try it yourself

What count appears for student 2?

!! What count appears for student 2? :: 0. The unmatched row has a null loan id. Using COUNT(*) instead would count that unmatched row as one.
?? What count appears for student 2?
+ 0
- 1
- 2
= The unmatched row has a null loan id. Using COUNT(*) instead would count that unmatched row as one.
