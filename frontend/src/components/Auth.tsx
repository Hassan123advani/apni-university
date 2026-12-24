"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, SEMESTERS } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { Field, Form, Text } from "./ui";

/** Only ever return to a page of this site. */
function useNext() { const n = useSearchParams().get("next") || ""; return /^\/(?![/\\])/.test(n) ? n : "/dashboard"; }
function useEnter() {
  const router = useRouter(), next = useNext(), { user, setUser } = useSession();
  useEffect(() => { if (user) router.replace(next); }, [user, next, router]);
  return { next, setUser };
}
export function Login() {
  const { next, setUser } = useEnter(), { slow } = useSession();
  return <><h1 className="!text-3xl">Log in</h1>{slow && <p className="mt-3 text-soft">The server is waking up. This can take up to a minute.</p>}
    <Form className="mt-6" button="Log in" busy="Logging in…" run={async v => setUser((await api<{ user: Me }>("/login", { body: v })).user)}>
      <Text label="Email" name="email" type="email" autoComplete="email" required /><Text label="Password" name="password" type="password" autoComplete="current-password" required /></Form>
    <p className="mt-6">New here? <Link className="link" href={"/signup?next=" + encodeURIComponent(next)}>Create an account</Link></p><p className="mt-2"><Link className="link" href="/reset">Forgot your password?</Link></p></>;
}
export function Signup() {
  const { next, setUser } = useEnter(), { config, slow, toast } = useSession(), [email, setEmail] = useState(""), [sent, setSent] = useState("");
  const verify = config?.emailVerification;
  return <><h1 className="!text-3xl">Create your account</h1>{slow && <p className="mt-3 text-soft">The server is waking up. This can take up to a minute.</p>}
    <Form className="mt-6" button={verify && sent !== email ? "Send code to my email" : "Create account"} run={async v => {
      if (verify && sent !== v.email) { await api("/signup-code", { body: { email: v.email } }); setSent(v.email); toast("We sent a code to your email"); return; }
      setUser((await api<{ user: Me }>("/signup", { body: { ...v, semester: Number(v.semester) } })).user);
    }}>
      <fieldset><legend className="mb-1 font-bold">I am here to</legend><div className="grid gap-2 sm:grid-cols-2">{[["student", "Learn", "Notes, quizzes and help from seniors"], ["senior", "Learn and mentor", "Also guide juniors and run sessions"]].map(([k, t, d], i) => <label key={k} className="flex cursor-pointer gap-3 rounded border-[1.5px] border-[#97a3c6] p-3 has-checked:border-ink has-checked:bg-[#e9eefb]"><input type="radio" name="role" value={k} defaultChecked={!i} className="mt-1 size-4 accent-ink" /><span><strong className="block text-ink">{t}</strong><span className="text-[.9375rem] text-soft">{d}</span></span></label>)}</div></fieldset>
      <Text label="Full name" name="name" autoComplete="name" required maxLength={60} />
      <Text label="University email" name="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} hint={config?.domains ? "Use an email ending in " + config.domains : "Use another email if your university did not give you one."} />
      <Text label="University" name="university" autoComplete="organization" required maxLength={120} />
      <Field label="Semester">{id => <select id={id} name="semester" className="input">{SEMESTERS.map((s, i) => <option key={s} value={i + 1}>{s}</option>)}</select>}</Field>
      <Text label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} hint="At least 8 characters" />
      {verify && sent === email && sent && <Text label="Code from your email" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} />}
    </Form><p className="mt-6">Already have an account? <Link className="link" href={"/login?next=" + encodeURIComponent(next)}>Log in</Link></p></>;
}
export function Reset() {
  const { config, toast } = useSession(), router = useRouter(), [email, setEmail] = useState("");
  return <><h1 className="!text-3xl">Reset your password</h1>
    {config && !config.emailVerification ? <p className="mt-4">This site cannot send emails yet. Ask an admin to give you a new password, then change it from your profile.</p>
      : !email ? <Form className="mt-6" button="Send me a code" run={async v => { await api("/forgot", { body: v }); setEmail(v.email); }}><Text label="Email" name="email" type="email" autoComplete="email" required /></Form>
        : <Form className="mt-6" button="Save new password" run={async v => { await api("/reset", { body: { ...v, email } }); toast("Password changed. Log in now."); router.push("/login"); }}><p>If {email} has an account, a code is on its way.</p><Text label="Code from your email" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} /><Text label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} /></Form>}
    <p className="mt-6"><Link className="link" href="/login">Back to log in</Link></p></>;
}
