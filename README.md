# Apni University (اپنی یونیورسٹی)

The whole BSCS degree in one place: notes, video lectures, important questions, quizzes, coding labs, an AI tutor, and seniors who help juniors live. Free and open source.

Website: https://apni-university.vercel.app

**Roman Urdu guide: [GUIDE.md](GUIDE.md)**

## What is inside

| Part | What it does |
|---|---|
| Subjects | 26 courses, 95 topics, each with notes, important questions with model answers, a quiz and (for 87 topics) video lectures |
| 3D video lessons | One animated lesson for each of the 95 topics, with a recorded voice and captions in Urdu and English. They run inside the website ([how they are made](tools/lessons/README.md)) |
| Quizzes | 475 MCQs with a reason for every answer, mixed on each try, timed, marked on the server |
| Coding labs | 40 problems checked with test cases, 5 of them in SQL |
| Compiler | C, C++, Java, Python, JavaScript, SQL, C#, Go, PHP, Rust, and an HTML/CSS/JS page preview |
| AI tutor | Any OpenAI-compatible service (Gemini by default), answers in English or Roman Urdu using the course notes. Without a key it answers from the notes |
| Teacher channels | Teachers post videos and notes, get followers and chat with them. An admin verifies teachers, sets a monthly rate per 1,000 active followers and keeps the payment record (the site never moves money) |
| Sign in | Email and password, or Continue with Google, as a learner or a teacher |
| Mentorship | A junior asks, a senior accepts with a time, both get a meeting link (Google Meet or Jitsi) |
| Live sessions | Open workshops with limited seats |
| Hackathons | Solo or team, team code, submission, judging, ranking |
| Chat | Groups and private chat with text, photos and voice notes, reporting and moderation |
| Admin | Content editor, videos, quiz questions, people, reports and keys |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer. On Windows double-click `START.bat`. Elsewhere:

```
node start.mjs
```

Then open http://localhost:3000. The admin email and password are in `backend/.env`, made on the first run. The first run also downloads a local MongoDB (about 600 MB), unless you put a `MONGODB_URI` in `backend/.env`. Use `node start.mjs --dev` while changing the code.

## Structure

- `backend/`: Express 5, Socket.io and MongoDB. Routes are in `src/routes`, tests in `test`.
- `backend/content/`: all notes, questions, labs and videos as plain files. They load into the database when they change.
- `frontend/`: Next.js 16 and Tailwind CSS 4. Pages are in `src/views`, shared parts in `src/components`.

The browser calls `/api` on the website, which passes it to the backend, so the login cookie stays first-party. Live chat connects to the backend directly.

```
cd backend
npm test                            # every feature, with a private database (compiler tests need internet)
node scripts/check-content.mjs      # checks the content files
```

## Put it online

1. **Database**: a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas). Allow access from anywhere (0.0.0.0/0), because Render's free servers have no fixed address. Copy the connection string.
2. **Backend on Render**: New > Blueprint > this repository. Fill in `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `FRONTEND_URL` (the Vercel address).
3. **Frontend on Vercel**: import this repository, set the root directory to `frontend` and `NEXT_PUBLIC_API_URL` to the Render address.

Free plans have limits: Render sleeps after 15 quiet minutes and takes up to a minute to wake (reading and video lessons work meanwhile, accounts and quizzes wait for it), and Atlas holds 512 MB, so put long videos on YouTube as unlisted.

## Add or fix content

Each file in `backend/content` is one subject:

```
@id oop | code CS-102 | sem 2 | credits 3+1
# Object Oriented Programming
One line about the subject.
## Topic title
Notes in Markdown.
?? Quiz question
+ Right option
- Wrong option
- Wrong option
= Why it is right
!! Important question :: Model answer
```

In `backend`, run `node scripts/check-content.mjs`, then `node scripts/export-catalog.mjs`. The second one puts a copy of the courses into the website, so that subjects, topics and videos open at once even while the backend sleeps (`npm test` fails when the copy is old). Then send a pull request. Videos are listed in `scripts/build_videos.py`, labs in `scripts/build_labs.py`. Topics that an admin edits on the site are never overwritten by these files.

## Good to know

- Student code runs in the sandboxes of public services (Compiler Explorer, with Wandbox and Judge0 as backup), never on our server. For heavy use add your own Judge0 key in Admin > Settings.
- Video lectures are embedded from YouTube and belong to their channels.
- The notes and questions were written with the help of AI. If you find a mistake, please open an issue.

Licence: [MIT](LICENSE)
