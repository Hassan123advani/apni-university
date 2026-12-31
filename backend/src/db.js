import { MongoClient } from 'mongodb';
import os from 'node:os';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { MONGODB_URI, PROD } from './config.js';

let client, local;
export let db;
/** Collection shortcut: c('users') */
export const c = name => db.collection(name);

export async function connect() {
  let uri = MONGODB_URI;
  if (!uri) {
    if (PROD) throw new Error('MONGODB_URI is required in production');
    // No Atlas account yet: run a private MongoDB on this computer. Data survives restarts.
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    const dbPath = process.env.LOCAL_DB_PATH || path.join(os.homedir(), '.campussaathi', 'db');
    mkdirSync(dbPath, { recursive: true });
    console.log('Local MongoDB start ho raha hai (pehli dafa download hoga)...');
    local = await MongoMemoryServer.create({ binary: { version: '7.0.24' }, instance: { dbPath, storageEngine: 'wiredTiger', launchTimeout: 90000 } });
    uri = local.getUri();
  }
  client = new MongoClient(uri, { maxPoolSize: 20 });
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'campussaathi');
  await indexes();
}
export async function close() { await client?.close(); await local?.stop({ doCleanup: false }); }

async function indexes() {
  const ix = (n, k, o = {}) => c(n).createIndex(k, o);
  await Promise.all([
    ix('users', { email: 1 }, { unique: true }), ix('users', { points: -1 }),
    ix('logins', { expiresAt: 1 }, { expireAfterSeconds: 0 }), ix('logins', { userId: 1 }),
    ix('limits', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ix('codes', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ix('topics', { subjectId: 1, order: 1 }), ix('topics', { track: 1 }), ix('subjects', { track: 1 }), ix('topics', { title: 'text', notes: 'text' }, { weights: { title: 8 } }),
    ix('videos', { topicId: 1 }), ix('videos', { subjectId: 1 }),
    ix('mcqs', { topicId: 1 }), ix('mcqs', { subjectId: 1 }),
    ix('quizzes', { userId: 1, finishedAt: -1 }), ix('quizzes', { workId: 1 }, { sparse: true }), ix('progress', { userId: 1 }),
    ix('submissions', { userId: 1, labId: 1, createdAt: -1 }),
    ix('messages', { roomId: 1, createdAt: -1 }), ix('rooms', { members: 1, lastAt: -1 }),
    ix('requests', { status: 1, createdAt: -1 }), ix('requests', { juniorId: 1 }), ix('requests', { seniorId: 1 }),
    ix('meetings', { startsAt: 1 }), ix('meetings', { attendees: 1 }),
    ix('teams', { hackathonId: 1 }), ix('teams', { hackathonId: 1, 'members.id': 1 }, { unique: true }),
    ix('teams', { code: 1 }, { unique: true }),
    ix('notifications', { userId: 1, createdAt: -1 }), ix('chunks', { fileId: 1, n: 1 }, { unique: true }),
    ix('awards', { userId: 1 }), ix('channels', { ownerId: 1 }, { unique: true }), ix('channels', { followers: -1 }),
    ix('follows', { channelId: 1 }), ix('follows', { userId: 1 }), ix('posts', { channelId: 1, createdAt: -1 }), ix('posts', { topicId: 1 }),
    ix('earnings', { month: 1 }), ix('earnings', { channelId: 1 }),
    ix('attendance', { classId: 1, day: 1 }), ix('attendance', { userId: 1, classId: 1, day: 1 }),
    ix('classes', { ownerId: 1 }), ix('classes', { code: 1 }, { unique: true, sparse: true }), ix('classmembers', { classId: 1 }), ix('classmembers', { userId: 1 }), ix('classwork', { classId: 1, createdAt: -1 }),
    ix('handins', { classId: 1 }), ix('handins', { workId: 1 }), ix('handins', { userId: 1 }), ix('files', { expiresAt: 1 }, { expireAfterSeconds: 0 }), ix('chunks', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ix('decks', { userId: 1, createdAt: -1 }), ix('watches', { postId: 1 }), ix('watches', { userId: 1 }), ix('watches', { expiresAt: 1 }, { expireAfterSeconds: 0 }), ix('watchdays', { channelId: 1, day: -1 }),
  ]);
}
