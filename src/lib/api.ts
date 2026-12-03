export interface Job {
  email: string
  isrunning: boolean
  uptime: number
}

export interface JobsResponse {
  jobs: Job[]
  db: string
  collection: string
}

const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")

function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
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

export async function fetchJobs(): Promise<JobsResponse> {
  const res = await fetch(apiUrl("/api/jobs"))
  return parseJson<JobsResponse>(res)
}

export async function createJob(email: string, isrunning: boolean): Promise<Job> {
  const res = await fetch(apiUrl("/api/jobs"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, isrunning, uptime: 0 }),
  })
  const data = await parseJson<{ job: Job }>(res)
  return data.job
}

export async function updateJob(
  email: string,
  payload: Partial<Pick<Job, "isrunning" | "uptime">>
): Promise<Job> {
  const res = await fetch(apiUrl(`/api/jobs/${encodeURIComponent(email)}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJson<{ job: Job }>(res)
  return data.job
}

export async function setAllJobsStatus(isrunning: boolean): Promise<number> {
  const res = await fetch(apiUrl("/api/jobs/bulk-status"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isrunning }),
  })
  const data = await parseJson<{ modified: number }>(res)
  return data.modified
}

export async function deleteJob(email: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/jobs/${encodeURIComponent(email)}`), {
    method: "DELETE",
  })
  await parseJson<{ deleted: string }>(res)
}
