@id probability | code MT-202 | sem 4 | credits 3+0
# Probability and Statistics
Measure uncertainty and read data honestly: the base of data science.
## Descriptive statistics
- **Mean:** the sum divided by the count. Extreme values pull it.
- **Median:** the middle value after sorting. Extreme values hardly change it.
- **Mode:** the most frequent value.

For salaries of 30, 32, 35, 36 and 500 thousand, the mean is 126.6 and the median is 35. The median describes a normal worker much better.

### Spread
- Range = max − min
- **Variance** σ² = average of (x − mean)²
- **Standard deviation** σ = √variance, in the same unit as the data

For a **sample**, divide by n − 1 in place of n.

*Example (population):* 2, 4, 6. Mean 4. Squared differences 4, 0, 4. Variance 8/3 = 2.67, σ = 1.63.

### Quartiles
Q1, Q2 (the median) and Q3 split sorted data into four parts. IQR = Q3 − Q1. A value below Q1 − 1.5·IQR or above Q3 + 1.5·IQR is treated as an **outlier**. A box plot shows all of this at once.
?? Which measure is least affected by an extreme value?
+ Median
- Mean
- Range
- Variance
= It depends on the middle position, not on the size of the extreme value.
?? The standard deviation is:
+ The square root of the variance
- The square of the variance
- The mean divided by n
- Max minus min
= It brings the measure back to the units of the data.
?? The sample variance is divided by:
+ n − 1
- n
- n + 1
- √n
= It corrects the error of using the sample mean in place of the true mean.
!! Find the mean, median and mode of 3, 7, 7, 2, 11. :: Sorted: 2, 3, 7, 7, 11. Mean = 30/5 = 6. Median = 7. Mode = 7.
?? If 5 is added to every value, the standard deviation:
+ Stays the same
- Rises by 5
- Rises by 25
- Becomes 0
= The values move together, so their spread does not change.
?? A correlation of −0.9 means:
+ A strong negative relation
- A weak relation
- No relation
- That one causes the other
= As one rises the other falls, almost along a line. Correlation does not prove a cause.
!! Find the variance and standard deviation of 2, 4, 6. :: Mean = 4. Squared differences: 4, 0, 4, with sum 8. Population variance = 8/3 ≈ 2.67 and standard deviation ≈ 1.63. As a sample, divide by 2: variance 4 and standard deviation 2.
!! What are quartiles and how do they show outliers? :: Q1, Q2 (the median) and Q3 split sorted data into four equal parts. IQR = Q3 − Q1. Values below Q1 − 1.5·IQR or above Q3 + 1.5·IQR are usually called outliers. A box plot shows all of this.
## Probability and Bayes' theorem
P(A) = favourable outcomes / total outcomes, for equally likely outcomes. It is always between 0 and 1.

- P(A′) = 1 − P(A)
- P(A ∪ B) = P(A) + P(B) − P(A ∩ B)
- Conditional: P(A|B) = P(A ∩ B) / P(B)
- **Independent:** P(A ∩ B) = P(A) · P(B)

*Independent* is not the same as *mutually exclusive*. If two events cannot happen together, one happening tells you the other did not, so they are dependent.

### Bayes' theorem
P(A|B) = P(B|A) · P(A) / P(B)

*Example:* 1% of people have a disease. The test finds 99% of sick people and wrongly flags 5% of healthy people. You test positive.
P(sick | +) = (0.99 × 0.01) / (0.99 × 0.01 + 0.05 × 0.99) = 0.0099 / 0.0594 = **16.7%**

It is low because healthy people are far more common. The same formula runs the Naive Bayes spam filter.
?? Two dice are rolled. P(sum = 7) is:
+ 1/6
- 1/12
- 7/36
- 1/36
= Six of the 36 outcomes add up to 7.
?? A and B are independent when:
+ P(A∩B) = P(A)P(B)
- P(A∩B) = 0
- P(A) = P(B)
- P(A∪B) = 1
= Knowing that B happened does not change the chance of A.
?? P(A) = 0.5, P(B) = 0.4, P(A∩B) = 0.2. P(A∪B) is:
+ 0.7
- 0.9
- 0.2
- 1.1
= 0.5 + 0.4 − 0.2 = 0.7. The overlap would be counted twice.
!! A bag has 3 red and 5 blue balls. Two are drawn without replacement. Find P(both red). :: P = 3/8 × 2/7 = 6/56 = 3/28 ≈ 0.107.
?? P(A|B) equals:
+ P(A∩B)/P(B)
- P(A)P(B)
- P(B)/P(A)
- P(A) + P(B)
= Once B has happened, only the outcomes in B count.
?? Mutually exclusive events with nonzero probabilities are:
+ Never independent
- Always independent
- Equally likely
- Certain
= If one happens the other cannot, so each changes the chance of the other.
!! State Bayes' theorem and use it: 1% have a disease, the test finds 99% of cases and is wrongly positive for 5% of healthy people. Find P(disease | positive). :: P(D|+) = P(+|D)P(D)/P(+). P(+) = 0.99 × 0.01 + 0.05 × 0.99 = 0.0594. So P(D|+) = 0.0099/0.0594 ≈ 0.167. Only about 17%, because the disease is rare.
!! State the law of total probability. :: If B₁, B₂, …, Bₙ cover all cases and do not overlap, then P(A) = P(A|B₁)P(B₁) + … + P(A|Bₙ)P(Bₙ). It splits a hard probability into easier cases, and it gives the bottom part of Bayes' theorem.
## Distributions and hypothesis testing
| Distribution | Use | Mean | Variance |
|---|---|---|---|
| Binomial(n, p) | successes in n trials | np | np(1−p) |
| Poisson(λ) | events in a time period | λ | λ |
| Normal(μ, σ) | many natural measurements | μ | σ² |

Binomial: P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ
*Three coins, exactly two heads:* C(3,2) × 0.5³ = **0.375**

### Normal distribution
About 68% of the data lies within 1σ, 95% within 2σ and 99.7% within 3σ. Convert with **z = (x − μ)/σ**.

**Central limit theorem:** the means of large samples (about 30 or more) are nearly normal, whatever the shape of the original data.

### Hypothesis testing
1. H₀ (nothing changed) and H₁ (something changed).
2. Choose α, usually 0.05.
3. Compute the test statistic and the p-value.
4. If p < α, reject H₀.

The **p-value** is the chance of seeing data at least this extreme *if H₀ is true*. It is not the chance that H₀ is true.
**Type I error:** rejecting a true H₀. **Type II:** keeping a false H₀.
?? In a normal distribution, how much data lies within 2σ?
+ About 95%
- About 68%
- About 99.7%
- 50%
= The 68-95-99.7 rule: 1σ, 2σ and 3σ.
?? Rejecting a true null hypothesis is a:
+ Type I error
- Type II error
- Correct decision
- Sampling error
= It is a false alarm. Its probability is α.
?? P(exactly 2 heads in 3 fair tosses) is:
+ 0.375
- 0.5
- 0.25
- 0.125
= C(3,2) × (1/2)³ = 3/8.
!! Marks are normal with μ = 60 and σ = 10. About what percentage score above 80? :: z = (80 − 60)/10 = 2. About 95% lie within ±2σ, so 5% lie outside and half of that, about 2.5% (2.28% from the table), is above 80.
?? The mean of a binomial distribution with n = 20 and p = 0.3 is:
+ 6
- 14
- 4.2
- 0.3
= The mean is np = 20 × 0.3.
?? With α = 0.05 and a p-value of 0.02 you:
+ Reject the null hypothesis
- Accept the null hypothesis
- Increase α
- Can say nothing
= The p-value is below α, so such data would be rare if the null were true.
!! State the Central Limit Theorem and why it matters. :: The means of large samples follow a nearly normal distribution, whatever the shape of the population, with mean μ and standard deviation σ/√n. So we can make confidence intervals and tests even when the data is not normal. n ≥ 30 is a common rule of thumb.
!! Write the steps of a hypothesis test. :: State H₀ and H₁. Choose α, often 0.05. Pick the test and calculate the statistic. Find the p-value or critical value. Reject H₀ if the p-value is below α, otherwise fail to reject it. Say what it means for the question.
