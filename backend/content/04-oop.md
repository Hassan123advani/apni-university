@id oop | code CS-102 | sem 2 | credits 3+1
# Object Oriented Programming
Model programs as objects: encapsulation, inheritance, polymorphism and abstraction in C++.
## Classes, objects and encapsulation
A **class** is a blueprint; an **object** is a real thing built from it. A class joins data (attributes) with the functions that use it (methods).

```cpp
class Account {
private:
    double balance = 0;
public:
    void deposit(double amount) {
        if (amount > 0) balance += amount;
    }
    double getBalance() const { return balance; }
};

int main() {
    Account ali;
    ali.deposit(500);
    // ali.balance = -100;   // error: private
}
```

**Encapsulation** means keeping data private and changing it only through methods. Here nobody can put a negative amount into the balance, because every change passes one check.

| Specifier | Same class | Derived class | Outside |
|---|---|---|---|
| private | yes | no | no |
| protected | yes | yes | no |
| public | yes | yes | yes |

`this` is a pointer to the current object. A `const` method promises not to change it. In C++ the only difference between `struct` and `class` is the default access: public for struct, private for class.
?? The default access of members in a C++ class is:
+ private
- public
- protected
- static
= In a `class` members are private unless you say otherwise. In a `struct` they are public.
?? Encapsulation mainly means:
+ Hiding data and giving controlled access through methods
- Making many objects
- Using the same name for functions
- Copying a class
= Outside code must go through methods, which can check values before changing the data.
?? Which members can a derived class use directly but outside code cannot?
+ protected
- private
- public
- global
= `protected` opens members to derived classes and keeps them closed to everyone else.
!! Differentiate between a class and an object. :: A class is a user-defined type that describes attributes and methods; it takes no memory for data by itself. An object is an instance of a class; it has its own memory for data and its own state. One class can have many objects.
?? What does the `this` pointer hold?
+ The address of the current object
- The address of the class
- The address of the base class
- The size of the object
= Each non-static method receives it, so it knows which object called it.
?? A static data member is:
+ Shared by all objects of the class
- Copied into each object
- Always constant
- Only for private data
= Only one copy exists for the whole class, for example to count objects.
!! What are the four pillars of OOP? :: Encapsulation: data and methods together, with controlled access. Abstraction: show what an object does and hide how. Inheritance: a class reuses and extends another. Polymorphism: the same call behaves according to the actual object.
!! What is the difference between a struct and a class in C++? :: Only the defaults differ: members and inheritance are public in a struct and private in a class. By habit, structs hold plain data and classes have behaviour with protected data.
## Constructors and destructors
A **constructor** runs automatically when an object is created. It has the class name and no return type.

```cpp
class Student {
    string name; int roll;
public:
    Student() : name("Unknown"), roll(0) {}              // default
    Student(string n, int r) : name(n), roll(r) {}       // parameterized
    Student(const Student &s) : name(s.name), roll(s.roll) {} // copy
    ~Student() { cout << "Destroyed\n"; }                // destructor
};
```

A **destructor** (`~Student`) runs when the object's life ends. A class has only one, without parameters. Objects are destroyed in the **reverse order** of creation.

### Shallow and deep copy
The copy made by the compiler copies pointer *addresses*. Two objects then share one block of memory, and both try to delete it. This is a **shallow copy**. A **deep copy** reserves new memory and copies the contents.

**Rule of three:** if your class needs its own destructor, copy constructor or copy assignment, it almost surely needs all three.

### Static members
`static int count;` is shared by the whole class, not stored per object. It is often used to count objects.
?? How many destructors can a class have?
+ One
- Two
- Unlimited
- None
= A destructor takes no parameters, so it cannot be overloaded.
?? A shallow copy is dangerous when the class has:
+ A pointer to dynamic memory
- Only int members
- No methods
- A static member
= Both objects point to the same memory. When one frees it, the other is left with a dangling pointer.
?? The return type of a constructor is:
+ It has none
- void
- int
- The class type
= A constructor has no return type, not even void.
!! Explain deep copy and shallow copy with an example. :: If a class has `int *data`, a shallow copy copies only the address, so both objects use the same block: changing one changes the other, and deleting both frees the block twice. A deep copy runs `data = new int[n]` and copies every element, so each object owns its memory.
?? When is the copy constructor called?
+ When an object is passed by value
- When an object is passed by reference
- When an object is deleted
- When a static method is called
= Passing by value needs a copy, and the copy constructor makes it.
?? Local objects are destroyed in which order?
+ Reverse of creation
- Order of creation
- Alphabetical order
- Random order
= They live on the stack, so the last one created goes first.
!! What are the types of constructors? :: Default: takes no arguments. Parameterized: takes values to set up the object. Copy: builds an object from another of the same class, `Student(const Student &s)`. C++11 also adds the move constructor, which takes over resources from a temporary object.
!! What is the Rule of Three? :: If a class needs its own destructor, copy constructor or copy assignment operator, it almost always needs all three, because it manages a resource such as heap memory. Writing only one leads to double deletes or leaks.
## Inheritance
Inheritance builds a new class from an existing one. It models an **is-a** relation: a Teacher *is a* Person.

```cpp
class Person {
protected:
    string name;
public:
    Person(string n) : name(n) {}
    void show() { cout << name; }
};
class Teacher : public Person {
    string subject;
public:
    Teacher(string n, string s) : Person(n), subject(s) {}
    void show() { Person::show(); cout << " teaches " << subject; }
};
```

- Constructors run **base first, then derived**. Destructors run in the opposite order.
- **Types:** single, multiple, multilevel, hierarchical and hybrid.
- **Diamond problem:** D inherits B and C, and both inherit A. D then holds two copies of A. Fix it with `virtual` inheritance: `class B : virtual public A`.

### Inheritance or composition?
Use composition for **has-a**: a Car *has an* Engine. Prefer composition when the is-a sentence sounds wrong.
?? The order of constructor calls in inheritance is:
+ Base, then derived
- Derived, then base
- Random
- Only derived
= The base part must exist before the derived part can use it. Destructors run the other way round.
?? Virtual inheritance solves the:
+ Diamond problem
- Memory leak
- Dangling pointer
- Overloading problem
= It keeps a single shared copy of the common base class.
?? "A car has an engine" is an example of:
+ Composition
- Inheritance
- Polymorphism
- Overriding
= A car is not a kind of engine. "Has a" means composition, "is a" means inheritance.
!! What are the types of inheritance? :: Single (one base, one derived), multiple (one derived from two or more bases), multilevel (A → B → C), hierarchical (one base with many derived classes) and hybrid (a mix of these).
?? With `class B : private A`, the public members of A become:
+ Private in B
- Public in B
- Protected in B
- Not inherited
= Private inheritance makes them private members of the derived class.
?? Which is inherited but cannot be used directly in the derived class?
+ Private members of the base
- Public members of the base
- Protected members of the base
- Static public members
= They exist inside the object, but only the base class's own methods can touch them.
!! What is the diamond problem? :: Classes B and C both inherit from A, and D inherits from B and C. D then holds two copies of A, so a call to a member of A is ambiguous. In C++ `class B : virtual public A` and the same for C keep one shared copy.
!! When should you prefer composition over inheritance? :: Use inheritance only for a true "is a" relation where the derived object can replace the base. Use composition when a class just needs the abilities of another. Composition is easier to change, because parts can be swapped and classes stay loosely connected.
## Polymorphism and virtual functions
Polymorphism means *one name, many forms*.

| | Compile time | Run time |
|---|---|---|
| How | overloading, templates | overriding with `virtual` |
| Chosen by | argument types | the real object |
| Also called | early binding | late binding |

```cpp
class Shape {
public:
    virtual double area() const = 0;     // pure virtual
    virtual ~Shape() {}
};
class Circle : public Shape {
    double r;
public:
    Circle(double r) : r(r) {}
    double area() const override { return 3.14159 * r * r; }
};

void print(const Shape &s) { cout << s.area(); }
```

`print` works for every present and future shape. Without `virtual`, the call would use the type of the pointer, not the real object.

A class with at least one **pure virtual function** (`= 0`) is an **abstract class**, and you cannot create objects of it. The compiler implements virtual calls with a **vtable**, a table of function addresses per class.

Give a base class a **virtual destructor**. Otherwise deleting a derived object through a base pointer is undefined behaviour and usually skips the derived destructor.
?? A class with a pure virtual function is called:
+ Abstract
- Static
- Final
- Friend
= It has a function without a body (`= 0`), so no object of it can be created.
?? Run-time polymorphism in C++ needs:
+ virtual functions
- Function overloading
- Templates
- Macros
= `virtual` delays the choice of function until the actual object is known.
?? Function overriding happens between:
+ Base and derived classes
- Two functions in the same class
- Two files
- Two objects of one class
= The derived class redefines a base function with the same signature.
!! Differentiate between overloading and overriding. :: Overloading: same name with different parameters, in the same scope, decided at compile time. Overriding: a derived class redefines a base virtual function with the same signature, decided at run time by the real object.
!! Why should a base class destructor be virtual? :: With `Base *p = new Derived; delete p;` a non-virtual destructor makes the behaviour undefined; normally only the base part is destroyed and resources of the derived part leak. A virtual destructor calls the derived destructor first and then the base destructor.
?? Function overloading is which kind of polymorphism?
+ Compile time
- Run time
- Dynamic
- Virtual
= The compiler picks the version by looking at the arguments.
?? What stores the addresses of virtual functions?
+ The vtable
- The heap
- The symbol table
- The call stack
= Each object of such a class has a hidden pointer to the vtable of its class.
!! How do virtual functions work inside C++? :: The compiler makes one vtable per class with addresses of its virtual functions. Every object holds a hidden pointer, the vptr, to that table. A call through a base pointer follows the vptr and finds the right version. The cost is one extra lookup and one pointer per object.
!! What is an abstract class and why is it used? :: A class with at least one pure virtual function, such as `virtual double area() = 0;`. You cannot create its objects. It sets a common interface that every derived class must fill in, so code can work with `Shape*` without knowing the exact shape.
## Operator overloading, templates and exceptions
### Operator overloading
Give an operator a meaning for your own class.

```cpp
class Point {
public:
    int x, y;
    Point operator+(const Point &p) const { return {x + p.x, y + p.y}; }
    friend ostream &operator<<(ostream &o, const Point &p) {
        return o << "(" << p.x << "," << p.y << ")";
    }
};
```

`<<` is written as a **friend** because its left operand is `ostream`, not a `Point`. These operators cannot be overloaded: `::`, `.`, `.*`, `?:` and `sizeof`.

### Templates
Write once and use with any type:

```cpp
template <typename T>
T maxOf(T a, T b) { return a > b ? a : b; }
```

The Standard Template Library (`vector`, `map`, `sort`) is built this way.

### Exceptions
```cpp
try {
    if (b == 0) throw runtime_error("Division by zero");
    cout << a / b;
} catch (const exception &e) {
    cout << "Error: " << e.what();
}
```

Catch by **reference** and put specific types before general ones. `catch (...)` catches everything.
?? Which operator cannot be overloaded?
+ ::
- +
- <<
- []
= `::`, `.`, `.*`, `?:` and `sizeof` cannot be overloaded.
?? A template lets you:
+ Write code that works for many types
- Hide data
- Free memory
- Link two files
= The compiler generates a version for each type you use.
?? Which block handles an exception?
+ catch
- throw
- final
- error
= `try` holds the risky code, `throw` raises the exception and `catch` deals with it.
!! What is a friend function? State one advantage and one disadvantage. :: A friend function is not a member but may access private and protected members of the class that declares it. Advantage: operators such as << can be written naturally. Disadvantage: it weakens encapsulation because outside code depends on private details.
?? What happens if no catch block matches an exception?
+ The program terminates
- The exception is ignored
- The try block runs again
- It returns 0
= `std::terminate` is called when no handler is found anywhere up the call chain.
?? Operator overloading cannot change:
+ The precedence of an operator
- What the operator does for your class
- The types it accepts
- Its return type
= Precedence and the number of operands stay as the language defines them.
!! Overload the + operator for a Complex class. :: `Complex operator+(const Complex &o) const { return Complex(re + o.re, im + o.im); }`. Then `c3 = c1 + c2` calls `c1.operator+(c2)`. It returns a new object and leaves both operands unchanged.
!! Why are exceptions better than returning error codes? :: An error code can be ignored and mixes with real results. An exception cannot be missed silently, travels up to the function that can deal with it, and keeps normal code clean. Local objects are destroyed on the way, so resources are released.
