# Apni University (اپنی یونیورسٹی)

School, college and the whole BSCS degree in one place: notes, official textbooks, video lectures, important questions, quizzes, exams, coding labs, an AI tutor, and seniors who help juniors live. Free and open source.

Website: https://apni-university.vercel.app

**Roman Urdu guide: [GUIDE.md](GUIDE.md)**

## What is inside

| Part | What it does |
|---|---|
| School and college | Class 9 to 12 for every board of Pakistan (Sindh, Punjab, Federal, KP, Balochistan, Aga Khan) and Cambridge O and A Level: 126 books, 1,420 chapters in the order of each board, with notes, important questions and quizzes, and Urdu video lectures for 1,304 of them. Each student sees the class, board and group chosen at sign-up |
| Textbooks | 583 official books of the Sindh, Punjab and Balochistan boards for class 1 to 12, and 394 official syllabi, model papers and guides. The site keeps only the links of the boards, never a copy |
| Book reader | A textbook opens inside the site, page by page, from the board's own public file (PDF.js, Google Drive API). The 340 papers of the Aga Khan Board open the same way from its file server. The Sindh board lets nobody show its books on another site, so a student saves them there once and brings all the files in together. Beside the page sits the AI: it sees the open page, explains it, solves a question that the student marks, makes a quiz from the page, and opens other pages. "Page 45", "chapter 3" or "exercise 3.2 question 5" work by typing and by voice, in English, Roman Urdu, Urdu and Hindi script. Students can also open their own PDFs, which stay in their browser |
| AI study tools | Answers marked like by a board examiner (typed or photographed), flashcards with spaced repetition, mind maps, short notes, practice papers with a key, oral exams by voice, corrected essays and letters, a word helper, and a day-by-day study plan |
| University | 26 BSCS courses, 95 topics, each with notes, important questions with model answers, a quiz and (for 87 topics) video lectures |
| 3D video lessons | One animated lesson for each of the 95 topics, with a recorded voice and captions in Urdu and English. They run inside the website ([how they are made](tools/lessons/README.md)) |
| Quizzes | 475 MCQs with a reason for every answer, mixed on each try, timed, marked on the server |
| Coding labs | 40 problems checked with test cases, 5 of them in SQL |
| Compiler | C, C++, Java, Python, JavaScript, SQL, C#, Go, PHP, Rust, and an HTML/CSS/JS page preview |
| AI tutor | Any OpenAI-compatible service (Gemini by default), answers in English, Roman Urdu, Urdu or Sindhi using the course notes. It takes photos of questions and speech, and reads answers aloud. Without a key it answers from the notes |
| Classroom | A teacher makes a class and shares its code. Homework with photos, files, links and questions from the chapters; quizzes that mark themselves, also as a strict exam; notes. Learners hand in photos of their notebook, files or text, and see only their own work, marks and private comments. The teacher marks one after the other or types a list for a paper test, sees which answers have the same words and which questions the class did not know, lets the AI suggest marks, and downloads the mark book for Excel |
| Teacher channels | Teachers post videos and notes, get followers and chat with them. Every video shows its views and real watch time, to learners and to the teacher, who also gets a daily graph. An admin verifies teachers, sets a monthly rate per 1,000 active followers and keeps the payment record (the site never moves money) |
| Sign in | Email and password, or Continue with Google, as a learner or a teacher |
| Mentorship | A junior asks, a senior accepts with a time, both get a meeting link (Google Meet or Jitsi) |
| Live sessions | Open workshops with limited seats |
| Hackathons | Solo or team, team code, submission, judging, ranking |
| Chat | Groups and private chat with text, photos and voice notes, reporting and moderation |
| Child safety | Class 1 to 8 have no chat, mentors or live sessions. Class 9 and 10 can talk in private only with teachers that an admin has verified, and class 1 to 10 can join only the classes of such teachers. Others never see their full name or school (`backend/src/safety.js`) |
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
- `backend/content/school/`: chapters of every board (`syllabus.txt`), notes in small pieces that the chapters share (`notes/`), boards, and links to books and papers. `scripts/build_books.py` and `scripts/build_papers.py` collect the links again each year. Lectures from YouTube stand in `videos.txt`, and `scripts/build_school_videos.py` checks them.
- `frontend/`: Next.js 16 and Tailwind CSS 4. Pages are in `src/views`, shared parts in `src/components`.

The browser calls `/api` on the website, which passes it to the backend, so the login cookie stays first-party. Live chat connects to the backend directly.

```
cd backend
npm test                            # every feature, with a private database (compiler tests need internet)
node scripts/check-content.mjs      # checks the content files
cd ../frontend
npm test                            # the orders that the book reader understands
```

The book reader needs a Google API key for the Drive API, limited to the address of the website (Admin > Settings > Textbook reader shows the steps). Without it the books open in Google's own viewer. `frontend/scripts/pdfjs.mjs` puts PDF.js into `public/pdfjs` before each build and changes two lines of it, so that a book of 50 MB opens without loading every page. Google takes some seconds before each answer, so `frontend/src/lib/blocks.ts` asks for big blocks, for several at once, and ahead of the reader. A chart that comes as a picture becomes a PDF with one page (`frontend/src/lib/onepage.ts`), and a downloaded file finds its book by its name (`frontend/src/lib/bookfile.ts`). `backend/scripts/build_books.py` and `build_papers.py` collect the links again when a school year starts. What the site says to the AI is in `backend/src/prompts.js` and `backend/src/tools.js`.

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
