"use client";
import { api } from "./api";

export const googleSite = () => typeof window !== "undefined" && location.origin === "https://taleem-digital.vercel.app" ? "taleem" : "default";

// Only these data sets can be synced. Tokens live in memory and are sent only to Google.
type Access = { token: string; seconds: number };
type State = { owner:string; linked:boolean; access?:Promise<Access>; expires:number; abort:AbortController; ids:Map<string,string>; revisions:Map<string,number>; queue:Map<string,Promise<void>> };
let active:State | undefined;
let status="Not connected";
const changes=new Set<(text:string)=>void>();
const reads=new Set<(state:State)=>void>();
function notify(value:string){status=value;for(const cb of changes)cb(status);}
export function watchDrive(cb:(value:string)=>void){changes.add(cb);cb(status);return ()=>{changes.delete(cb);};}
export const isLinked=(id:string)=>active?.owner===id && active.linked;
export function stopDrive(){
  active?.abort.abort();active=undefined;notify("Not connected");
}
export function startDrive(owner:string){
  stopDrive();
  const ctx:State={owner,linked:false,expires:0,abort:new AbortController(),ids:new Map(),queue:new Map(),revisions:new Map()};
  active=ctx;notify("Checking…");
  void api<{linked:boolean;userId:string}>("/drive/status",{signal:ctx.abort.signal}).then(result=>{
    if(ctx!==active || result.userId!==owner)return;
    ctx.linked=result.linked; notify(result.linked?"Connected":"Not connected");
    if(result.linked)for(const read of reads)read(ctx);
  }).catch(()=>{if(active===ctx)notify("Could not check Drive. Check your connection.");});
}
async function request(ctx:State,path:string,init:RequestInit={}){
  if(ctx!==active || !ctx.linked)throw Error();
  if(!ctx.access || Date.now()>ctx.expires){
    ctx.expires=Date.now()+30000;
    ctx.access=api<Access>("/drive/access",{body:{userId:ctx.owner},signal:ctx.abort.signal}).then(data=>{
      ctx.expires=Date.now()+Math.max(0,data.seconds-90)*1000;return data;
    }).catch(e=>{ctx.access=undefined;throw e;});
  }
  const {token}=await ctx.access;
  if(ctx!==active)throw Error();
  const res=await fetch("https://www.googleapis.com/"+path,{...init,headers:{...init.headers,Authorization:"Bearer "+token},credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.any([ctx.abort.signal, AbortSignal.timeout(20000)])});
  if(!res.ok){if(res.status===401)ctx.access=undefined;if(res.status===404)ctx.ids.clear();throw Error();}
  return res;
}
function file(ctx:State,key:string){
  if(!/^(?:board|courses|recent|(?:tutor|book|viva):[\w.-]{1,180})$/.test(key))throw Error();
  return "taleem-v1-"+encodeURIComponent(ctx.owner)+"-"+encodeURIComponent(key)+".json";
}
async function locate(ctx:State,key:string) {
  if(ctx.ids.has(key))return ctx.ids.get(key);
  const qs=new URLSearchParams({spaces:"appDataFolder",q:"name = '"+file(ctx,key)+"' and trashed = false",fields:"files(id)",orderBy:"modifiedTime desc",pageSize:"1"});
  const data=await (await request(ctx,"drive/v3/files?"+qs)).json();
  const id:string|undefined=data.files?.[0]?.id;
  if(id)ctx.ids.set(key,id);
  return id;
}
function enqueue(ctx:State,key:string,run:()=>Promise<void>){
  const work=(ctx.queue.get(key)??Promise.resolve()).then(run).catch(()=>{
    if(ctx===active) notify("Drive sync failed. Check your connection or reconnect Drive.");
  });
  ctx.queue.set(key,work);
}
export function readPrivate(owner:string,key:string,receive:(data:unknown)=>void){
  let open=true;
  function read(ctx:State){
    if(ctx.owner!==owner || !ctx.linked)return;
    const version=ctx.revisions.get(key);
    enqueue(ctx,key,async()=>{
      const id=await locate(ctx,key);
      if(!id || !open)return;
      const res=await request(ctx,"drive/v3/files/"+encodeURIComponent(id)+"?alt=media");
      if(Number(res.headers.get("content-length"))>2500000)throw Error();
      const value=await res.json();
      if(ctx===active && open && ctx.revisions.get(key)===version && value.key===key && value.owner===owner)receive(value.data);
    });
  }
  reads.add(read);if(active)read(active);
  return ()=>{open=false;reads.delete(read);};
}
export function savePrivate(owner:string,key:string,data:unknown){
  const ctx=active;
  if(!ctx || ctx.owner!==owner || !ctx.linked)return;
  const version=(ctx.revisions.get(key)||0)+1;
  ctx.revisions.set(key,version);
  // Collapse a series of pen strokes into a single upload, including when navigating to another page.
  setTimeout(()=>{
    if(ctx!==active || ctx.revisions.get(key)!==version)return;
    enqueue(ctx,key,async()=>{
      if(ctx.revisions.get(key)!==version)return;
      const id=await locate(ctx,key), str=JSON.stringify({owner,key,data});
      if(new Blob([str]).size>2400000)throw Error();
      if(id){
        await request(ctx,"upload/drive/v3/files/"+encodeURIComponent(id)+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"application/json"},body:str});
      }else{
        const tag="taleem_"+crypto.randomUUID();
        const part=(o:string)=>"--"+tag+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+o+"\r\n";
        const body=part(JSON.stringify({name:file(ctx,key),parents:["appDataFolder"]}))+part(str)+"--"+tag+"--";
        const uploaded=await request(ctx,"upload/drive/v3/files?uploadType=multipart&fields=id",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+tag},body});
        ctx.ids.set(key,(await uploaded.json()).id);
      }
      if(ctx===active)notify("Connected · Changes saved in Drive");
    });
  },key==="board"?750:180);
}
