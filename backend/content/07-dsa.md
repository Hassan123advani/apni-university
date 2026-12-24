@id dsa | code CS-201 | sem 3 | credits 3+1
# Data Structures and Algorithms
Store data so that the operations you need are fast. The most asked subject in job interviews.
## Complexity and Big-O
Big-O describes how the work grows when the input grows. It ignores constants and small terms: 3n² + 5n + 2 is **O(n²)**.

| Order | Name | Example |
|---|---|---|
| O(1) | constant | array access |
| O(log n) | logarithmic | binary search |
| O(n) | linear | one loop |
| O(n log n) | linearithmic | merge sort |
| O(n²) | quadratic | nested loops |
| O(2ⁿ) | exponential | all subsets |

### Reading code
- One loop over n: O(n).
- A loop inside a loop: multiply, O(n²).
- Two loops one after another: add, O(n).
- A loop where `i *= 2`: O(log n).

**Big-O** is an upper bound, **Ω** a lower bound, and **Θ** is both (tight). They describe growth; they are not the same as worst, best and average case, which describe *which input* you get.

**Space complexity** counts extra memory. Merge sort needs O(n) extra; heap sort needs O(1).
?? 5n² + 100n + 7 is:
+ O(n²)
- O(n)
- O(100n)
- O(n³) only
= For large n the n² term is much larger than the rest, and constants are dropped.
?? `for(i=1;i<n;i*=2)` runs in:
+ O(log n)
- O(n)
- O(n²)
- O(1)
= i doubles each time, so it reaches n after about log₂ n steps.
?? Binary search on n sorted items is:
+ O(log n)
- O(n)
- O(1)
- O(n log n)
= Each comparison removes half of the remaining items.
!! Why is binary search impossible on an unsorted array? :: Binary search compares with the middle element and discards the half that cannot contain the key. That decision is only correct when elements are in order. In unsorted data the key could be in either half.
?? Which grows fastest?
+ 2ⁿ
- n³
- n log n
- n²
= Exponential growth passes any polynomial when n is large.
?? A loop over n, followed by a separate loop over n, is:
+ O(n)
- O(n²)
- O(2ⁿ)
- O(log n)
= They run one after the other: n + n = 2n, which is O(n).
!! Differentiate between best, average and worst case. :: Best case is the least work for some input, average is the expected work over typical inputs, worst is the most work possible. In linear search: 1 comparison, about n/2, and n. We usually quote the worst case because it is a guarantee.
!! What do Big-O, Omega and Theta mean? :: Big-O gives an upper bound on growth, Omega a lower bound, and Theta both at once, so the growth is known exactly. Merge sort is Θ(n log n). Saying it is O(n²) is true but not tight.
## Linked lists
Each **node** stores data and the address of the next node, so nodes can be anywhere in memory.

```cpp
struct Node { int data; Node *next; };

void insertFront(Node *&head, int x) {
    head = new Node{x, head};
}
Node *reverse(Node *head) {
    Node *prev = nullptr;
    while (head) {
        Node *next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}
```

| Operation | Array | Linked list |
|---|---|---|
| Access i-th | O(1) | O(n) |
| Insert at front | O(n) | O(1) |
| Memory | only data | extra pointer |

- **Doubly linked:** also has `prev`, so you can go backwards and delete a known node in O(1).
- **Circular:** the last node points to the first.

**Finding a loop:** move one pointer by 1 and another by 2. If they meet, there is a cycle (Floyd's method).
?? Inserting at the front of a singly linked list takes:
+ O(1)
- O(n)
- O(log n)
- O(n²)
= Only the new node's link and the head change, whatever the length.
?? A big advantage of arrays over linked lists is:
+ Direct access by index
- Easy insertion in the middle
- No fixed size
- Extra pointers
= The address of a[i] is calculated at once. A list must be walked from the head.
?? Floyd's method uses two pointers to:
+ Detect a cycle
- Sort the list
- Reverse the list
- Delete the head
= The fast pointer moves two steps, the slow one step. If there is a cycle they must meet.
!! Write the steps to delete a node with value x from a singly linked list. :: 1) If the head holds x, move head to head->next and delete the old head. 2) Otherwise walk with a pointer p until p->next is null or p->next->data == x. 3) If found, keep t = p->next, set p->next = t->next, and delete t. Time O(n).
?? In a doubly linked list each node has:
+ Two links
- One link
- No links
- Three links
= One points to the next node and one to the previous.
?? Deleting a node when only its pointer is known is O(1) in:
+ A doubly linked list
- An array
- A sorted array
- A stack
= The previous node is reachable directly through the back link.
!! Compare arrays and linked lists. :: Arrays: contiguous memory, direct access in O(1), costly insertion in the middle, fixed or resized size. Linked lists: scattered nodes, access in O(n), cheap insertion once you hold the position, extra memory for links, poor cache use.
!! Write the steps to reverse a singly linked list. :: Keep three pointers: prev = null, cur = head, next. While cur is not null: save next = cur.next, set cur.next = prev, move prev = cur, cur = next. In the end head = prev. It takes O(n) time and O(1) extra space.
## Stacks and queues
**Stack: LIFO**, the last in is the first out, like plates. Operations: `push`, `pop`, `top`, all O(1).
**Queue: FIFO**, the first in is the first out, like a ticket line. Operations: `enqueue` at the rear, `dequeue` at the front.

### Where they are used
- Stack: function calls, undo, bracket matching, expression evaluation, DFS.
- Queue: printer jobs, CPU scheduling, BFS.

### Bracket matching
Push every opening bracket. On a closing bracket, pop and check that they match. The string is balanced when the stack ends empty.

### Infix to postfix
`A + B * C` → `A B C * +`. Postfix needs no brackets, and one stack evaluates it: push numbers; on an operator pop two, calculate, push the result.

### Circular queue
In a simple array queue the front space is wasted after dequeues. Use `rear = (rear + 1) % size` to wrap around. With one slot kept empty, it is full when `(rear + 1) % size == front`.

A **priority queue** removes the highest priority first and is normally built with a heap.
?? Which structure do function calls use?
+ Stack
- Queue
- Tree
- Graph
= The last function called returns first, which is LIFO order.
?? Postfix of (A + B) * C is:
+ A B + C *
- A B C + *
- + A B * C
- A B * C +
= The bracket is done first: A B +, then multiply by C.
?? Push 1, 2, 3 then pop twice. What is on top?
+ 1
- 2
- 3
- Empty
= 3 and 2 come out first, so 1 remains.
!! Evaluate the postfix expression 6 2 3 + - 3 *. :: Push 6, 2, 3. "+" gives 5: stack 6, 5. "-" gives 6 − 5 = 1. Push 3, "*" gives 3. The result is 3.
?? Which structure is used for printing jobs in order of arrival?
+ Queue
- Stack
- Tree
- Graph
= The first job in is the first job out.
?? In a circular queue of size n, the next rear position is:
+ (rear + 1) % n
- rear + 1
- rear − 1
- n − rear
= The modulus brings it back to 0 after the last cell, so freed cells are reused.
!! How do you check balanced brackets with a stack? :: Scan the text. Push every opening bracket. For a closing bracket, pop and check that the pair matches. If the stack is empty too early or the pair differs, it is unbalanced. At the end the stack must be empty.
!! Why is a circular queue better than a simple array queue? :: In a simple queue, front moves forward and the cells behind it are wasted, so the queue looks full while it has space. A circular queue wraps to the start and uses those cells again.
## Trees and binary search trees
In a **binary tree** every node has at most two children. In a **BST**, all keys in the left subtree are smaller and all in the right subtree are larger.

### Traversals of the BST made from 50, 30, 70, 20, 40
- **Inorder** (left, root, right): 20 30 40 50 70, always sorted
- **Preorder** (root, left, right): 50 30 20 40 70
- **Postorder** (left, right, root): 20 40 30 70 50
- **Level order:** 50 30 70 20 40, using a queue

```cpp
bool search(Node *r, int key) {
    while (r && r->key != key)
        r = key < r->key ? r->left : r->right;
    return r != nullptr;
}
```

### Deleting a node
1. Leaf: remove it.
2. One child: connect the child to the parent.
3. Two children: replace with the **inorder successor** (the smallest key in the right subtree), then delete that node.

Search is O(h), where h is the height. Balanced, h ≈ log n. If you insert sorted data, the tree becomes a list and h = n. **AVL trees** fix this with rotations, keeping the balance factor at −1, 0 or 1.

A **heap** is a complete binary tree where each parent is larger (max-heap) than its children. In an array the children of index i are 2i+1 and 2i+2.
?? Which traversal of a BST gives sorted output?
+ Inorder
- Preorder
- Postorder
- Level order
= Inorder visits left, root, right, and in a BST left is smaller and right is larger.
?? The worst-case search time in an unbalanced BST is:
+ O(n)
- O(log n)
- O(1)
- O(n log n)
= Inserting sorted data makes a chain, which is searched like a list.
?? The allowed balance factors in an AVL tree are:
+ -1, 0, 1
- 0 only
- -2 to 2
- 1, 2
= A larger difference triggers a rotation.
!! Insert 45, 15, 79, 90, 10, 55, 12 into a BST and give the inorder and preorder. :: 45 is the root; left 15 with left child 10, and 12 is the right child of 10; right 79 with left 55 and right 90. Inorder: 10 12 15 45 55 79 90. Preorder: 45 15 10 12 79 55 90.
?? The maximum number of nodes in a binary tree with 4 levels is:
+ 15
- 16
- 8
- 4
= 1 + 2 + 4 + 8 = 2⁴ − 1.
?? In a max heap, the largest element is at:
+ The root
- A leaf
- The last position
- The leftmost node
= Every parent is at least as large as its children.
!! How do you delete a node from a BST? :: A leaf: remove it. One child: put the child in its place. Two children: copy the inorder successor (the smallest value in the right subtree) into the node, then delete that successor, which has at most one child.
!! What are the four AVL rotations? :: LL: one right rotation. RR: one left rotation. LR: a left rotation on the child, then a right rotation. RL: a right rotation on the child, then a left rotation. The name says where the new node made the tree heavy.
## Sorting
| Algorithm | Best | Average | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Bubble (with flag) | O(n) | O(n²) | O(n²) | O(1) | yes |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | no |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | yes |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | yes |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) | no |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | no |

**Stable** means equal elements keep their original order.

### Merge sort
Split into halves until single elements remain, then merge two sorted halves by taking the smaller front element each time.

### Quick sort
Choose a **pivot**, put smaller elements on the left and larger on the right, then repeat on both sides. The worst case comes when the pivot is always the smallest or largest, for example the first element of already sorted data. A random pivot avoids this in practice.

### Which one?
Small or nearly sorted data: insertion. Guaranteed time or linked lists: merge. General arrays in memory: quick. Little extra memory with a guarantee: heap.
?? Which sort is stable and always O(n log n)?
+ Merge sort
- Quick sort
- Heap sort
- Selection sort
= It always splits in half and keeps equal items in order while merging.
?? The worst case of quick sort is:
+ O(n²)
- O(n log n)
- O(n)
- O(log n)
= It happens when the pivot is always the smallest or largest item, as with sorted data and a first-element pivot.
?? The best choice for nearly sorted data is:
+ Insertion sort
- Selection sort
- Heap sort
- Merge sort
= Each item moves only a little, so the time is close to O(n).
!! Show the first pass of bubble sort on 5, 1, 4, 2, 8. :: Compare 5 and 1: swap → 1 5 4 2 8. 5 and 4: swap → 1 4 5 2 8. 5 and 2: swap → 1 4 2 5 8. 5 and 8: no swap. After pass 1 the largest element is at the end.
?? How much extra memory does merge sort need for arrays?
+ O(n)
- O(1)
- O(n²)
- O(log n)
= Merging needs a second array of the same size.
?? Which sort does not compare items?
+ Counting sort
- Quick sort
- Heap sort
- Merge sort
= It counts how often each key occurs, so it can be faster than O(n log n) for small key ranges.
!! What is a stable sort and why does it matter? :: A stable sort keeps equal items in their original order. If students are sorted by name and then by marks with a stable sort, those with equal marks remain in name order. Merge and insertion sort are stable. Quick and heap sort normally are not.
!! Compare quick sort and merge sort. :: Both average O(n log n). Merge sort is also O(n log n) in the worst case and is stable, but needs O(n) memory. Quick sort can fall to O(n²), but sorts in place and is usually faster in practice because it uses the cache well.
## Graph traversal and hashing
### BFS and DFS
| | BFS | DFS |
|---|---|---|
| Uses | queue | stack or recursion |
| Order | level by level | as deep as possible |
| Good for | shortest path without weights | cycles, topological sort |

Both take **O(V + E)** with an adjacency list. Always mark nodes as *visited*, or cycles will run forever.

### Hashing
A **hash function** turns a key into an array index: `index = key % size`. Search, insert and delete take O(1) on average.

A **collision** is when two keys get the same index.
- **Chaining:** each slot keeps a linked list.
- **Open addressing:** try other slots. Linear probing checks i+1, i+2, …; quadratic probing checks i+1², i+2², …; double hashing uses a second hash function.

**Load factor** α = items / slots. When it gets large (often 0.7), make the table bigger and **rehash**. In the worst case, when all keys collide, search becomes O(n).
?? BFS uses which data structure?
+ Queue
- Stack
- Heap
- Set only
= Nodes are visited in the order they were found, level by level. DFS uses a stack.
?? In a hash table of size 10 with key % 10, which keys collide?
+ 25 and 45
- 25 and 46
- 10 and 11
- 7 and 8
= 25 % 10 and 45 % 10 are both 5.
?? The average search time in a good hash table is:
+ O(1)
- O(log n)
- O(n)
- O(n²)
= The key gives the position directly. It becomes O(n) only if many keys collide.
!! Insert 27, 18, 29, 28, 39 into a table of size 10 using linear probing with key % 10. :: 27→7, 18→8, 29→9. 28→8 is taken, 9 is taken, so it goes to 0. 39→9 is taken, 0 is taken, so it goes to 1. Final: 0:28, 1:39, 7:27, 8:18, 9:29.
?? Which finds the shortest path in an unweighted graph?
+ BFS
- DFS
- Inorder
- Heap sort
= BFS reaches every vertex by the fewest edges first.
?? A sparse graph is best stored as:
+ An adjacency list
- An adjacency matrix
- A stack
- A heap
= It takes O(V + E) space, while a matrix always takes V².
!! Compare BFS and DFS. :: BFS uses a queue, goes level by level, finds shortest unweighted paths and may need much memory. DFS uses a stack or recursion, goes deep first, needs less memory in wide graphs and suits cycle detection and topological sort. Both take O(V + E).
!! What is the difference between chaining and open addressing? :: Chaining keeps a list in every slot, so the table never fills up and deletion is easy, but links need memory. Open addressing stores all keys in the table and probes for another slot, which uses the cache well, but slows down badly as the table fills.
