// School students are children. These rules keep strangers away from them, whatever the pages of the site show.
import { c } from './db.js';
import { fail } from './lib.js';
import { publicUser } from './auth.js';

/** Class 1 to 8: books, lessons, quizzes and the AI. No chat, no mentors, no live sessions. */
export const isChild = u => !!u?.grade && u.grade < 9;
/** Everybody up to Matric or O Level. */
export const isPupil = u => !!u?.grade && u.grade < 11;
/** The adults who may teach and talk to pupils: an admin, or a teacher whom an admin has checked, by hand or by verifying the channel. */
export const trusted = async u => u?.role === 'admin' || (u?.role === 'teacher' && (u.checked === true || !!await c('channels').findOne({ ownerId: u._id, verified: true, hidden: { $ne: true }, closed: { $ne: true } }, { projection: { _id: 1 } })));
export const trustedIds = async () => [...await c('channels').distinct('ownerId', { verified: true, hidden: { $ne: true }, closed: { $ne: true } }), ...await c('users').distinct('_id', { $or: [{ role: 'admin' }, { role: 'teacher', checked: true }] })];
/** Private chat. Anybody can say that they are in class 9, so a pupil has private chats only with trusted adults. */
export async function canTalk(a, b) {
  if (isChild(a) || isChild(b) || (isPupil(a) && isPupil(b))) return false;
  return isPupil(a) ? trusted(b) : isPupil(b) ? trusted(a) : true;
}
/** Everything where people meet other people. */
export const social = (q, _res, next) => !q.user ? fail(401, 'Please log in first') : isChild(q.user) ? fail(403, 'Chat and live sessions open from class 9') : next();
/** What others see of a person. Of a pupil: the first name and the class, not the school. */
export const card = u => isPupil(u) ? { ...publicUser(u), name: u.name.trim().split(/\s+/)[0], university: '', board: null, bio: '', skills: '' } : publicUser(u);
