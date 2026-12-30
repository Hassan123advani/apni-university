@id ailab | code CS301L | sem 5 | credits 1
# Artificial Intelligence Lab
A confusion matrix compares predictions with known labels.

## Evaluate a classifier with precision and recall
A confusion matrix compares predictions with known labels. Precision counts correct positive predictions among all predicted positives. Recall uses all actual positives as its denominator.

### Worked example

A filter flags 10 messages. Eight are spam and two are ordinary mail. Four other spam messages pass through unflagged.

The precision is 8 out of 10, or 80 percent. The actual spam count is 8 plus 4. Compute recall before changing the decision threshold.

### Try it yourself

What is the recall to the nearest percent?

!! What is the recall to the nearest percent? :: 67 percent. Divide the eight true positives by twelve actual positives. The two false alarms affect precision and do not appear in the recall denominator.
?? What is the recall to the nearest percent?
+ 67 percent
- 80 percent
- 40 percent
= Divide the eight true positives by twelve actual positives. The two false alarms affect precision and do not appear in the recall denominator.
