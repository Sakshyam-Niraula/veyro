import type {
  AppSettings,
  AspectRatio,
  CaptionStyle,
  HealthInfo,
  ProjectItem,
  ProjectStats,
} from "../types/veyro";

const API_BASE = import.meta.env.VITE_API_BASE || "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = String(data.detail);
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => request<HealthInfo>("/api/health"),

  listProjects: () =>
    request<{ projects: ProjectItem[]; stats: ProjectStats }>("/api/projects"),

  createProject: (payload: {
    title: string;
    instruction?: string;
    aspect_ratio?: AspectRatio;
    caption_style?: CaptionStyle;
    language?: string;
    clip_count?: number;
    remove_pauses?: boolean;
    highlight_keywords?: boolean;
  }) =>
    request<ProjectItem>("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getProject: (projectId: string) =>
    request<ProjectItem>(`/api/projects/${projectId}`),

  updateProject: (
    projectId: string,
    payload: Partial<{
      title: string;
      instruction: string;
      aspect_ratio: AspectRatio;
      caption_style: CaptionStyle;
      language: string;
      clip_count: number;
      remove_pauses: boolean;
      highlight_keywords: boolean;
    }>
  ) =>
    request<ProjectItem>(`/api/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteProject: (projectId: string) =>
    request<{ deleted: boolean; project_id: string }>(
      `/api/projects/${projectId}`,
      { method: "DELETE" }
    ),

  uploadVideo: (
    projectId: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<ProjectItem> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/api/projects/${projectId}/upload`);
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as ProjectItem);
          } catch {
            reject(new Error("Invalid server response after upload"));
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err?.detail || `Upload failed (${xhr.status})`));
          } catch {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        }
      };
      xhr.onerror = () => reject(new Error("Network error while uploading video"));
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    }),

  processProject: (
    projectId: string,
    payload?: Partial<{
      instruction: string;
      aspect_ratio: AspectRatio;
      caption_style: CaptionStyle;
      language: string;
      clip_count: number;
      remove_pauses: boolean;
      highlight_keywords: boolean;
    }>
  ) =>
    request<ProjectItem>(`/api/projects/${projectId}/process`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    }),

  getProjectStatus: (projectId: string) =>
    request<{
      id: string;
      status: ProjectItem["status"];
      progress: number;
      stage: string;
      error_message: string | null;
      processing_mode: string | null;
      updated_at: string;
    }>(`/api/projects/${projectId}/status`),

  getSettings: () => request<AppSettings>("/api/settings"),

  updateSettings: (payload: Partial<AppSettings>) =>
    request<AppSettings>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "0:00";
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
