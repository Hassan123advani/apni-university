"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/lib/session";
import { api } from "@/lib/api";
import { googleSite, isLinked, stopDrive, watchDrive } from "@/lib/drive";

export function DriveSettings(){
  const {user,config}=useSession();
  const [status,change]=useState("Checking…");
  const [busy,setBusy]=useState(false);
  const query=useSearchParams().get("drive");
  const feedback:Record<string,string>={off:"The site owner needs to set up Google login first.",cancelled:"Connection cancelled. Your Taleem account still works.",email:"Choose the Google account matching your Taleem email.",scope:"Google did not grant private app data access. Check Drive permissions.",failed:"Could not connect. Try again after checking Google settings."};
  useEffect(()=>watchDrive(change),[]);
  if(!user) return null;
  const linked=isLinked(user.id);
  async function disconnect(){
    if(!user || !confirm("Stop Drive sync? Existing files will stay in Drive."))return;
    setBusy(true);
    try {await api("/drive",{method:"DELETE",body:{userId:user.id}});stopDrive();}
    catch{change("Could not disconnect. Try again.");}
    finally{setBusy(false);}
  }
  return <section id="drive" className="sheet mb-5 p-5">
    <h2>Google Drive</h2>
    <p className="mt-2 text-sm text-soft">Keep private study data in Taleem’s hidden folder in your own Drive. Tutor, book and viva chats save the latest 30 text messages per conversation. Photos, keys and class records stay out of this sync.</p>
    {query && feedback[query] && <p role="alert" className="mt-2 text-margin">{feedback[query]}</p>}
    <p role="status" className="my-3 font-bold">{config && !config.googleLogin ? "Google connection has not been configured on this site." : status}</p>
    <div className="flex flex-wrap gap-4">
      {config?.googleLogin && <a href={"/api/drive/connect?reconnect=1&next=/profile&site="+googleSite()} className="btn btn-small">{linked ? "Reconnect Drive" : "Connect Drive"}</a>}
      {linked && <button disabled={busy} className="link" onClick={disconnect}>Disconnect</button>}
    </div>
    {linked && <p className="mt-3 text-sm text-soft">Disconnecting stops Taleem sync and keeps existing files. Manage or remove the app in <a className="link" href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google permissions</a>.</p>}
  </section>;
}
