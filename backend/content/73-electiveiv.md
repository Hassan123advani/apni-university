@id electiveiv | code CS-XXX | sem 7 | credits 3
# CS Elective IV
Sample elective topic. A bag of words represents a document with counts for a shared vocabulary.

## Compare two text documents
*Sample lesson for this elective slot. Check the course offered by your department for your batch.*

A bag of words represents a document with counts for a shared vocabulary. Use the same tokenisation and word order in both count vectors.

### Worked example

Take the sentences blue blue pen and blue book. With vocabulary blue, pen, book, the vectors are (2,1,0) and (1,0,1).

Multiply corresponding counts and add. The dot product is 2. Only blue contributes. Reordering words in either sentence leaves the counts unchanged.

### Try it yourself

Which sentence has the same count vector as blue blue pen?

!! Which sentence has the same count vector as blue blue pen? :: pen blue blue. The vector stores word frequencies and loses word order. Phrases with different meanings can therefore share a vector.
?? Which sentence has the same count vector as blue blue pen?
+ pen blue blue
- blue pen pen
- book blue pen
= The vector stores word frequencies and loses word order. Phrases with different meanings can therefore share a vector.
