@id java | code SKILL | sem 9 | credits Skill
# Java Programming
Object-oriented from the first line; used in Android and large companies.
## Java basics and the JVM
```java
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int sum = 0;
        for (int i = 1; i <= n; i++) sum += i;
        System.out.println("Sum = " + sum);
    }
}
```

`javac` compiles to **bytecode** (`.class`); the **JVM** runs it on any system: *write once, run anywhere*.

- **JVM** runs bytecode.
- **JRE** = JVM + libraries.
- **JDK** = JRE + compiler and tools.

### Primitive and reference types
`int`, `double`, `char`, `boolean` hold values. `String`, arrays and objects hold **references**.

```java
String a = new String("Ali"), b = new String("Ali");
a == b        // false: two different objects
a.equals(b)   // true: same text
```

`String` is **immutable**. For many joins in a loop use `StringBuilder`. The **garbage collector** frees objects that nothing refers to, so there is no `delete`.
?? How should two strings be compared in Java?
+ a.equals(b)
- a == b
- a = b
- compare(a = b)
= `==` compares references, so it can be false for equal text.
?? Java source is compiled to:
+ Bytecode
- Machine code
- Assembly
- C code
= The JVM of each system then runs the .class file.
?? Which one contains the compiler?
+ JDK
- JVM
- JRE
- GC
= The JRE only runs programs. The JDK adds javac and other tools.
!! Why is Java platform independent? :: The compiler produces bytecode, not machine code for one CPU. Every operating system has its own JVM that turns the same bytecode into native instructions, so the .class file runs unchanged anywhere a JVM exists.
?? What frees unused objects in Java?
+ The garbage collector
- delete
- free()
- The compiler
= An object can be removed once nothing refers to it.
?? What is the size of an int in Java?
+ 32 bits on every system
- It depends on the system
- 16 bits
- 64 bits
= Java fixes the sizes, which helps programs run the same everywhere.
!! Differentiate between JDK, JRE and JVM. :: JVM runs bytecode. JRE is the JVM with the standard libraries, enough to run programs. JDK is the JRE with development tools such as javac, needed to write them. So JDK contains JRE, which contains JVM.
!! Why are Strings immutable in Java? :: A String cannot change after creation. So equal literals can share one object in the string pool, threads can use it safely, and its hash code stays the same, which suits keys in a HashMap. For many changes use StringBuilder, because each + makes a new String.
## Interfaces, exceptions and collections
```java
interface Payable { double pay(); }

abstract class Employee implements Payable {
    protected String name;
    Employee(String name) { this.name = name; }
}
class Manager extends Employee {
    Manager(String n) { super(n); }
    @Override public double pay() { return 150000; }
}
```

| | Abstract class | Interface |
|---|---|---|
| How many | extend one | implement many |
| Instance fields | yes | only constants |
| Constructor | yes | no |

### Exceptions
**Checked** (IOException) must be caught or declared with `throws`. **Unchecked** (NullPointerException) comes from bugs and need not be declared. `finally` runs in both cases; `try (var f = …)` closes resources automatically.

### Collections
| Need | Use |
|---|---|
| ordered list, fast index | `ArrayList` |
| no duplicates | `HashSet` |
| key → value | `HashMap` |
| sorted keys | `TreeMap` |

```java
Map<String, Integer> count = new HashMap<>();
for (String w : words) count.merge(w, 1, Integer::sum);
```

If you override `equals`, also override `hashCode`, or `HashMap` will not find your objects.
?? How many interfaces can a class implement?
+ Many
- One
- Two
- None
= A class extends only one class, but can implement several interfaces.
?? NullPointerException is:
+ Unchecked
- Checked
- A compile error
- A warning
= It extends RuntimeException, so the compiler does not force you to handle it.
?? Which collection does not allow duplicates?
+ HashSet
- ArrayList
- LinkedList
- Array
= A Set keeps unique values. Lists allow repeats.
!! Differentiate between an abstract class and an interface. :: An abstract class can have fields, constructors and finished methods, and a class can extend only one. An interface describes what a class can do; a class can implement many. Since Java 8, interfaces may have default and static methods, but no instance fields or constructors.
?? Which collection stores key and value pairs?
+ HashMap
- ArrayList
- HashSet
- LinkedList
= `map.put("Ali", 85)` stores a value under a key.
?? If you override equals() you should also override:
+ hashCode()
- toString()
- clone()
- finalize()
= Equal objects must have equal hash codes, or HashMap and HashSet fail to find them.
!! Differentiate between checked and unchecked exceptions. :: Checked exceptions, such as IOException, must be caught or declared with throws, because the caller can often recover. Unchecked exceptions extend RuntimeException, such as NullPointerException, and usually show a bug in the code that should be fixed.
!! Compare ArrayList and LinkedList. :: ArrayList uses an array: get(i) is O(1), adding at the end is fast, inserting in the middle moves elements. LinkedList uses linked nodes: get(i) is O(n), adding or removing at both ends is O(1), with more memory per item. ArrayList is the usual choice.
