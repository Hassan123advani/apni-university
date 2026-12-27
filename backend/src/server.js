import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { PORT, FRONTEND_URLS } from './config.js';
import { connect, close, c } from './db.js';
import { seed } from './seed.js';
import { setIo, verify } from './lib.js';
import { loadUser } from './auth.js';
import { isPupil } from './safety.js';
import { canOpen, r as chat } from './routes/chat.js';
import { r as auth } from './routes/auth.js';
import { r as learn } from './routes/learn.js';
import { r as quizzes, examLock } from './routes/quizzes.js';
import { r as code } from './routes/code.js';
import { r as ai, WITH_PICTURES } from './routes/ai.js';
import { r as books } from './routes/books.js';
import { r as files } from './routes/files.js';
import { r as tools } from './routes/tools.js';
import { r as mentor } from './routes/mentor.js';
import { r as hackathons } from './routes/hackathons.js';
import { r as google } from './routes/google.js';
import { r as channels } from './routes/channels.js';
import { r as classroom } from './routes/classroom.js';
import { r as admin } from './routes/admin.js';

try { await connect(); } catch (e) {
  // Say plainly what is wrong. The message never contains the link or the password.
  console.error('DATABASE:', /auth/i.test(e.message) ? 'MongoDB refused the login. Check that the database user exists and MONGODB_PASSWORD matches it.' : e.message);
  process.exit(1);
}
await seed();

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.get(['/', '/healthz'], (_q, res) => res.json({ ok: true, service: 'campussaathi-backend' }));
// Requests that change data must come from our own site.
app.use((q, res, next) => ['GET', 'HEAD'].includes(q.method) || !q.headers.origin || FRONTEND_URLS.includes(q.headers.origin) ? next() : res.status(403).json({ error: 'Request blocked: unknown website' }));
const json = express.json({ limit: '300kb' });
app.use(cookieParser(), (q, res, next) => WITH_PICTURES.test(q.path) ? next() : json(q, res, e => { q.body ??= {}; next(e); }));
app.use('/api', loadUser, examLock, auth, google, channels, classroom, learn, quizzes, code, ai, tools, books, files, chat, mentor, hackathons, admin);
app.use((_q, res) => res.status(404).json({ error: 'Not found' }));
app.use((e, _q, res, _next) => {
  const status = e.status || 500; if (e.type === 'entity.too.large') e.message = 'This is too big to send. Use a smaller picture.';
  if (status === 500) console.error(e);
  if (res.headersSent) return res.end();
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server. Try again.' : e.message });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: FRONTEND_URLS } });
setIo(io);
io.use(async (s, next) => {
  const t = verify(s.handshake.auth?.token), u = t?.socket && await c('users').findOne({ _id: t.socket });
  if (!u || u.banned) return next(new Error('unauthorized'));
  s.data.user = { _id: u._id, name: isPupil(u) ? u.name.trim().split(/\s+/)[0] : u.name, role: u.role, level: u.level, grade: u.grade, checked: u.checked }; next();
});
io.on('connection', s => {
  s.join('user:' + s.data.user._id);
  s.on('open', async roomId => { try { if (typeof roomId === 'string' && await canOpen(s.data.user, roomId)) { for (const x of s.rooms) if (x.startsWith('room:')) s.leave(x); s.join('room:' + roomId); } } catch (e) { console.error(e); } });
  s.on('typing', roomId => { if (s.rooms.has('room:' + roomId)) s.to('room:' + roomId).emit('typing', { roomId, name: s.data.user.name }); });
});
server.keepAliveTimeout = 120000; server.headersTimeout = 125000; // the proxies in front of us keep connections open, and must not find them closed
server.listen(PORT, () => console.log(`Backend ready: http://localhost:${PORT}`));
const stop = async () => { io.close(); server.close(); await close(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
process.on('message', m => { if (m === 'stop') stop(); }); // used by the tests
