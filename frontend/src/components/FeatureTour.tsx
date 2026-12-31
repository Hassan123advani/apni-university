"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Backpack, BookOpen, Check, ChevronRight, Copy, GraduationCap, Presentation, School, Users } from "lucide-react";
import { useSession } from "@/lib/session";
import { homeOf, trackOf } from "@/lib/study";

const roles = [
  ["teacher", "Teacher", Presentation], ["school", "School", Backpack], ["college", "College", School],
  ["university", "University", GraduationCap], ["mentor", "Mentor", Users]
] as const;
type Role = typeof roles[number][0];
type Step = [title:string, text:string, href:string, requires?:"login"|"teacher"|"mentor"];

function steps(role:Role, classPath:string, semester:number) : Step[] {
  const board:Step=["Draw an explanation","Try a pen, add labels and draw boxes. Copy a link to share the complete board, or attach the PNG to an assignment.","/whiteboard"];
  const quiz:Step=["Take a practice quiz","Choose a subject, set a question count and check the answers after you finish. Use the mistakes option for another round.","/quiz","login"];
  const tutor:Step=["Explore AI Tutor","Open flashcards, summaries, mind maps, writing practice and the oral exam from one page. AI generation requires a configured key.","/tutor"];
  const progress:Step=["Review your progress","Look at recent quiz scores and find topics that need another attempt. Complete a topic to see your progress change.","/progress","login"];
  if (role === "teacher") return [
    ["Create a classroom","Choose a subject and name your class. Share its code privately. A site admin must verify your teacher account before pupils in classes 1–10 can join.","/classroom","teacher"],
    ["Prepare a paper","Choose a chapter, set the number of questions and print a practice paper. Start with ready questions or use AI with a configured key.","/ai/paper","login"],
    board,
    ["Post homework","Open a class and add an assignment. Set a due date, include instructions and attach a file or a chapter. Use a quiz for automatic marking.","/classroom","teacher"],
    ["Take attendance","Open a class, choose Attendance and set the date. Mark present, late, absent or excused, then save.","/classroom","teacher"],
    ["Mark and give feedback","Open a submission, give marks and write a private comment. You can return the work for another attempt or export the class mark book.","/classroom","teacher"],
    ["Publish a lesson","Create a teaching channel for reusable notes and videos. Check the audience before making material public.","/studio","teacher"],
    ["Plan a session","Set a topic and a time, then check the available meeting options. Share joining information with your class.","/sessions","teacher"],tutor
  ];
  if (role === "mentor") return [
    ["Set up a mentor profile","Sign in as a university learner. Add your skills and turn on mentoring in your profile to help other students.","/profile","login"],
    ["Find a request","Look for a question in a topic you know. Accept a request when you have time to help.","/mentorship","mentor"],
    ["Offer a session","Choose a topic and time for a revision session. Students can see available sessions and sign up.","/sessions","mentor"],
    board,["Continue the conversation","Use private messages to follow up with eligible students. Keep personal contact information out of the conversation.","/chat","mentor"]
  ];
  if (role === "university") return [
    ["Choose a programme","Browse BSCS, BBA, MS Data Science & AI or MS Islamic Banking & Finance. Select a semester and copy its link for classmates.","/subjects?program=bscs&semester="+semester],
    ["Try a workbook","Open the Database Systems exercise. Use the reader controls to change pages and try the question before checking your answer.","/books/guide-bscs?from=db&page=21"],
    ["Watch a worked example","Play the stacks and queues lesson and use the notes and practice questions beneath it.","/topics/dsa.stacks-and-queues"],
    ["Write and test code","Open a lab to practise solving a problem, then run your solution. Code execution depends on the compiler service.","/labs"],
    ["Calculate GPA","Enter course credits and grades, then try a different grade to see how it affects the result.","/gpa"],
    ["Join a class","Ask your teacher for a class code. Join to see assignments, submit work and read private feedback.","/classroom","login"],
    quiz,tutor,progress,["Ask a senior","Find help with a difficult topic or explore upcoming study sessions.","/mentorship","login"],board
  ];
  return [
    ["Choose your class","Check the subjects, books and papers for your board. You can switch class and board from School and college.",classPath],
    ["Read a book","Open a title inside Taleem. Some boards provide a preview or a Taleem study guide. In the PDF reader you can highlight a passage and ask a question.",classPath+"#books"],
    ["Watch a lesson","Choose your subject and chapter. Follow the worked example and read the notes before attempting questions.","/videos"],
    ["Join your classroom",role==="school"?"Join using a code from a verified teacher. You can submit homework and view your marks and private feedback.":"Enter the code your teacher shared. Open the assignment, check the due date and submit your own answer.","/classroom","login"],
    board,quiz,["Practise under exam conditions","Choose a subject and time limit. Read the rules first and start only when ready to complete the paper.","/exam","login"],
    ["Make a study plan","Enter your exam date and choose the chapters to revise. Your dashboard can show the work due today.","/ai/plan","login"],tutor,progress
  ];
}

export function FeatureTour(){
  const params=useSearchParams(),{user}=useSession(),[copied,setCopied]=useState(false);
  const own = user?.role==="teacher" ? "teacher" : user?.role==="senior" ? "mentor" : user?.level;
  const role=roles.find(([id])=>id===(params.get("role")||own))?.[0] || "school";
  const path=own===role && user?.grade ? homeOf(trackOf(user)) : role==="college"?"/classes/sindh-11":"/classes/sindh-9";
  const list=steps(role,path,user?.level==="university" && user.role!=="teacher" ? user.semester : 1);
  const index=Math.min(list.length-1,Math.max(0,Math.trunc(Number(params.get("step"))||1)-1));
  const [heading,text,href,requires]=list[index];
  const guideUrl=(r:Role,n:number)=>"/tour?role="+r+"&step="+(n+1);
  const move=(r:Role,n:number)=>{setCopied(false);window.history.replaceState(null,"",guideUrl(r,n));};
  const signup=role==="teacher"?"/signup?as=teacher&next=/dashboard":role==="mentor"||role==="university"?"/signup?class=uni":"/signup";
  const needRole=!!user && ((requires==="teacher" && user.role!=="teacher") || (requires==="mentor" && !user.mentor));
  const link=!user && requires ? "/login?next="+encodeURIComponent(href) : needRole ? "/profile" : href;
  return <>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div><h1>Explore Taleem</h1><p className="mt-1 text-soft">Pick a guide. Your signed-in account stays the same.</p></div>
      <button className="btn btn-line btn-small" onClick={async()=>{
        const url=location.origin+guideUrl(role,index);
        try {await navigator.clipboard.writeText(url);setCopied(true);} catch {window.prompt("Copy this guide link",url);}
      }}>{copied?<Check size={17}/>:<Copy size={17}/>}{copied?"Copied":"Copy guide link"}</button>
    </header>
    <div role="group" aria-label="Guides" className="mb-5 flex flex-wrap gap-2">
      {roles.map(([id,label,Icon])=><button key={id} onClick={()=>move(id,0)} aria-pressed={id===role} className={"btn flex-auto !px-3 max-sm:text-sm "+(id===role?"":"btn-line")}><Icon size={18}/>{label}</button>)}
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <article aria-live="polite" className="sheet">
        <div className="on-dark bg-ink-deep p-5 text-white sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-4 text-sm font-bold text-[#c6d6fd]"><span className="capitalize">{role} guide</span><span>Step {index+1} of {list.length}</span></div>
          <div className="mb-6 flex gap-1.5" aria-hidden>{list.map((s,i)=><span key={s[0]} className={"h-1.5 flex-1 rounded-full "+(i<=index?"bg-marker":"bg-white/20")} />)}</div>
          <h2 className="!text-2xl !text-white sm:!text-3xl">{heading}</h2>
          <p className="mt-3 max-w-[53ch] leading-relaxed text-[#e3ebff]">{text}</p>
          {needRole&&<p className="mt-4 text-sm text-[#ffda97]">{requires==="teacher"?"This action needs a teacher account.":"Enable mentoring in an eligible profile to use this feature."}</p>}
          <Link className="btn btn-warm mt-6" href={link}>{!user&&requires?"Log in to try":needRole?"View profile":"Try this feature"}<ArrowRight size={18}/></Link>
        </div>
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6">
          <button onClick={()=>move(role,index-1)} disabled={!index} className="btn btn-line btn-small disabled:opacity-40"><ArrowLeft size={17}/>Back</button>
          <button onClick={()=>move(role,(index+1)%list.length)} className="btn btn-small">{index===list.length-1?"Start again":"Next step"}<ArrowRight size={17}/></button>
        </div>
        {!user && <p className="border-t border-rule p-5 text-soft">New to Taleem? <Link className="link" href={signup}>Create {role==="teacher"?"a teacher":"a learner"} account</Link></p>}
      </article>
      <aside className="sheet"><h2 className="flex items-center gap-2 px-4 py-4 !text-lg"><BookOpen size={19}/>In this guide</h2>
        {list.map(([title],i)=><button key={title} onClick={()=>move(role,i)} aria-current={i===index?"step":undefined} className={"flex min-h-12 w-full items-center gap-3 border-t border-rule px-4 py-2 text-left text-sm hover:bg-desk "+(index===i?"bg-blue-50 font-bold text-ink":"")}>
          <span className="tabular-nums text-soft">{String(i+1).padStart(2,"0")}</span>{title}{index===i&&<ChevronRight className="ml-auto" size={16}/>}
        </button>)}
      </aside>
    </div>
  </>;
}
