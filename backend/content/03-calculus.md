@id calculus | code MT-101 | sem 1 | credits 3+0
# Calculus and Analytical Geometry
Limits, derivatives and integrals: the mathematics of change, used later in ML and graphics.
## Functions, limits and continuity
A **limit** is the value a function approaches, whether or not it reaches it.

### Methods
1. **Substitute** first. If you get a number, that is the answer.
2. If you get 0/0, **factor and cancel**:
   lim(x→3) (x² − 9)/(x − 3) = lim (x + 3) = **6**
3. With roots, multiply by the **conjugate**.
4. For x → ∞ in a fraction of polynomials, divide by the highest power of x.

### Two limits to remember
- lim(x→0) sin x / x = 1
- lim(x→∞) (1 + 1/x)ˣ = e

### Continuity
f is continuous at x = a when all three hold: f(a) exists, the limit at a exists, and the two are equal. The limit exists only when the **left-hand and right-hand limits are equal**.
?? lim(x→3) (x²−9)/(x−3) equals:
+ 6
- 0
- 3
- Undefined
= Factor: (x−3)(x+3)/(x−3) = x + 3, which tends to 6.
?? lim(x→0) sin(x)/x equals:
+ 1
- 0
- Infinity
- x
= This is a standard limit, with x in radians. It is used to find the derivative of sin x.
?? A two-sided limit exists only if:
+ Left and right limits are equal
- f(a) is zero
- f is a polynomial
- f(a) is defined
= If the two sides approach different values, there is no single value to call the limit.
!! Find lim(x→∞) (3x² + 5)/(2x² − x). :: Divide by x²: (3 + 5/x²)/(2 − 1/x). As x→∞ the small terms go to 0, so the limit is 3/2.
?? lim(x→∞) 1/x equals:
+ 0
- 1
- ∞
- It does not exist
= As x grows without bound, 1/x comes as close to 0 as you like.
?? f(x) = 1/(x − 2) is not continuous at:
+ x = 2
- x = 0
- x = −2
- x = 1
= The denominator is zero there, so the function is not defined.
!! State the three conditions for continuity at x = a. :: f(a) is defined. The limit of f(x) as x → a exists. The limit equals f(a). If any one fails, the function has a discontinuity at a.
!! What are the types of discontinuity? :: Removable: the limit exists but f(a) is missing or different, so there is a hole. Jump: the left and right limits are finite but different. Infinite: the function grows without bound near a, as 1/x does at 0.
## Derivatives and their rules
The derivative f′(x) is the **rate of change** of f, which is also the slope of the tangent line.

f′(x) = lim(h→0) [f(x + h) − f(x)] / h

| Rule | Formula |
|---|---|
| Power | (xⁿ)′ = n xⁿ⁻¹ |
| Product | (uv)′ = u′v + uv′ |
| Quotient | (u/v)′ = (u′v − uv′)/v² |
| Chain | (f(g(x)))′ = f′(g(x)) · g′(x) |

Common ones: (sin x)′ = cos x, (cos x)′ = −sin x, (eˣ)′ = eˣ, (ln x)′ = 1/x.

### Example of the chain rule
y = (3x² + 1)⁵. Outer: 5(3x² + 1)⁴. Inner: 6x. So y′ = **30x(3x² + 1)⁴**.

In machine learning, *backpropagation* is just the chain rule applied through many layers.
?? Derivative of x³ is:
+ 3x²
- x²
- 3x
- x⁴/4
= Power rule: bring the power down and reduce it by one.
?? Derivative of sin(2x) is:
+ 2cos(2x)
- cos(2x)
- -2cos(2x)
- 2sin(2x)
= Chain rule: the inner derivative is 2.
?? The derivative at a point gives the:
+ Slope of the tangent
- Area under the curve
- Value of the function
- y-intercept
= The derivative is the limit of the slopes of secant lines, which become the tangent.
!! Differentiate y = x² · eˣ. :: Product rule: y′ = 2x·eˣ + x²·eˣ = x eˣ (x + 2).
?? The derivative of ln(x) is:
+ 1/x
- x
- eˣ
- 1/x²
= This is a standard result for x > 0.
?? If y = u·v, then y′ is:
+ u′v + uv′
- u′v′
- u′v − uv′
- u′/v′
= The product rule differentiates one factor at a time and adds the results.
!! Find the derivative of f(x) = x² from first principles. :: f′(x) = lim(h→0) [(x+h)² − x²]/h = lim(h→0) [2xh + h²]/h = lim(h→0) (2x + h) = 2x.
!! State the chain rule and use it on y = (3x + 1)⁵. :: If y = f(g(x)), then y′ = f′(g(x)) · g′(x). Here the outer function is u⁵ and the inner is 3x + 1, so y′ = 5(3x + 1)⁴ · 3 = 15(3x + 1)⁴.
## Applications of derivatives
### Maxima and minima
1. Find f′(x) and solve f′(x) = 0 to get **critical points**.
2. Use the second derivative: f″ > 0 means a **minimum**, f″ < 0 means a **maximum**, f″ = 0 needs another test.

**Example:** f(x) = x³ − 3x. f′ = 3x² − 3 = 0 gives x = ±1. f″ = 6x, so x = 1 is a minimum (f = −2) and x = −1 is a maximum (f = 2).

### Increasing and decreasing
f′ > 0 means the function rises; f′ < 0 means it falls. f″ > 0 means the curve bends upward (concave up).

### L'Hôpital's rule
If a limit gives 0/0 or ∞/∞, differentiate the top and bottom **separately**, then take the limit again.

### Where you will use it
Gradient descent walks against the derivative to reach the minimum error of a model.
?? At a critical point with f″ > 0 the function has a:
+ Local minimum
- Local maximum
- Point of inflection
- Discontinuity
= f″ > 0 means the curve opens upward, so the flat point is a valley.
?? If f′(x) < 0 on an interval, f is:
+ Decreasing
- Increasing
- Constant
- Zero
= A negative slope means the values go down as x moves right.
?? Critical points of x³ − 3x are:
+ x = 1 and x = -1
- x = 0 only
- x = 3 only
- x = 0 and x = 3
= f′(x) = 3x² − 3 = 0 gives x² = 1.
!! A rectangle has a perimeter of 40 m. What is its largest area? :: Let width x, length 20 − x. A = 20x − x². A′ = 20 − 2x = 0 gives x = 10. A″ = −2 < 0, so it is a maximum. The area is 100 m² (a square).
?? At a point of inflection:
+ The concavity changes
- The slope is always 0
- The function is maximum
- The function is not defined
= The curve switches between bending up and bending down. The slope there need not be 0.
?? If position is s(t) = t², the velocity at t = 3 is:
+ 6
- 9
- 3
- 2
= Velocity is s′(t) = 2t, and 2 × 3 = 6.
!! Find the maximum and minimum of f(x) = x³ − 3x. :: f′(x) = 3x² − 3 = 0 gives x = ±1. f″(x) = 6x. At x = 1, f″ = 6 > 0, so there is a local minimum f(1) = −2. At x = −1, f″ = −6 < 0, so there is a local maximum f(−1) = 2.
!! State the Mean Value Theorem. :: If f is continuous on [a, b] and differentiable on (a, b), there is at least one c in (a, b) with f′(c) = (f(b) − f(a))/(b − a). In words: somewhere the instant slope equals the average slope.
## Integration
Integration is the **reverse of differentiation** and also measures the **area under a curve**.

- ∫xⁿ dx = xⁿ⁺¹/(n+1) + C, for n ≠ −1
- ∫1/x dx = ln|x| + C
- ∫eˣ dx = eˣ + C
- ∫cos x dx = sin x + C

### Definite integral
∫ₐᵇ f(x) dx = F(b) − F(a), where F′ = f. This is the **Fundamental Theorem of Calculus**.
Example: ∫₀² 3x² dx = [x³]₀² = **8**.

### Substitution
Choose u as the inner function. ∫2x(x² + 1)³ dx: u = x² + 1, du = 2x dx, giving u⁴/4 + C = (x² + 1)⁴/4 + C.

### By parts
∫u dv = uv − ∫v du. Choose u by **LIATE**: Log, Inverse trig, Algebraic, Trig, Exponential.
?? ∫₀² 3x² dx equals:
+ 8
- 12
- 6
- 4
= The antiderivative is x³, and 2³ − 0³ = 8.
?? ∫(1/x) dx equals:
+ ln|x| + C
- -1/x² + C
- x⁰ + C
- 1 + C
= The derivative of ln|x| is 1/x. The power rule fails here because the power is −1.
?? Which formula is integration by parts?
+ ∫u dv = uv − ∫v du
- ∫u dv = uv + ∫v du
- ∫u dv = u/v
- ∫u dv = u′v′
= It comes from the product rule for derivatives.
!! Evaluate ∫x eˣ dx. :: By parts with u = x, dv = eˣ dx: du = dx, v = eˣ. The result is x eˣ − ∫eˣ dx = x eˣ − eˣ + C = eˣ(x − 1) + C.
?? ∫cos(x) dx equals:
+ sin(x) + C
- −sin(x) + C
- cos(x) + C
- −cos(x) + C
= The derivative of sin(x) is cos(x).
?? A definite integral from a to a equals:
+ 0
- 1
- f(a)
- It is undefined
= The interval has no width, so there is no area.
!! State the Fundamental Theorem of Calculus. :: If F′(x) = f(x) on [a, b], then the integral of f from a to b equals F(b) − F(a). It links the two halves of calculus: integration undoes differentiation.
!! Find the area between y = x² and y = x. :: They meet at x = 0 and x = 1, and x is above x² between them. Area = integral from 0 to 1 of (x − x²) dx = [x²/2 − x³/3] from 0 to 1 = 1/2 − 1/3 = 1/6 square units.
