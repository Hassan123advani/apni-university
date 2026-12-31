"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { googleSite } from "@/lib/drive";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { startFrom, StudyFields, studyBody } from "./Study";
import { Form, Loading, Text } from "./ui";

/** Google sign-in. It shows once an admin has added the Google key in Settings. */
function Google({ next, as }: { next: string; as?: string }) {
  const { config } = useSession(); if (!config?.googleLogin) return null;
  return <div className="mt-6"><a className="btn btn-line w-full !bg-white" href={"/api/auth/google?" + new URLSearchParams({ next, site: googleSite(), ...(as && { as }) })}><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.500h11.800c-.5 2.700-2.100 5-4.400 6.600v5.500h7.100c4.200-3.900 6.500-9.500 6.500-16.100z" /><path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.400l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.900-12.300-9H4.400v5.700C8 41.100 15.400 46 24 46z" /><path fill="#FBBC05" d="M11.700 28.200a13.200 13.200 0 0 1 0-8.400v-5.700H4.400a22 22 0 0 0 0 19.800z" /><path fill="#EA4335" d="M24 10.800c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.200 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.300 5.700c1.800-5.100 6.600-9 12.300-9z" /></svg>Continue with Google</a><p className="mt-5 text-center text-soft">or use your email</p></div>;
}
const GOOGLE: Record<string, string> = { failed: "Google login did not finish. Try again.", off: "Google login is not switched on yet. Use your email.", blocked: "This account has been blocked by an admin." };
const KINDS: [string, string, string][] = [["student", "Learner", "School, college or university"], ["teacher", "Teacher", "Classrooms, assignments, marks and a teaching channel"]];
function Kind({ value, set }: { value: string; set: (v: string) => void }) {
  return <fieldset><legend className="mb-1 font-bold">Account type</legend><div className="grid gap-2 sm:grid-cols-2">{KINDS.map(([k, t, d]) => <label key={k} className="flex cursor-pointer gap-3 rounded border-[1.5px] border-[#8590ae] p-3 has-checked:border-ink has-checked:bg-[#e9eefb]"><input type="radio" name="role" value={k} checked={value === k} onChange={() => set(k)} className="mt-1 size-4 accent-ink" /><span><strong className="block text-ink">{t}</strong><span className="text-[.9375rem] text-soft">{d}</span></span></label>)}</div></fieldset>;
}

/** Only ever return to a page of this site. */
function useNext() { const n = useSearchParams().get("next") || ""; return /^\/(?![/\\])/.test(n) ? n : "/dashboard"; }
function useEnter(sync = false) {
  const router = useRouter(), target = useNext(), next = sync ? '/api/drive/connect?next=' + encodeURIComponent(target) + '&site=' + googleSite() : target, { user, setUser } = useSession();
  useEffect(() => { if (user) { if (next.startsWith('/api/drive/connect?')) window.location.replace(next); else router.replace(next); } }, [user, next, router]);
  return { next, setUser };
}
export function Login() {
  const [sync,setSync] = useState(false), { next, setUser } = useEnter(sync), { slow, config } = useSession(), google = GOOGLE[useSearchParams().get("google") || ""];
  return <><h1 className="!text-3xl">Log in</h1>{slow && <p className="mt-3 text-soft">The server is waking up. This can take up to a minute.</p>}{google && <p role="alert" className="mt-3 font-bold text-[#b3233f]">{google}</p>}{config?.googleLogin && <label className="mt-4 flex items-start gap-3 rounded-xl bg-desk p-3 text-sm"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" checked={sync} onChange={e => setSync(e.target.checked)} />
      <span><strong className="block">Connect my Google Drive after login</strong>Save tutor chats, bookmarks and whiteboard drafts in private app storage. Use the same Google email. Optional.</span></label>}<Google next={next} />
    <Form className="mt-6" button="Log in" busy="Logging in…" run={async v => setUser((await api<{ user: Me }>("/login", { body: v })).user)}>
      <Text label="Email" name="email" type="email" autoComplete="email" required /><Text label="Password" name="password" type="password" autoComplete="current-password" required /></Form>
    <p className="mt-6">New here? <Link className="link" href={"/signup?next=" + encodeURIComponent(next)}>Create an account</Link></p><p className="mt-2"><Link className="link" href="/reset">Forgot your password?</Link></p></>;
}
export function Signup() {
  const { next, setUser } = useEnter(), { config, slow, toast } = useSession(), [email, setEmail] = useState(""), [sent, setSent] = useState(""), params = useSearchParams(), [role, setRole] = useState(params.get("as") === "teacher" ? "teacher" : "student");
  const verify = config?.emailVerification;
  return <><h1 className="!text-3xl">Create your account</h1>{slow && <p className="mt-3 text-soft">The server is waking up. This can take up to a minute.</p>}<Google next={next} as={role} />
    <Form className="mt-6" button={verify && sent !== email ? "Send code to my email" : "Create account"} run={async v => {
      if (verify && sent !== v.email) { await api("/signup-code", { body: { email: v.email } }); setSent(v.email); toast("We sent a code to your email"); return; }
      setUser((await api<{ user: Me }>("/signup", { body: studyBody(v) })).user);
    }}>
      <Kind value={role} set={setRole} />
      <Text label="Full name" name="name" autoComplete="name" required maxLength={60} />
      <Text label="Email" name="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} hint={config?.domains ? "Use an email ending in " + config.domains : undefined} />
      {role === "teacher" ? <Text label="Where you teach" name="university" autoComplete="organization" required maxLength={120} /> : <StudyFields start={startFrom(params.get("class"))} />}
      <Text label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} hint="At least 8 characters" />
      {verify && sent === email && sent && <Text label="Code from your email" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} />}
    </Form><p className="mt-5 text-soft">By creating an account you accept our <Link className="link" href="/privacy">privacy policy</Link>.</p><p className="mt-6">Already have an account? <Link className="link" href={"/login?next=" + encodeURIComponent(next)}>Log in</Link></p></>;
}
export function Reset() {
  const { config, toast } = useSession(), router = useRouter(), [email, setEmail] = useState("");
  return <><h1 className="!text-3xl">Reset your password</h1>
    {config && !config.emailVerification ? <p className="mt-4">This site cannot send emails yet. Ask an admin to give you a new password, then change it from your profile.</p>
      : !email ? <Form className="mt-6" button="Send me a code" run={async v => { await api("/forgot", { body: v }); setEmail(v.email); }}><Text label="Email" name="email" type="email" autoComplete="email" required /></Form>
        : <Form className="mt-6" button="Save new password" run={async v => { await api("/reset", { body: { ...v, email } }); toast("Password changed. Log in now."); router.push("/login"); }}><p>If {email} has an account, a code is on its way.</p><Text label="Code from your email" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} /><Text label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} /></Form>}
    <p className="mt-6"><Link className="link" href="/login">Back to log in</Link></p></>;
}
/** After the first Google login: choose the account type and finish. */
export function Welcome() {
  const { setUser } = useEnter(), params = useSearchParams(), [who, setWho] = useState<{ email: string | null; name: string } | null>(null), [role, setRole] = useState(params.get("as") === "teacher" ? "teacher" : "student");
  useEffect(() => { api<{ email: string | null; name: string }>("/auth/google/new").then(setWho, () => setWho({ email: null, name: "" })); }, []);
  if (!who) return <Loading />;
  if (!who.email) return <><h1 className="!text-3xl">Start again</h1><p className="mt-3">This page is open for 30 minutes after you continue with Google.</p><Link className="btn mt-5" href="/signup">Create account</Link></>;
  return <><h1 className="!text-3xl">One last step</h1><p className="mt-3 text-soft">Google confirmed {who.email}.</p><Form className="mt-6" button="Finish" run={async v => setUser((await api<{ user: Me }>("/auth/google/finish", { body: studyBody(v) })).user)}><Kind value={role} set={setRole} /><Text label="Full name" name="name" required minLength={2} maxLength={60} defaultValue={who.name} />{role === "teacher" ? <Text label="Where you teach" name="university" required maxLength={120} /> : <StudyFields start={startFrom(params.get("class"))} />}</Form></>;
}
