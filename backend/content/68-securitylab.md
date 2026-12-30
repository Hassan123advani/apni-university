@id securitylab | code CS307L | sem 6 | credits 1
# Information Security Lab
Start with roles and tasks.

## Design a least-privilege access matrix
Start with roles and tasks. Give each role just the permissions needed for its work. Check both permitted actions and expected denials using fictional records.

### Worked example

In a classroom simulation, learners see their own grades. Teachers enter marks for assigned classes. A timetable coordinator schedules rooms.

Draw a matrix with roles as rows and actions as columns. Check that a timetable coordinator can change rooms and cannot read private marks.

### Try it yourself

Which action belongs to a learner?

!! Which action belongs to a learner? :: View their own published mark. A learner needs access to personal results only. Document the intended audience and purpose of each permission.
?? Which action belongs to a learner?
+ View their own published mark
- Change a classmate's grade
- Assign staff roles
= A learner needs access to personal results only. Document the intended audience and purpose of each permission.
