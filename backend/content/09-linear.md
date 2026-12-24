@id linear | code MT-201 | sem 3 | credits 3+0
# Linear Algebra
Vectors and matrices: the language of graphics, data science and AI.
## Matrices and systems of equations
A system of equations is written **Ax = b** and solved by **Gaussian elimination**.

### Allowed row operations
1. Swap two rows. 2. Multiply a row by a non-zero number. 3. Add a multiple of one row to another.

### Example
x + y = 5 and 2x − y = 1. R2 → R2 − 2R1 gives −3y = −9, so y = 3 and x = 2.

### How many solutions?
- **One:** every variable has a pivot.
- **None:** a row like [0 0 | 5] appears.
- **Infinitely many:** a free variable remains and there is no contradiction.

### Multiplication
An (m×n) matrix times an (n×p) matrix gives (m×p). The inner sizes must match. In general **AB ≠ BA**. Also (AB)ᵀ = BᵀAᵀ.

The **rank** is the number of pivot rows. The system is consistent when rank(A) = rank([A|b]).
?? A 2×3 matrix times a 3×4 matrix gives:
+ 2×4
- 3×3
- 4×2
- Not possible
= The inner sizes match (3 and 3), and the outer sizes give the answer.
?? A row [0 0 | 5] means the system has:
+ No solution
- One solution
- Infinite solutions
- Two solutions
= The row says 0 = 5, which is impossible.
?? Matrix multiplication is generally:
+ Not commutative
- Commutative
- Undefined
- Equal to addition
= AB and BA usually differ, and one of them may not even exist.
!! Solve x + 2y = 7, 3x + y = 6. :: R2 − 3R1: −5y = −15, so y = 3. Then x = 7 − 6 = 1. Check: 3(1) + 3 = 6.
?? A system with more unknowns than independent equations, if consistent, has:
+ Infinitely many solutions
- One solution
- No solution
- Two solutions
= At least one variable is free to take any value.
?? The transpose of a 2×5 matrix is:
+ 5×2
- 2×5
- 5×5
- 2×2
= Rows become columns.
!! Name the three elementary row operations. :: Swap two rows. Multiply a row by a nonzero number. Add a multiple of one row to another. None of them changes the solutions of the system, which is why Gaussian elimination works.
!! Differentiate between row echelon form and reduced row echelon form. :: In REF each leading entry is to the right of the one above, and zero rows are at the bottom. In RREF each leading entry is also 1 and is the only nonzero entry in its column. REF needs back substitution. RREF shows the answer directly.
## Determinants and inverse
For a 2×2 matrix with rows (a, b) and (c, d): **det = ad − bc**, and the inverse is 1/det times the matrix with rows (d, −b) and (−c, a).

A has an inverse **only when det(A) ≠ 0**. If det = 0 the matrix is *singular*.

### Properties
- det(AB) = det(A) · det(B)
- det(Aᵀ) = det(A)
- det(A⁻¹) = 1 / det(A)
- Swapping two rows changes the sign.
- Two equal rows make it 0.
- For an n×n matrix, det(kA) = kⁿ det(A).

### 3×3 by expansion
Expand along the row or column with the most zeros. Signs follow + − + / − + − / + − +.

### Meaning
|det| is the factor by which the matrix scales area (2D) or volume (3D). Determinant 0 means space is flattened, so it cannot be undone.
?? The determinant of the matrix with rows (3, 1) and (2, 4) is:
+ 10
- 14
- 12
- 5
= 3 × 4 − 1 × 2 = 10.
?? A matrix is singular when:
+ Its determinant is 0
- Its determinant is 1
- It is square
- It has an inverse
= The inverse needs division by the determinant, so it does not exist.
?? If det(A) = 3 and A is 2×2, det(2A) is:
+ 12
- 6
- 3
- 24
= Each of the two rows is doubled: 2² × 3 = 12.
!! Find the inverse of the matrix with rows (2, 1) and (5, 3). :: det = 6 − 5 = 1. The inverse has rows (3, −1) and (−5, 2). Multiplying both gives the identity.
?? If two rows of a matrix are equal, its determinant is:
+ 0
- 1
- −1
- Undefined
= Swapping them changes the sign but not the matrix, so the value must be 0.
?? (AB)⁻¹ equals:
+ B⁻¹A⁻¹
- A⁻¹B⁻¹
- AB
- (BA)ᵀ
= Undo the last step first, like taking off shoes before socks.
!! State Cramer's rule for two equations. :: For ax + by = e and cx + dy = f, let D = ad − bc. If D is not 0, x = (ed − bf)/D and y = (af − ec)/D. Each unknown replaces its own column with the right side.
!! What does the determinant mean in geometry? :: For a 2×2 matrix its absolute value is the factor by which areas grow, and for 3×3 it is volumes. A negative sign means the orientation is flipped. Zero means the space is squashed into a lower dimension, so it cannot be undone.
## Vector spaces, basis and eigenvalues
- **Linear combination:** c₁v₁ + c₂v₂ + …
- **Linearly independent:** no vector is a combination of the others.
- **Basis:** an independent set that spans the space. Its size is the **dimension**.

Test: put the vectors in a square matrix. If det ≠ 0, they are independent.

### Dot product
u·v = u₁v₁ + u₂v₂ + … = |u||v| cos θ. If u·v = 0, the vectors are **perpendicular**. Search engines use cos θ to measure how similar two documents are.

### Eigenvalues
A v = λ v means A only stretches v without turning it. Solve **det(A − λI) = 0**.

*Example:* rows (2, 0) and (0, 3) give (2 − λ)(3 − λ) = 0, so λ = 2, 3.

Quick checks: the sum of the eigenvalues = the trace, and their product = the determinant. PCA in machine learning and Google's PageRank are both eigenvector problems.
?? Two vectors are perpendicular when their dot product is:
+ 0
- 1
- -1
- Infinite
= u · v = |u||v| cos θ, and cos 90° = 0.
?? The product of all eigenvalues equals the:
+ Determinant
- Trace
- Rank
- Dimension
= The sum of the eigenvalues equals the trace.
?? The dimension of a space is the number of vectors in:
+ A basis
- Any spanning set
- The whole space
- Any independent set
= All bases of a space have the same number of vectors.
!! Find the eigenvalues of the matrix with rows (4, 1) and (2, 3). :: det = (4 − λ)(3 − λ) − 2 = λ² − 7λ + 10 = (λ − 5)(λ − 2). So λ = 5 and λ = 2. Check: the sum 7 is the trace and the product 10 is the determinant.
?? Vectors (1, 2) and (2, 4) are:
+ Linearly dependent
- A basis of the plane
- Perpendicular
- Unit vectors
= The second is twice the first, so they lie on one line.
?? If Av = 3v for a nonzero v, then 3 is:
+ An eigenvalue
- An eigenvector
- The rank
- The determinant
= A only stretches v and keeps its direction.
!! What is a basis of a vector space? :: A set of vectors that is linearly independent and spans the space, so every vector can be written from it in exactly one way. The standard basis of the plane is (1, 0) and (0, 1).
!! State the rank-nullity theorem. :: For a matrix with n columns, rank + nullity = n. The rank is the number of independent columns, and the nullity is the dimension of the solutions of Ax = 0. A 3×5 matrix of rank 3 has nullity 2.
