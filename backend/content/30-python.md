@id python | code SKILL | sem 9 | credits Skill
# Python Programming
The easiest language to start with, used in data, AI and automation.
## Python basics
Blocks are made by **indentation**, and you do not declare types.

```python
name = input("Name: ")
marks = int(input("Marks: "))
if marks >= 50:
    print(f"{name} passed with {marks}")
else:
    print(f"{name} failed")

for i in range(1, 6):      # 1 2 3 4 5
    print(i * i)
```

- `input()` always returns text; convert with `int()` or `float()`.
- `/` gives a decimal (`7 / 2` is `3.5`), `//` floors (`3`), `**` is power.
- `range(a, b)` stops **before** b.

### Functions
```python
def area(w, h=1):
    """Return the area of a rectangle."""
    return w * h

area(4, 5)      # 20
area(4)         # 4, uses the default
area(h=2, w=3)  # 6, by name
```

**A famous trap:** do not use a list as a default value (`def f(x=[])`). It is created once and shared by all calls. Use `None` and create the list inside.
?? What does `7 // 2` give in Python?
+ 3
- 3.5
- 4
- 1
= `//` divides and rounds down. `7 / 2` gives 3.5.
?? The type returned by input() is:
+ str
- int
- float
- It depends on the text
= It always returns text. Use `int(input())` for a number.
?? list(range(1, 4)) is:
+ [1, 2, 3]
- [1, 2, 3, 4]
- [0, 1, 2, 3]
- [1, 4]
= The end value is not included.
!! Why is Python called dynamically typed but strongly typed? :: Dynamically typed: a name has no fixed type and can refer to an int now and a string later. Strongly typed: Python does not mix types silently, so "5" + 5 raises a TypeError.
?? What does `"ab" * 3` give?
+ 'ababab'
- 'ab3'
- An error
- 'aabbbb'
= Multiplying a string repeats it.
?? Python marks blocks of code with:
+ Indentation
- Curly braces
- begin and end
- Semicolons
= Wrong spacing gives an IndentationError.
!! What is the difference between `is` and `==`? :: `==` checks whether two values are equal. `is` checks whether both names point to the same object. `[1] == [1]` is True, but `[1] is [1]` is False. Use `is` only for None.
!! What are *args and **kwargs? :: They let a function take any number of arguments. `*args` collects positional ones in a tuple, and `**kwargs` collects named ones in a dictionary: `def f(*args, **kwargs)`. Calling `f(1, 2, a=3)` gives (1, 2) and {'a': 3}.
## Lists, dictionaries and comprehensions
| Type | Ordered | Changeable | Duplicates | Example |
|---|---|---|---|---|
| list | yes | yes | yes | `[1, 2]` |
| tuple | yes | no | yes | `(1, 2)` |
| set | no | yes | no | `{1, 2}` |
| dict | by insertion | yes | unique keys | `{"a": 1}` |

```python
a = [10, 20, 30, 40]
a[-1]      # 40, the last one
a[1:3]     # [20, 30]
a[::-1]    # reversed copy

squares = [x * x for x in range(10) if x % 2 == 0]

count = {}
for ch in "banana":
    count[ch] = count.get(ch, 0) + 1
# {'b': 1, 'a': 3, 'n': 2}
```

`b = a` does **not** copy; both names point to the same list. Use `a.copy()`.

`x in my_set` is O(1) on average, while `x in my_list` is O(n). For many lookups, a set is far faster.
?? Which type cannot be changed after creation?
+ tuple
- list
- dict
- set
= Lists, dictionaries and sets can be changed.
?? a = [1,2,3]; b = a; b.append(4). What is a?
+ [1, 2, 3, 4]
- [1, 2, 3]
- [4]
- Error
= Both names point to the same list. Use `a.copy()` for a separate one.
?? `[1,2,3,4][1:3]` gives:
+ [2, 3]
- [1, 2, 3]
- [2, 3, 4]
- [1, 2]
= It begins at index 1 and stops before index 3.
!! Write a one-line comprehension for the even numbers from 1 to 20. :: `[n for n in range(1, 21) if n % 2 == 0]`
?? What does `d.get('x', 0)` return if 'x' is missing?
+ 0
- None
- KeyError
- 'x'
= `get` gives the default value, while `d['x']` would raise an error.
?? How long does `x in s` take on average for a set?
+ O(1)
- O(n)
- O(log n)
- O(n²)
= A set uses hashing. For a list it is O(n).
!! Compare list, tuple, set and dictionary. :: List: ordered, can change, allows duplicates. Tuple: ordered, cannot change. Set: no duplicates, no order, fast search. Dictionary: key and value pairs, keys are unique, keeps insertion order. Use a tuple for fixed records and a set to remove duplicates.
!! What is the difference between a shallow copy and a deep copy in Python? :: `copy.copy(x)` or `x[:]` makes a new outer object, but inner lists are shared, so changing one shows in both. `copy.deepcopy(x)` copies everything inside too, so the two are fully separate.
## Files, errors and classes
```python
try:
    with open("marks.txt", encoding="utf-8") as f:
        total = sum(int(line) for line in f)
except FileNotFoundError:
    print("The file is missing")
except ValueError as e:
    print("Bad number:", e)
else:
    print("Total:", total)
```

`with` closes the file even if an error happens. Catch specific errors; a bare `except:` hides real bugs.

### Classes
```python
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self._balance = balance       # _ means "please do not touch"

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("Amount must be positive")
        self._balance += amount

    def __str__(self):
        return f"{self.owner}: {self._balance}"

class Savings(Account):
    def add_interest(self, rate):
        self.deposit(self._balance * rate)
```

### Working like a professional
Create a **virtual environment** for each project: `python -m venv .venv`, activate it, then `pip install` what you need and save the list in `requirements.txt`.
?? What does `with open(...)` guarantee?
+ The file is closed
- The file exists
- The file is encrypted
- The file is empty
= It closes the file even if an error happens inside the block.
?? `self` refers to:
+ The current object
- The class file
- The parent class
- The module
= Python passes it automatically as the first argument of a method.
?? The constructor method in Python is:
+ __init__
- __str__
- __main__
- constructor
= It runs when an object is created and sets its values.
!! What is a virtual environment and why use one? :: A separate folder with its own Python packages for one project. Two projects can then use different versions of the same library without breaking each other, and requirements.txt lets others install the same set.
?? Which file mode deletes the old contents?
+ 'w'
- 'a'
- 'r'
- 'r+'
= 'a' adds to the end and 'r' only reads.
?? The `finally` block runs:
+ Always
- Only after an error
- Only without an error
- Never after return
= It is used for cleaning up.
!! Explain try, except, else and finally. :: `try` holds code that may fail. `except ValueError:` runs for that error. `else` runs only if there was no error. `finally` always runs. Catch exact errors and not everything, or real bugs stay hidden.
!! What are decorators in Python? :: A decorator is a function that takes a function and returns a new one with something added, such as timing or a login check. `@log` above `def f()` means `f = log(f)`. The original code stays unchanged.
