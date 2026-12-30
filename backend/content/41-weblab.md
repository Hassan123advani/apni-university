@id weblab | code CS102L | sem 1 | credits 1
# Web Technologies I Lab
An input needs a visible label and a name.

## Build an accessible signup form
An input needs a visible label and a name. The label helps people identify the field and the name identifies its value in the submitted data.

### Worked example

Make an email field with id="contact", type="email", name="email" and required. Add a label that says Student email.

Set the label's for attribute to contact. Click the label and check that focus moves to the field. Tab through the form and try leaving the field empty.

### Try it yourself

What must a label's for attribute match?

!! What must a label's for attribute match? :: The input id. The browser uses id to connect a label to a control. Keep that id unique, even when two controls share a name.
?? What must a label's for attribute match?
+ The input id
- The placeholder text
- The input name only
= The browser uses id to connect a label to a control. Keep that id unique, even when two controls share a name.
