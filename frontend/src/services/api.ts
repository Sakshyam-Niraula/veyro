import type { AppSettings, AspectRatio, CaptionStyle, HealthInfo, ProjectItem, ProjectStats } from "../types/veyro";

const API_BASE = import.meta.env.VITE_API_BASE || "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init, credentials: "include",
    headers: { ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(init?.headers || {}) },
  });
  if (res.status === 401 && path !== "/api/auth/login") window.dispatchEvent(new Event("veyro:unauthorized"));
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try { const data = await res.json(); if (data?.detail) message = String(data.detail); } catch { /* ignore */ }
    throw new Error(message);
  }
  const data = await res.json();
  const normalize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [
        key,
        key.endsWith("_url") && typeof item === "string" && item.startsWith("/")
          ? `${API_BASE}${item}`
          : normalize(item),
      ]));
    }
    return value;
  };
  return normalize(data) as T;
}

export const api = {
  login: (email:string,password:string) => request<{authenticated:boolean;email:string}>("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})}),
  me: () => request<{email:string}>("/api/auth/me"),
  logout: () => request<{authenticated:boolean}>("/api/auth/logout",{method:"POST"}),
  getHealth: () => request<HealthInfo>("/api/health"),
  listProjects: () => request<{projects:ProjectItem[];stats:ProjectStats}>("/api/projects"),
  createProject: (p:{title:string;instruction?:string;aspect_ratio?:AspectRatio;caption_style?:CaptionStyle;language?:string;clip_count?:number;remove_pauses?:boolean;highlight_keywords?:boolean}) => request<ProjectItem>("/api/projects",{method:"POST",body:JSON.stringify(p)}),
  getProject: (id:string) => request<ProjectItem>(`/api/projects/${encodeURIComponent(id)}`),
  updateProject: (id:string,p:Partial<{title:string;instruction:string;aspect_ratio:AspectRatio;caption_style:CaptionStyle;language:string;clip_count:number;remove_pauses:boolean;highlight_keywords:boolean}>) => request<ProjectItem>(`/api/projects/${encodeURIComponent(id)}`,{method:"PATCH",body:JSON.stringify(p)}),
  deleteProject: (id:string) => request<{deleted:boolean;project_id:string}>(`/api/projects/${encodeURIComponent(id)}`,{method:"DELETE"}),
  uploadVideo: (id:string,file:File,onProgress?:(n:number)=>void):Promise<ProjectItem> => new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();xhr.open("POST",`${API_BASE}/api/projects/${encodeURIComponent(id)}/upload`);xhr.withCredentials=true;
    xhr.upload.onprogress=e=>{if(e.lengthComputable&&onProgress)onProgress(Math.round(e.loaded/e.total*100));};
    xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300){try{const parsed=JSON.parse(xhr.responseText) as ProjectItem;const normalize=(v:unknown):unknown=>Array.isArray(v)?v.map(normalize):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,k.endsWith("_url")&&typeof x==="string"&&x.startsWith("/")?`${API_BASE}${x}`:normalize(x)])):v;resolve(normalize(parsed) as ProjectItem);}catch{reject(new Error("Invalid server response after upload"));}}
      else{try{const err=JSON.parse(xhr.responseText);if(xhr.status===401)window.dispatchEvent(new Event("veyro:unauthorized"));reject(new Error(err?.detail||`Upload failed (${xhr.status})`));}catch{reject(new Error(`Upload failed (${xhr.status})`));}}};
    xhr.onerror=()=>reject(new Error("Network error while uploading video"));const form=new FormData();form.append("file",file);xhr.send(form);
  }),
  processProject: (id:string,p?:Partial<{instruction:string;aspect_ratio:AspectRatio;caption_style:CaptionStyle;language:string;clip_count:number;remove_pauses:boolean;highlight_keywords:boolean}>) => request<ProjectItem>(`/api/projects/${encodeURIComponent(id)}/process`,{method:"POST",body:JSON.stringify(p||{})}),
  getProjectStatus: (id:string) => request<{id:string;status:ProjectItem["status"];progress:number;stage:string;error_message:string|null;processing_mode:string|null;updated_at:string}>(`/api/projects/${encodeURIComponent(id)}/status`),
  getSettings: () => request<AppSettings>("/api/settings"),
  updateSettings: (p:Partial<AppSettings>) => request<AppSettings>("/api/settings",{method:"PUT",body:JSON.stringify(p)}),
};

export function formatBytes(bytes:number):string {if(!bytes||bytes<=0)return "0 MB";const u=["B","KB","MB","GB"];let i=0,v=bytes;while(v>=1024&&i<u.length-1){v/=1024;i++;}return `${v.toFixed(i===0?0:1)} ${u[i]}`;}
export function formatDuration(sec:number):string {if(!sec||sec<=0)return "0:00";const t=Math.round(sec),m=Math.floor(t/60),s=t%60;return `${m}:${s.toString().padStart(2,"0")}`;}
