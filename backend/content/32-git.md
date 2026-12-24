@id git | code SKILL | sem 9 | credits Skill
# Git, GitHub and Linux
The daily tools of every software team.
## Git and GitHub
Git saves the history of your project, so you can go back and work with others.

Working folder → `git add` → staging → `git commit` → local history → `git push` → GitHub

```bash
git init
git add .
git commit -m "Add login page"
git switch -c feature/quiz       # new branch
git push -u origin feature/quiz
```

### Team workflow
1. Make a branch for each task.
2. Commit small steps with clear messages.
3. Push and open a **pull request**.
4. A teammate reviews; then merge into `main`.

### Fixing mistakes
| Situation | Command |
|---|---|
| undo changes in a file | `git restore file` |
| remove from staging | `git restore --staged file` |
| undo a pushed commit safely | `git revert <id>` |
| see what happened | `git log --oneline` |

`git revert` adds a new commit, so it is safe on shared branches. `git reset --hard` and `git push --force` can destroy work.

A **merge conflict** happens when two people changed the same lines. Open the file, keep the right parts, remove the `<<<<` marks, then add and commit.

Put `node_modules` and `.env` in **.gitignore**. If a password was ever pushed, change it; deleting the file does not remove it from history.
?? Which command saves staged changes to history?
+ git commit
- git add
- git push
- git pull
= `git add` stages the changes first, and `git push` sends commits to the server.
?? A safe way to undo a pushed commit is:
+ git revert
- git reset --hard
- git push --force
- Delete the repo
= It adds a new commit that undoes the old one, so shared history stays the same.
?? Which file should not be committed?
+ .env
- README.md
- package.json
- index.html
= It holds passwords and keys. Add it to .gitignore.
!! Differentiate between git merge and git rebase. :: Merge joins two branches with a merge commit and keeps the real history. Rebase moves your commits on top of the other branch and gives a straight history, but rewrites commit ids. Do not rebase commits that others already use.
?? What does `git pull` do?
+ Fetches and merges remote changes
- Uploads commits
- Deletes a branch
- Creates a repository
= It is `git fetch` followed by a merge (or a rebase).
?? What is a pull request?
+ A request to review and merge a branch
- A copy of a repository
- A download
- A conflict
= Others can comment and test before the code joins main.
!! What is a merge conflict and how do you solve it? :: It happens when two branches change the same lines. Git marks both versions with <<<<<<<, ======= and >>>>>>>. Open the file, keep what is right, remove the marks, then `git add` the file and commit. Small, frequent merges make conflicts rare.
!! Explain the three areas of Git. :: The working directory holds your files as you edit them. The staging area holds the changes chosen for the next commit with `git add`. The repository holds the saved commits. This lets you commit only a part of your changes.
## Linux command line
| Task | Command |
|---|---|
| where am I | `pwd` |
| list, with hidden files | `ls -la` |
| change folder | `cd folder`, `cd ..` |
| make a folder | `mkdir -p a/b` |
| copy, move, delete | `cp`, `mv`, `rm` |
| read a file | `cat`, `less`, `tail -f log` |
| search in files | `grep -rn "error" .` |
| find files | `find . -name "*.c"` |

There is no recycle bin: check twice before `rm -r`.

### Pipes and redirection
```bash
cat access.log | grep 404 | wc -l     # count 404 lines
ls > files.txt                        # replace the file
echo "done" >> files.txt              # add to the end
```

### Permissions
`-rwxr-xr--` means owner rwx, group r-x, others r--. In numbers r = 4, w = 2, x = 1, so this is **754**.

```bash
chmod 755 run.sh
chown ali:students notes.txt
```

### Processes
`ps aux` lists them, `top` shows them live, `kill 1234` asks one to stop, and `kill -9 1234` forces it.

### Compile and run C
```bash
gcc hello.c -o hello -Wall
./hello
```
?? Permission rwxr-xr-- in numbers is:
+ 754
- 755
- 644
- 777
= rwx = 7, r-x = 5, r-- = 4.
?? What does `>>` do?
+ Adds to the end of a file
- Replaces the file
- Reads a file
- Joins two commands
= A single `>` would replace the old contents.
?? Which command shows the current folder?
+ pwd
- cd
- ls
- whoami
= "Print working directory". `ls` lists files and `cd` changes the folder.
!! Explain what `ps aux | grep node` does. :: `ps aux` prints all running processes. The pipe sends that output to `grep`, which keeps only the lines containing "node". The result shows the running Node.js processes (and often the grep command itself).
?? Which command searches for text inside files?
+ grep
- find
- ls
- cat
= `grep -r "TODO" .` searches all files under this folder. `find` looks for file names.
?? What does the pipe `|` do?
+ Sends the output of one command to the next
- Saves output in a file
- Runs a command in the background
- Ends a command
= `ls | wc -l` counts the listed items.
!! Explain Linux file permissions. :: Each file has rights for the owner, the group and others: read (4), write (2), execute (1). `chmod 640 file` gives the owner 6 (read and write), the group 4 (read) and others 0. On a folder, execute means permission to enter it.
!! What is the difference between an absolute and a relative path? :: An absolute path begins at the root and works from anywhere: /home/ali/notes.txt. A relative path begins at the present folder: ../notes.txt. A single dot means this folder and two dots mean its parent.
