import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacy policy", description: "What Apni University stores about you, why, and how to delete it." };

const PARTS: [string, React.ReactNode[]][] = [
  ["What we store", ["Your name, email, university, semester and account type, which you give when you join.", "Your progress, quiz scores, lab code, bookings, teams, and the teachers you follow.", "The messages, photos, voice notes, videos and notes that you send or publish.", "For teachers who earn: the payment details they write. These are encrypted, and only the site admins can read them.", "Passwords are stored only as a scrambled hash. We cannot read them."]],
  ["If you continue with Google", ["Google gives us your name and email address, and confirms that the email is yours. We use them only to create your account and log you in.", "We do not get your Google password, contacts, files or emails, and we do not post anything for you.", "We never sell Google data, use it for advertising, or use it to train AI."]],
  ["Who can see it", ["Other users see your name, university, semester, points and role, and what you write in groups or publish.", "Private chats are visible to the people in them. If someone reports a message, the admins see that message.", "Admins see your email and can block an account that breaks the rules."]],
  ["Services that help run the site", ["Vercel shows the website, Render runs the server, and MongoDB Atlas holds the database.", "Code you run in the compiler or labs is sent to Compiler Explorer, Wandbox or Judge0. Your name is not sent, so keep private data out of your code.", "When the AI tutor is switched on, your question and the matching notes are sent to the AI service, normally Google Gemini.", "Videos play from YouTube, and meetings open in Google Meet or Jitsi. Their own privacy rules apply there."]],
  ["Cookies", ["One cookie keeps you logged in for up to 30 days. Your browser also remembers small things such as your last code. There are no advertising or tracking cookies."]],
  ["Delete your data", [<>Open <Link className="link" href="/profile" key="p">your profile</Link> and choose “Delete my account”. Your profile, scores, messages, uploads and channel are removed at once. A record of income payments may stay, without your name.</>, "You can also ask at the support email shown on the Google sign-in screen."]],
];
export default function Privacy() {
  return <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-16"><p className="mb-6"><Link className="link" href="/">Apni University</Link></p><h1>Privacy policy</h1><p className="mt-3 text-soft">Last changed on 25 December 2026</p><p className="mt-5 text-lg">Apni University is a free study site for BSCS students. We store what the site needs to work, and nothing for advertising.</p>
    {PARTS.map(([title, items]) => <section key={title} className="mt-9"><h2>{title}</h2><ul className="mt-3 grid list-disc gap-2 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></section>)}
    <p className="mt-10">If this policy changes in an important way, we will say so on the site. Younger than 13? Please use the site with a parent or teacher.</p></main>;
}
