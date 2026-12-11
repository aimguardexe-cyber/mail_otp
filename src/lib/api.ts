export type UserRole = "developer" | "user"

export interface UserInfo {
  username: string
  role: UserRole
  expires_at: string | null
}

export interface ManagedUser {
  username: string
  expires_at: string
  is_active: boolean
  is_expired: boolean
  created_at: string
  job_count: number
}

export interface Job {
  email: string
  isrunning: boolean
  uptime: number
  total_requests: number
  status_200: number
  status_429: number
  owner?: string
}

export interface JobsResponse {
  jobs: Job[]
  db: string
  collection: string
  default_duration?: number
}

export class AuthError extends Error {
  constructor(message = "Unauthorized") {
    super(message)
    this.name = "AuthError"
  }
}

const TOKEN_STORAGE_KEY = "mail_otp_token"
const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")

function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // ignore storage errors
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredToken()
  const headers: Record<string, string> = { ...extra }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) {
    clearStoredToken()
    const message =
      typeof data?.error === "string" ? data.error : "Session expired or unauthorized."
    throw new AuthError(message)
  }
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : typeof data?.message === "string"
          ? data.message
          : `Request failed (${res.status})`
    throw new Error(message)
  }
  return data as T
}

export async function login(username: string, password: string): Promise<UserInfo> {
  const res = await fetch(apiUrl("/api/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message =
      typeof data?.error === "string" ? data.error : `Login failed (${res.status})`
    throw new Error(message)
  }
  const token = String(data?.token ?? "")
  if (!token || !data?.user) {
    throw new Error("Server returned an incomplete login response.")
  }
  setStoredToken(token)
  return data.user as UserInfo
}

export async function verifySession(): Promise<UserInfo | null> {
  const token = getStoredToken()
  if (!token) {
    return null
  }
  const res = await fetch(apiUrl("/api/auth/verify"), {
    headers: authHeaders(),
  })
  if (res.status === 401 || res.status === 403) {
    clearStoredToken()
    return null
  }
  if (!res.ok) {
    throw new Error(`Verification failed (${res.status})`)
  }
  const data = await res.json().catch(() => ({}))
  return (data?.user as UserInfo) ?? null
}

export async function fetchJobs(): Promise<JobsResponse> {
  const res = await fetch(apiUrl("/api/jobs"), {
    headers: authHeaders(),
  })
  return parseJson<JobsResponse>(res)
}

export async function createJob(email: string): Promise<Job> {
  const res = await fetch(apiUrl("/api/jobs"), {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email, isrunning: true }),
  })
  const data = await parseJson<{ job: Job }>(res)
  return data.job
}

export async function updateJob(
  email: string,
  payload: Partial<Pick<Job, "isrunning" | "uptime">> & { reset_uptime?: boolean }
): Promise<Job> {
  const res = await fetch(apiUrl(`/api/jobs/${encodeURIComponent(email)}`), {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  })
  const data = await parseJson<{ job: Job }>(res)
  return data.job
}

export async function setAllJobsStatus(isrunning: boolean): Promise<number> {
  const res = await fetch(apiUrl("/api/jobs/bulk-status"), {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ isrunning }),
  })
  const data = await parseJson<{ modified: number }>(res)
  return data.modified
}

export async function deleteJob(email: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/jobs/${encodeURIComponent(email)}`), {
    method: "DELETE",
    headers: authHeaders(),
  })
  await parseJson<{ deleted: string }>(res)
}

export async function fetchUsers(): Promise<ManagedUser[]> {
  const res = await fetch(apiUrl("/api/users"), {
    headers: authHeaders(),
  })
  const data = await parseJson<{ users: ManagedUser[] }>(res)
  return data.users
}

export async function createUser(payload: {
  username: string
  password: string
  expires_at: string
}): Promise<ManagedUser> {
  const res = await fetch(apiUrl("/api/users"), {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  })
  const data = await parseJson<{ user: ManagedUser }>(res)
  return data.user
}

export async function updateUser(
  username: string,
  payload: {
    expires_at?: string
    is_active?: boolean
    password?: string
  }
): Promise<ManagedUser> {
  const res = await fetch(apiUrl(`/api/users/${encodeURIComponent(username)}`), {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  })
  const data = await parseJson<{ user: ManagedUser }>(res)
  return data.user
}

export async function deleteUser(username: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/users/${encodeURIComponent(username)}`), {
    method: "DELETE",
    headers: authHeaders(),
  })
  await parseJson<{ deleted: string }>(res)
}
