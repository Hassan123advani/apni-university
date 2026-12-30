@id web | code CS102 | sem 1 | credits 2
# Web Technologies (Elective I)
Build real websites: structure, style, behaviour, server and database.
## HTML and CSS
HTML gives **structure** and CSS gives **style**. Use *semantic* tags, because screen readers and search engines understand them: `header`, `nav`, `main`, `article`, `footer`.

```html
<form action="/signup" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>
  <button>Create account</button>
</form>
```

### Selectors and priority
Inline style > `#id` > `.class` > `element`. If equal, the **last** rule wins.

### Box model
Content → padding → border → margin. With `box-sizing: border-box`, the width includes padding and border.

### Layout
- **Flexbox:** one direction, a row *or* a column.
- **Grid:** rows *and* columns.

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}
@media (max-width: 600px) { nav { display: none; } }
```

`position: relative` moves from its own place, `absolute` from the nearest positioned parent, `fixed` stays on screen, and `sticky` sticks while scrolling.
?? Which selector has the highest priority?
+ #header
- .header
- header
- *
= An id beats a class, and a class beats an element name.
?? Which layout is best for rows and columns together?
+ Grid
- Flexbox
- Float
- Inline
= Grid controls both directions at once. Flexbox is for a single row or column.
?? With border-box, `width: 200px; padding: 20px` gives a total width of:
+ 200px
- 240px
- 220px
- 180px
= The padding is counted inside the width. With content-box the total would be 240px.
!! Differentiate between GET and POST in forms. :: GET puts the data in the URL, can be bookmarked and cached, has a length limit and is for reading. POST sends the data in the body, is not shown in the URL, has no practical limit and is for changing data. Neither one encrypts; only HTTPS does.
?? Which tag is right for the main menu of a site?
+ <nav>
- <div>
- <menu-bar>
- <span>
= Semantic tags tell browsers and screen readers what the part is for.
?? What do media queries do?
+ Apply styles for certain screen sizes
- Load videos
- Query a database
- Play sound
= `@media (max-width: 600px)` applies only on narrow screens.
!! Explain the CSS box model. :: Every element is a box. From inside to outside: content, padding, border, margin. Padding is space inside the border and takes the background. Margin is space outside it. `box-sizing: border-box` makes width include padding and border.
!! Compare position relative, absolute, fixed and sticky. :: Relative: moves from its normal place and keeps its space. Absolute: is placed inside the nearest positioned parent and leaves the flow. Fixed: stays at the same place of the screen. Sticky: scrolls normally until a limit, then stays.
## JavaScript and the DOM
```js
const list = document.querySelector('#todos');
document.querySelector('#add').addEventListener('click', () => {
  const li = document.createElement('li');
  li.textContent = document.querySelector('#text').value;
  list.append(li);
});
```

Use `textContent` for user text. `innerHTML` would run HTML typed by a visitor, which is an XSS attack.

### Must know
- `let` and `const` live in a block; `var` lives in the function and is hoisted.
- `===` compares value and type: `'5' == 5` is true, `'5' === 5` is false.
- A **closure** is a function that remembers the variables around it.

### Asynchronous code
JavaScript runs on one thread. Slow work is given to the browser, and the **event loop** runs the callback later.

```js
async function load() {
  try {
    const res = await fetch('/api/students');
    if (!res.ok) throw new Error(res.status);
    console.log(await res.json());
  } catch (e) { console.error('Could not load', e); }
}
```

`fetch` rejects only on network failure, so check `res.ok` for 404 and 500.
?? What is `'5' === 5`?
+ false
- true
- undefined
- Error
= `===` compares type as well. A string and a number are different types.
?? Which is safe for showing user text?
+ textContent
- innerHTML
- document.write
- eval
= `innerHTML` would run HTML that a user typed, which allows XSS.
?? What does `await` do?
+ Waits for a promise without blocking the page
- Stops the browser
- Creates a thread
- Repeats a function
= Other code and clicks still work while the result is on its way.
!! What is a closure? Give an example. :: A closure is a function together with the variables of the scope where it was created. Example: `function counter(){ let n = 0; return () => ++n; }`. Each call of the returned function increases the same private n: 1, 2, 3.
?? Which declares a variable that cannot be assigned again?
+ const
- let
- var
- static
= The contents of a const object can still change, but the name stays tied to it.
?? What does `[1,2,3].map(x => x * 2)` return?
+ [2, 4, 6]
- 12
- [1, 2, 3]
- undefined
= `map` builds a new array from the result of each call.
!! Differentiate between var, let and const. :: `var` belongs to the whole function and is hoisted as undefined. `let` and `const` belong to their block and cannot be used before their line. `const` must get a value and cannot be reassigned. Use const by default and let when the value changes.
!! What is event delegation? :: One listener on a parent handles events of all its children, because events bubble up. `event.target` tells which child was clicked. It needs fewer listeners and also works for items added later.
## Backend, REST and databases
A **server** receives a request, checks it, talks to the database and sends a response.

### REST
| Method | Path | Action | Success |
|---|---|---|---|
| GET | /students | list | 200 |
| GET | /students/7 | one | 200 |
| POST | /students | create | 201 |
| PATCH | /students/7 | update | 200 |
| DELETE | /students/7 | delete | 204 |

```js
app.post('/students', async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });
  const r = await db.query('INSERT INTO students(name,email) VALUES($1,$2) RETURNING *', [name, email]);
  res.status(201).json(r.rows[0]);
});
```

The `$1, $2` placeholders stop **SQL injection**. Never join user text into a query.

### Login
Store a password **hash** (bcrypt, scrypt or Argon2), never the password. After login the server gives a session cookie marked `HttpOnly`, `Secure` and `SameSite`.

**Authentication** asks who you are; **authorization** asks what you may do. Check both on the server, because anything in the browser can be changed by the user.
?? Which status means "created"?
+ 201
- 200
- 301
- 404
= 200 means OK, 201 means a new resource was made.
?? How do you stop SQL injection?
+ Use parameterized queries
- Use GET
- Hide the form
- Use more CSS
= The value is sent apart from the SQL, so it can never become a command.
?? Passwords should be stored as:
+ A salted slow hash
- Plain text
- Base64
- MD5 without salt
= bcrypt, scrypt and Argon2 are slow on purpose, so guessing takes long.
!! Differentiate between a session and a JWT. :: A session keeps the data on the server and gives the browser only an id, so logging a user out at once is easy. A JWT carries signed data in the token itself, so the server need not store it, but it stays valid until it expires. A JWT is signed, not encrypted, so do not put secrets in it.
?? Which HTTP method should be used to change part of a record?
+ PATCH
- GET
- HEAD
- OPTIONS
= PUT replaces the whole record. GET must never change data.
?? Status 401 means that the user:
+ Is not logged in
- Has no permission
- Asked for a missing page
- Sent too much data
= 403 is for a user who is known but not allowed.
!! What makes an API RESTful? :: Resources have addresses such as /students/5. HTTP methods say what to do: GET, POST, PUT, PATCH, DELETE. Each request carries all it needs, because the server keeps no client state. Status codes tell the result, and data is usually JSON.
!! What is CORS? :: Browsers stop a page from reading replies of another origin (scheme, host and port). CORS headers such as `Access-Control-Allow-Origin` let the server name the origins it allows. It protects users in browsers. It is not a login system.
## React basics
React builds the page from **components**, which are functions that return JSX.

```jsx
function Counter({ start }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN(c => c + 1)}>Clicked {n} times</button>;
}
```

- **Props** come from the parent and are read-only.
- **State** belongs to the component. Changing it draws the component again.
- Never change state directly: use `setItems([...items, x])`, not `items.push(x)`.

### Lists
```jsx
{students.map(s => <li key={s.id}>{s.name}</li>)}
```
`key` tells React which item is which. Do not use the index if the order can change.

### Effects
`useEffect(() => { … }, [id])` runs after drawing, when `id` changes. `[]` means once after the first draw. Return a function to clean up timers and listeners. Do not use an effect for something you can calculate while drawing.

**Next.js** adds routing, server rendering and API routes on top of React.
?? What does a component do when its state changes?
+ Renders again
- Reloads the page
- Deletes itself
- Nothing
= React compares the new output with the old and updates only what changed.
?? Props are:
+ Read-only data from the parent
- Private state
- CSS rules
- Database rows
= A child must not change them. It asks the parent through a function.
?? Why does a list item need a key?
+ To let React match items between renders
- For styling
- For security
- To sort the list
= Without a stable key, state can end up on the wrong item after a change.
!! Differentiate between props and state. :: Props are passed by the parent, cannot be changed by the component and configure it. State is created inside the component, changes through its setter and represents what changes over time. A change in either one causes a render.
?? What does the empty array do in `useEffect(fn, [])`?
+ Runs the effect after the first render only
- Runs it on every render
- Never runs it
- Runs it on every click
= The array lists values to watch, and here there are none.
?? Which is the right way to update state?
+ setCount(count + 1)
- count = count + 1
- count++
- this.count = 1
= Changing the variable directly does not tell React to render again.
!! What is the virtual DOM? :: A light copy of the page kept in memory. When state changes, React builds a new copy, compares it with the old one and changes only the parts of the real DOM that differ. Changing the real DOM is the slow part, so this keeps updates small.
!! What does "lifting state up" mean? :: When two components need the same data, keep it in their nearest common parent and pass it down as props, with a function to change it. Both then always show the same value.
