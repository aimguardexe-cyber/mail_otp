import { cn } from "cn"
import * as React from "react"
import {
  ActivityIcon,
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  LogOutIcon,
  MailIcon,
  MoonIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  SquareIcon,
  SunIcon,
  TerminalIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  AuthError,
  clearStoredToken,
  createJob,
  createUser,
  deleteJob,
  deleteUser,
  fetchJobs,
  fetchUsers,
  login,
  setAllJobsStatus,
  updateJob,
  updateUser,
  verifySession,
  type Job,
  type ManagedUser,
  type UserInfo,
} from "@/lib/api"

type StatusFilter = "all" | "running" | "stopped"
type AuthState = "checking" | "unauthenticated" | "authenticated"

const PAGE_SIZE = 10
const DEFAULT_DURATION_SECONDS = 16 * 24 * 60 * 60
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const USERNAME_PATTERN = /^[a-z0-9_.-]{3,32}$/

function defaultExpiryDate(daysAhead = 30): string {
  const d = new Date(Date.now() + daysAhead * 86400 * 1000)
  return d.toISOString().slice(0, 10)
}

function formatExpiryDate(isoValue: string | null | undefined): string {
  if (!isoValue) return "Never"
  return isoValue.slice(0, 10)
}

function getPageItems(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: Array<number | "ellipsis"> = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) items.push("ellipsis")
  for (let p = start; p <= end; p++) items.push(p)
  if (end < totalPages - 1) items.push("ellipsis")
  items.push(totalPages)
  return items
}

function formatUptime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const days = Math.floor(safe / 86400)
  const hours = Math.floor((safe % 86400) / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`
  }
  return `${seconds}s`
}

function BrandFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex h-12 w-full max-w-5xl items-center justify-center px-4 sm:px-6">
        <a
          href="https://t.me/DLRPUSHPA"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Built by <span className="font-medium text-foreground">@dlrpushpa</span>
        </a>
      </div>
    </footer>
  )
}

export function App() {
  const { theme, setTheme } = useTheme()

  const [authState, setAuthState] = React.useState<AuthState>("checking")
  const [currentUser, setCurrentUser] = React.useState<UserInfo | null>(null)
  const [loginUsername, setLoginUsername] = React.useState("")
  const [loginPassword, setLoginPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [loginError, setLoginError] = React.useState<string | null>(null)
  const [loggingIn, setLoggingIn] = React.useState(false)

  const [jobs, setJobs] = React.useState<Job[]>([])
  const [dbNamespace, setDbNamespace] = React.useState("mail_lts.jobs")
  const [defaultDuration, setDefaultDuration] = React.useState(DEFAULT_DURATION_SECONDS)
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [page, setPage] = React.useState(1)
  const [pendingEmails, setPendingEmails] = React.useState<Record<string, boolean>>({})
  const [bulkPending, setBulkPending] = React.useState(false)

  const [addOpen, setAddOpen] = React.useState(false)
  const [newEmail, setNewEmail] = React.useState("")
  const [addError, setAddError] = React.useState<string | null>(null)
  const [submittingAdd, setSubmittingAdd] = React.useState(false)

  const [users, setUsers] = React.useState<ManagedUser[]>([])
  const [usersLoading, setUsersLoading] = React.useState(false)
  const [pendingUsers, setPendingUsers] = React.useState<Record<string, boolean>>({})

  const [createUserOpen, setCreateUserOpen] = React.useState(false)
  const [newUsername, setNewUsername] = React.useState("")
  const [newUserPassword, setNewUserPassword] = React.useState("")
  const [newUserExpiry, setNewUserExpiry] = React.useState(() => defaultExpiryDate(30))
  const [createUserError, setCreateUserError] = React.useState<string | null>(null)
  const [submittingUser, setSubmittingUser] = React.useState(false)

  const [editUserTarget, setEditUserTarget] = React.useState<ManagedUser | null>(null)
  const [editUserExpiry, setEditUserExpiry] = React.useState("")
  const [editUserPassword, setEditUserPassword] = React.useState("")
  const [editUserError, setEditUserError] = React.useState<string | null>(null)
  const [submittingEditUser, setSubmittingEditUser] = React.useState(false)

  const isDeveloper = currentUser?.role === "developer"

  const handleAuthFailure = React.useCallback((message?: string) => {
    clearStoredToken()
    setCurrentUser(null)
    setJobs([])
    setUsers([])
    setAuthState("unauthenticated")
    setLoading(true)
    setError(null)
    if (message) {
      toast.add({
        title: "Session ended",
        description: message,
        type: "warning",
      })
    }
  }, [])

  React.useEffect(() => {
    let active = true
    const check = async () => {
      try {
        const user = await verifySession()
        if (!active) return
        if (user) {
          setCurrentUser(user)
          setAuthState("authenticated")
        } else {
          setAuthState("unauthenticated")
        }
      } catch (err) {
        if (!active) return
        setAuthState("unauthenticated")
        setLoginError(err instanceof Error ? err.message : "Could not reach backend.")
      }
    }
    void check()
    return () => {
      active = false
    }
  }, [])

  const loadData = React.useCallback(async () => {
    try {
      const data = await fetchJobs()
      setJobs(data.jobs)
      setDbNamespace(`${data.db}.${data.collection}`)
      if (typeof data.default_duration === "number" && data.default_duration > 0) {
        setDefaultDuration(data.default_duration)
      }
      if (isDeveloper) {
        const userList = await fetchUsers()
        setUsers(userList)
      }
      setError(null)
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      const message = err instanceof Error ? err.message : "Failed to load jobs."
      setError(message)
    } finally {
      setLoading(false)
      setUsersLoading(false)
      setRefreshing(false)
    }
  }, [isDeveloper, handleAuthFailure])

  const handleRefresh = () => {
    setRefreshing(true)
    void loadData()
  }

  React.useEffect(() => {
    if (authState !== "authenticated" || !currentUser) {
      return
    }

    let active = true
    const runInitial = async () => {
      try {
        const data = await fetchJobs()
        if (!active) return
        setJobs(data.jobs)
        setDbNamespace(`${data.db}.${data.collection}`)
        if (typeof data.default_duration === "number" && data.default_duration > 0) {
          setDefaultDuration(data.default_duration)
        }
        if (currentUser.role === "developer") {
          const userList = await fetchUsers()
          if (!active) return
          setUsers(userList)
        }
        setError(null)
      } catch (err) {
        if (!active) return
        if (err instanceof AuthError) {
          handleAuthFailure(err.message)
          return
        }
        const message = err instanceof Error ? err.message : "Failed to load jobs."
        setError(message)
      } finally {
        if (active) {
          setLoading(false)
          setUsersLoading(false)
        }
      }
    }
    void runInitial()

    const timer = window.setInterval(() => {
      void loadData()
    }, 3000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [authState, currentUser, loadData, handleAuthFailure])

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanUsername = loginUsername.trim().toLowerCase()
    if (!cleanUsername || !loginPassword) {
      setLoginError("Enter both username and password.")
      return
    }

    setLoginError(null)
    setLoggingIn(true)
    try {
      const user = await login(cleanUsername, loginPassword)
      setLoginPassword("")
      setShowPassword(false)
      setLoading(true)
      if (user.role === "developer") {
        setUsersLoading(true)
      }
      setCurrentUser(user)
      setAuthState("authenticated")
      toast.add({
        title: `Signed in as @${user.username}`,
        description: user.role === "developer" ? "Main developer access" : "User access",
        type: "success",
      })
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed.")
    } finally {
      setLoggingIn(false)
    }
  }

  const handleLogout = () => {
    clearStoredToken()
    setCurrentUser(null)
    setJobs([])
    setUsers([])
    setLoading(true)
    setError(null)
    setAuthState("unauthenticated")
    toast.add({
      title: "Signed out",
      type: "info",
    })
  }

  const setEmailBusy = (email: string, busy: boolean) => {
    setPendingEmails((prev) => ({ ...prev, [email]: busy }))
  }

  const handleToggle = async (job: Job, nextState: boolean) => {
    const shouldResetExpired = nextState && job.uptime <= 0
    setEmailBusy(job.email, true)
    setJobs((prev) =>
      prev.map((item) =>
        item.email === job.email
          ? {
              ...item,
              isrunning: nextState,
              uptime: shouldResetExpired ? defaultDuration : item.uptime,
            }
          : item
      )
    )

    try {
      const updated = await updateJob(
        job.email,
        shouldResetExpired
          ? { isrunning: nextState, reset_uptime: true }
          : { isrunning: nextState }
      )
      setJobs((prev) =>
        prev.map((item) => (item.email === job.email ? updated : item))
      )
      toast.add({
        title: shouldResetExpired
          ? "Restarted for 16 days"
          : nextState
            ? "Worker enabled"
            : "Worker stopped",
        description: job.email,
        type: "success",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      setJobs((prev) =>
        prev.map((item) =>
          item.email === job.email
            ? { ...item, isrunning: job.isrunning, uptime: job.uptime }
            : item
        )
      )
      toast.add({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not update job.",
        type: "error",
      })
    } finally {
      setEmailBusy(job.email, false)
    }
  }

  const handleResetUptime = async (job: Job) => {
    setEmailBusy(job.email, true)
    try {
      const updated = await updateJob(job.email, { reset_uptime: true })
      setJobs((prev) =>
        prev.map((item) => (item.email === job.email ? updated : item))
      )
      toast.add({
        title: "Uptime reset to 16 days",
        description: job.email,
        type: "info",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      toast.add({
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Could not reset uptime.",
        type: "error",
      })
    } finally {
      setEmailBusy(job.email, false)
    }
  }

  const handleDelete = async (email: string) => {
    setEmailBusy(email, true)
    try {
      await deleteJob(email)
      setJobs((prev) => prev.filter((item) => item.email !== email))
      toast.add({
        title: "Email removed",
        description: email,
        type: "info",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      toast.add({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not remove email.",
        type: "error",
      })
    } finally {
      setEmailBusy(email, false)
    }
  }

  const handleBulkStatus = async (isrunning: boolean) => {
    setBulkPending(true)
    try {
      const modified = await setAllJobsStatus(isrunning)
      setJobs((prev) =>
        prev.map((item) =>
          isrunning && item.uptime <= 0 ? item : { ...item, isrunning }
        )
      )
      toast.add({
        title: isrunning ? "Active jobs started" : "All jobs stopped",
        description: `${modified} email(s) updated`,
        type: "success",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      toast.add({
        title: "Bulk update failed",
        description: err instanceof Error ? err.message : "Could not update jobs.",
        type: "error",
      })
    } finally {
      setBulkPending(false)
    }
  }

  const handleAddSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const clean = newEmail.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(clean)) {
      setAddError("Enter a valid email address.")
      return
    }

    setAddError(null)
    setSubmittingAdd(true)
    try {
      const created = await createJob(clean)
      setJobs((prev) =>
        [...prev, created].sort((a, b) => a.email.localeCompare(b.email))
      )
      setNewEmail("")
      setAddOpen(false)
      toast.add({
        title: "Job started",
        description: created.email,
        type: "success",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        setAddOpen(false)
        handleAuthFailure(err.message)
        return
      }
      setAddError(err instanceof Error ? err.message : "Could not start job.")
    } finally {
      setSubmittingAdd(false)
    }
  }

  const handleCreateUserSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanUsername = newUsername.trim().toLowerCase()
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setCreateUserError("Username must be 3-32 chars (a-z, 0-9, _, ., -).")
      return
    }
    if (newUserPassword.length < 4) {
      setCreateUserError("Password must be at least 4 characters.")
      return
    }
    if (!newUserExpiry) {
      setCreateUserError("Select an expiry date.")
      return
    }

    setCreateUserError(null)
    setSubmittingUser(true)
    try {
      const created = await createUser({
        username: cleanUsername,
        password: newUserPassword,
        expires_at: newUserExpiry,
      })
      setUsers((prev) =>
        [...prev, created].sort((a, b) => a.username.localeCompare(b.username))
      )
      setNewUsername("")
      setNewUserPassword("")
      setNewUserExpiry(defaultExpiryDate(30))
      setCreateUserOpen(false)
      toast.add({
        title: "User created",
        description: `@${created.username} expires ${formatExpiryDate(created.expires_at)}`,
        type: "success",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        setCreateUserOpen(false)
        handleAuthFailure(err.message)
        return
      }
      setCreateUserError(err instanceof Error ? err.message : "Could not create user.")
    } finally {
      setSubmittingUser(false)
    }
  }

  const handleToggleUserActive = async (target: ManagedUser, nextActive: boolean) => {
    setPendingUsers((prev) => ({ ...prev, [target.username]: true }))
    try {
      const updated = await updateUser(target.username, { is_active: nextActive })
      setUsers((prev) =>
        prev.map((item) => (item.username === target.username ? updated : item))
      )
      toast.add({
        title: nextActive ? "User enabled" : "User disabled",
        description: `@${target.username}`,
        type: "info",
      })
      void loadData()
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      toast.add({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not update user.",
        type: "error",
      })
    } finally {
      setPendingUsers((prev) => ({ ...prev, [target.username]: false }))
    }
  }

  const handleEditUserSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!editUserTarget) return
    if (!editUserExpiry) {
      setEditUserError("Expiry date is required.")
      return
    }
    if (editUserPassword && editUserPassword.length < 4) {
      setEditUserError("New password must be at least 4 characters.")
      return
    }

    setEditUserError(null)
    setSubmittingEditUser(true)
    try {
      const updated = await updateUser(editUserTarget.username, {
        expires_at: editUserExpiry,
        ...(editUserPassword ? { password: editUserPassword } : {}),
      })
      setUsers((prev) =>
        prev.map((item) => (item.username === updated.username ? updated : item))
      )
      setEditUserTarget(null)
      setEditUserPassword("")
      toast.add({
        title: "User updated",
        description: `@${updated.username}`,
        type: "success",
      })
      void loadData()
    } catch (err) {
      if (err instanceof AuthError) {
        setEditUserTarget(null)
        handleAuthFailure(err.message)
        return
      }
      setEditUserError(err instanceof Error ? err.message : "Could not update user.")
    } finally {
      setSubmittingEditUser(false)
    }
  }

  const handleDeleteUser = async (username: string) => {
    setPendingUsers((prev) => ({ ...prev, [username]: true }))
    try {
      await deleteUser(username)
      setUsers((prev) => prev.filter((item) => item.username !== username))
      setJobs((prev) => prev.filter((item) => item.owner !== username))
      toast.add({
        title: "User removed",
        description: `@${username} and their jobs were deleted`,
        type: "info",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure(err.message)
        return
      }
      toast.add({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete user.",
        type: "error",
      })
    } finally {
      setPendingUsers((prev) => ({ ...prev, [username]: false }))
    }
  }

  const filteredJobs = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return jobs.filter((job) => {
      if (statusFilter === "running" && !job.isrunning) return false
      if (statusFilter === "stopped" && job.isrunning) return false
      if (query) {
        const matchesEmail = job.email.toLowerCase().includes(query)
        const matchesOwner = (job.owner ?? "").toLowerCase().includes(query)
        if (!matchesEmail && !matchesOwner) return false
      }
      return true
    })
  }, [jobs, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const paginatedJobs = React.useMemo(
    () => filteredJobs.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredJobs, startIndex]
  )
  const pageItems = React.useMemo(
    () => getPageItems(currentPage, totalPages),
    [currentPage, totalPages]
  )

  const runningCount = jobs.filter((job) => job.isrunning).length
  const isDark = theme === "dark"
  const hasFilters = Boolean(search.trim()) || statusFilter !== "all"

  if (authState === "checking") {
    return (
      <div className="flex min-h-svh flex-col bg-background text-foreground">
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            <span>Checking session...</span>
          </div>
        </div>
        <BrandFooter />
      </div>
    )
  }

  if (authState === "unauthenticated") {
    return (
      <div className="flex min-h-svh flex-col bg-background text-foreground">
        <header className="w-full border-b bg-background">
          <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <TerminalIcon className="size-4" />
              </div>
              <span className="font-heading text-sm font-semibold tracking-tight sm:text-base">
                Pushpa Mail OTP
              </span>
            </div>

            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Toggle theme"
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </Button>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <Card className="w-full max-w-md gap-6 py-6">
            <CardHeader className="gap-2 px-6">
              <div className="mb-1 flex size-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <LockIcon className="size-4" />
              </div>
              <CardTitle className="text-xl">Sign In</CardTitle>
              <CardDescription>
                Enter your username and password to access mail_otp.
              </CardDescription>
            </CardHeader>

            <CardContent className="px-6">
              <form id="login-form" onSubmit={handleLoginSubmit}>
                <FieldGroup>
                  <Field data-invalid={loginError ? true : undefined}>
                    <FieldLabel htmlFor="login-username">Username</FieldLabel>
                    <Input
                      id="login-username"
                      type="text"
                      placeholder="username"
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value)
                        if (loginError) setLoginError(null)
                      }}
                      aria-invalid={loginError ? true : undefined}
                      autoFocus
                    />
                  </Field>

                  <Field data-invalid={loginError ? true : undefined}>
                    <FieldLabel htmlFor="admin-password">Password</FieldLabel>
                    <InputGroup className="h-10">
                      <InputGroupInput
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password..."
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value)
                          if (loginError) setLoginError(null)
                        }}
                        aria-invalid={loginError ? true : undefined}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-xs"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {loginError && <FieldError>{loginError}</FieldError>}
                  </Field>
                </FieldGroup>
              </form>
            </CardContent>

            <CardFooter className="px-6 py-4">
              <Button
                type="submit"
                form="login-form"
                size="lg"
                className="h-10 w-full"
                disabled={loggingIn}
              >
                {loggingIn ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <LockIcon data-icon="inline-start" />
                )}
                Sign In
              </Button>
            </CardFooter>
          </Card>
        </main>

        <BrandFooter />
      </div>
    )
  }

  const jobsCard = (
    <Card>
      <CardHeader className="gap-4 border-b">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle>Email Jobs</CardTitle>
            <CardDescription>
              {isDeveloper
                ? "Viewing all user jobs across MongoDB."
                : "Viewing only your own email jobs."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
              disabled={bulkPending || jobs.length === 0}
              onClick={() => void handleBulkStatus(true)}
            >
              <PlayIcon data-icon="inline-start" />
              Start All
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
              disabled={bulkPending || jobs.length === 0}
              onClick={() => void handleBulkStatus(false)}
            >
              <SquareIcon data-icon="inline-start" />
              Stop All
            </Button>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <InputGroup className="w-full sm:max-w-xs">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={isDeveloper ? "Search email or owner..." : "Search by email..."}
            />
          </InputGroup>

          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            value={[statusFilter]}
            onValueChange={(values) => {
              const next = values[0] as StatusFilter | undefined
              if (next) {
                setStatusFilter(next)
                setPage(1)
              }
            }}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="running">Running</ToggleGroupItem>
            <ToggleGroupItem value="stopped">Stopped</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex flex-col gap-3 py-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MailIcon />
              </EmptyMedia>
              <EmptyTitle>
                {jobs.length === 0 ? "No email jobs yet" : "No matching email jobs"}
              </EmptyTitle>
              <EmptyDescription>
                {jobs.length === 0
                  ? "Add your first email job to start a 16-day worker."
                  : "Try clearing the search query or changing the status filter."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {jobs.length === 0 ? (
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <PlusIcon data-icon="inline-start" />
                  Start Job
                </Button>
              ) : (
                hasFilters && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("")
                      setStatusFilter("all")
                      setPage(1)
                    }}
                  >
                    Reset Filters
                  </Button>
                )
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    {isDeveloper && <TableHead>Owner</TableHead>}
                    <TableHead>Status</TableHead>
                    <TableHead>Uptime</TableHead>
                    <TableHead>Requests</TableHead>
                    <TableHead>Control</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedJobs.map((job) => {
                    const busy = Boolean(pendingEmails[job.email])
                    return (
                      <TableRow key={job.email}>
                        <TableCell className="max-w-72 truncate font-mono text-sm">
                          {job.email}
                        </TableCell>
                        {isDeveloper && (
                          <TableCell>
                            <Badge variant="outline" className="font-mono">
                              @{job.owner}
                            </Badge>
                          </TableCell>
                        )}
                        <TableCell>
                          <Badge
                            variant={
                              job.isrunning
                                ? "success"
                                : job.uptime <= 0
                                  ? "warning"
                                  : "secondary"
                            }
                          >
                            {job.isrunning
                              ? "Running"
                              : job.uptime <= 0
                                ? "Expired"
                                : "Stopped"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                          {formatUptime(job.uptime)}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="font-medium text-foreground">
                              {job.total_requests}
                            </span>
                            <span className="text-border">·</span>
                            <span className="text-success">200: {job.status_200}</span>
                            <span className="text-border">·</span>
                            <span className="text-warning">429: {job.status_429}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Switch
                            aria-label={`Toggle ${job.email}`}
                            checked={job.isrunning}
                            disabled={busy}
                            onCheckedChange={(checked) =>
                              void handleToggle(job, checked)
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Reset uptime to 16d for ${job.email}`}
                                    disabled={busy || job.uptime >= defaultDuration}
                                    onClick={() => void handleResetUptime(job)}
                                  />
                                }
                              >
                                <RotateCcwIcon />
                              </TooltipTrigger>
                              <TooltipContent>Reset to 16d</TooltipContent>
                            </Tooltip>

                            <AlertDialog>
                              <AlertDialogTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Remove ${job.email}`}
                                    disabled={busy}
                                  />
                                }
                              >
                                <Trash2Icon />
                              </AlertDialogTrigger>
                              <AlertDialogContent size="sm">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remove email job?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This deletes <span className="font-mono">{job.email}</span> from MongoDB. Any active worker for it will stop automatically.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant="destructive"
                                    onClick={() => void handleDelete(job.email)}
                                  >
                                    Remove
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3 md:hidden">
              {paginatedJobs.map((job) => {
                const busy = Boolean(pendingEmails[job.email])
                return (
                  <div
                    key={job.email}
                    className="flex flex-col gap-3 rounded-lg border bg-background p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate font-mono text-sm font-medium">
                        {job.email}
                      </span>
                      <Badge
                        variant={
                          job.isrunning
                            ? "success"
                            : job.uptime <= 0
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {job.isrunning
                          ? "Running"
                          : job.uptime <= 0
                            ? "Expired"
                            : "Stopped"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                      <span className="whitespace-nowrap">
                        Left {formatUptime(job.uptime)}
                      </span>
                      {isDeveloper && job.owner && (
                        <span className="truncate">@{job.owner}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/40 px-2.5 py-1.5 font-mono text-xs tabular-nums">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-muted-foreground">Req</span>
                        <span className="font-medium text-foreground">
                          {job.total_requests}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-muted-foreground">200</span>
                        <span className="font-medium text-success">
                          {job.status_200}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-muted-foreground">429</span>
                        <span className="font-medium text-warning">
                          {job.status_429}
                        </span>
                      </div>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`Toggle ${job.email}`}
                          checked={job.isrunning}
                          disabled={busy}
                          onCheckedChange={(checked) =>
                            void handleToggle(job, checked)
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          {job.isrunning ? "Active" : "Paused"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Reset uptime to 16d for ${job.email}`}
                          disabled={busy || job.uptime >= defaultDuration}
                          onClick={() => void handleResetUptime(job)}
                        >
                          <RotateCcwIcon />
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Remove ${job.email}`}
                                disabled={busy}
                              />
                            }
                          >
                            <Trash2Icon />
                          </AlertDialogTrigger>
                          <AlertDialogContent size="sm">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove email job?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This deletes <span className="font-mono">{job.email}</span> from MongoDB. Any active worker for it will stop automatically.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                onClick={() => void handleDelete(job.email)}
                              >
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </CardContent>

      <CardFooter className="flex-col items-stretch justify-between gap-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-4">
          <span>Auto-syncs every 3 seconds</span>
          <span className="tabular-nums">
            {filteredJobs.length === 0
              ? "Showing 0 of 0 emails"
              : `Showing ${startIndex + 1}–${startIndex + paginatedJobs.length} of ${filteredJobs.length}`}
          </span>
        </div>

        {totalPages > 1 && (
          <Pagination className="mx-0 w-auto justify-center sm:justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  size="sm"
                  aria-disabled={currentPage === 1}
                  className={cn(currentPage === 1 && "pointer-events-none opacity-50")}
                  onClick={(e) => {
                    e.preventDefault()
                    if (currentPage > 1) setPage(currentPage - 1)
                  }}
                />
              </PaginationItem>

              {pageItems.map((item, idx) => (
                <PaginationItem key={item === "ellipsis" ? `ellipsis-${idx}` : item}>
                  {item === "ellipsis" ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href="#"
                      size="icon-sm"
                      isActive={item === currentPage}
                      onClick={(e) => {
                        e.preventDefault()
                        setPage(item)
                      }}
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  size="sm"
                  aria-disabled={currentPage === totalPages}
                  className={cn(currentPage === totalPages && "pointer-events-none opacity-50")}
                  onClick={(e) => {
                    e.preventDefault()
                    if (currentPage < totalPages) setPage(currentPage + 1)
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </CardFooter>
    </Card>
  )

  const usersCard = (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle>User Accounts</CardTitle>
            <CardDescription>
              Create client credentials with expiry dates. Users only see their own jobs.
            </CardDescription>
          </div>
          <Dialog
            open={createUserOpen}
            onOpenChange={(open) => {
              setCreateUserOpen(open)
              if (!open) setCreateUserError(null)
            }}
          >
            <DialogTrigger
              render={
                <Button size="sm" className="w-full sm:w-auto">
                  <UserPlusIcon data-icon="inline-start" />
                  Create User
                </Button>
              }
            />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create User Account</DialogTitle>
                <DialogDescription>
                  Issue username, password, and expiry date for a client.
                </DialogDescription>
              </DialogHeader>

              <form id="create-user-form" onSubmit={handleCreateUserSubmit}>
                <FieldGroup>
                  <Field data-invalid={createUserError ? true : undefined}>
                    <FieldLabel htmlFor="new-username">Username</FieldLabel>
                    <Input
                      id="new-username"
                      type="text"
                      placeholder="client1"
                      value={newUsername}
                      onChange={(e) => {
                        setNewUsername(e.target.value)
                        if (createUserError) setCreateUserError(null)
                      }}
                      autoFocus
                    />
                  </Field>

                  <Field data-invalid={createUserError ? true : undefined}>
                    <FieldLabel htmlFor="new-user-password">Password</FieldLabel>
                    <Input
                      id="new-user-password"
                      type="text"
                      placeholder="Minimum 4 characters"
                      value={newUserPassword}
                      onChange={(e) => {
                        setNewUserPassword(e.target.value)
                        if (createUserError) setCreateUserError(null)
                      }}
                    />
                  </Field>

                  <Field data-invalid={createUserError ? true : undefined}>
                    <FieldLabel htmlFor="new-user-expiry">Expiry Date</FieldLabel>
                    <Input
                      id="new-user-expiry"
                      type="date"
                      value={newUserExpiry}
                      onChange={(e) => {
                        setNewUserExpiry(e.target.value)
                        if (createUserError) setCreateUserError(null)
                      }}
                    />
                    {createUserError ? (
                      <FieldError>{createUserError}</FieldError>
                    ) : (
                      <FieldDescription>
                        Account and active jobs stop automatically after this date.
                      </FieldDescription>
                    )}
                  </Field>
                </FieldGroup>
              </form>

              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  Cancel
                </DialogClose>
                <Button
                  type="submit"
                  form="create-user-form"
                  disabled={submittingUser}
                >
                  {submittingUser && <Spinner data-icon="inline-start" />}
                  Create Account
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {usersLoading ? (
          <div className="flex flex-col gap-3 py-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : users.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>No user accounts yet</EmptyTitle>
              <EmptyDescription>
                Create a client account with a password and expiry date.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm" onClick={() => setCreateUserOpen(true)}>
                <UserPlusIcon data-icon="inline-start" />
                Create User
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Jobs</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const busy = Boolean(pendingUsers[u.username])
                    const statusLabel = !u.is_active
                      ? "Disabled"
                      : u.is_expired
                        ? "Expired"
                        : "Active"
                    const statusVariant = !u.is_active
                      ? "destructive"
                      : u.is_expired
                        ? "warning"
                        : "success"
                    return (
                      <TableRow key={u.username}>
                        <TableCell className="font-mono text-sm font-medium">
                          @{u.username}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant}>{statusLabel}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                          {formatExpiryDate(u.expires_at)}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {u.job_count}
                        </TableCell>
                        <TableCell>
                          <Switch
                            aria-label={`Toggle user ${u.username}`}
                            checked={u.is_active}
                            disabled={busy}
                            onCheckedChange={(checked) =>
                              void handleToggleUserActive(u, checked)
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Edit ${u.username}`}
                                    disabled={busy}
                                    onClick={() => {
                                      setEditUserTarget(u)
                                      setEditUserExpiry(formatExpiryDate(u.expires_at))
                                      setEditUserPassword("")
                                      setEditUserError(null)
                                    }}
                                  />
                                }
                              >
                                <PencilIcon />
                              </TooltipTrigger>
                              <TooltipContent>Edit expiry / password</TooltipContent>
                            </Tooltip>

                            <AlertDialog>
                              <AlertDialogTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Delete user ${u.username}`}
                                    disabled={busy}
                                  />
                                }
                              >
                                <Trash2Icon />
                              </AlertDialogTrigger>
                              <AlertDialogContent size="sm">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete @{u.username}?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This removes @{u.username} and deletes all {u.job_count} of their email job(s).
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    variant="destructive"
                                    onClick={() => void handleDeleteUser(u.username)}
                                  >
                                    Delete User
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-2.5 md:hidden">
              {users.map((u) => {
                const busy = Boolean(pendingUsers[u.username])
                const statusLabel = !u.is_active
                  ? "Disabled"
                  : u.is_expired
                    ? "Expired"
                    : "Active"
                const statusVariant = !u.is_active
                  ? "destructive"
                  : u.is_expired
                    ? "warning"
                    : "success"
                return (
                  <div
                    key={u.username}
                    className="flex flex-col gap-3 rounded-lg border bg-background p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium">
                        @{u.username}
                      </span>
                      <Badge variant={statusVariant}>{statusLabel}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums">
                        Exp: {formatExpiryDate(u.expires_at)}
                      </span>
                      <Badge variant="outline" className="font-mono tabular-nums">
                        {u.job_count} jobs
                      </Badge>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`Toggle user ${u.username}`}
                          checked={u.is_active}
                          disabled={busy}
                          onCheckedChange={(checked) =>
                            void handleToggleUserActive(u, checked)
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          {u.is_active ? "Enabled" : "Disabled"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">

                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${u.username}`}
                          disabled={busy}
                          onClick={() => {
                            setEditUserTarget(u)
                            setEditUserExpiry(formatExpiryDate(u.expires_at))
                            setEditUserPassword("")
                            setEditUserError(null)
                          }}
                        >
                          <PencilIcon />
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete user ${u.username}`}
                                disabled={busy}
                              />
                            }
                          >
                            <Trash2Icon />
                          </AlertDialogTrigger>
                          <AlertDialogContent size="sm">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete @{u.username}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This removes @{u.username} and deletes all {u.job_count} of their email job(s).
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                onClick={() => void handleDeleteUser(u.username)}
                              >
                                Delete User
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>Accounts enforced on login, API calls, and workers</span>
        <span className="tabular-nums">{users.length} account(s)</span>
      </CardFooter>

      <Dialog
        open={Boolean(editUserTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setEditUserTarget(null)
            setEditUserError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit @{editUserTarget?.username}</DialogTitle>
            <DialogDescription>
              Update account expiry date or optionally set a new password.
            </DialogDescription>
          </DialogHeader>

          <form id="edit-user-form" onSubmit={handleEditUserSubmit}>
            <FieldGroup>
              <Field data-invalid={editUserError ? true : undefined}>
                <FieldLabel htmlFor="edit-user-expiry">Expiry Date</FieldLabel>
                <Input
                  id="edit-user-expiry"
                  type="date"
                  value={editUserExpiry}
                  onChange={(e) => {
                    setEditUserExpiry(e.target.value)
                    if (editUserError) setEditUserError(null)
                  }}
                />
              </Field>

              <Field data-invalid={editUserError ? true : undefined}>
                <FieldLabel htmlFor="edit-user-password">
                  New Password (optional)
                </FieldLabel>
                <Input
                  id="edit-user-password"
                  type="text"
                  placeholder="Leave blank to keep current password"
                  value={editUserPassword}
                  onChange={(e) => {
                    setEditUserPassword(e.target.value)
                    if (editUserError) setEditUserError(null)
                  }}
                />
                {editUserError && <FieldError>{editUserError}</FieldError>}
              </Field>
            </FieldGroup>
          </form>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              form="edit-user-form"
              disabled={submittingEditUser}
            >
              {submittingEditUser && <Spinner data-icon="inline-start" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <TerminalIcon className="size-4" />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-heading text-sm font-semibold tracking-tight sm:text-base">
                Pushpa Mail OTP
              </span>
              {!isDeveloper && currentUser?.expires_at && (
                <Badge variant="outline" className="hidden font-mono sm:inline-flex">
                  Exp {formatExpiryDate(currentUser.expires_at)}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge
              variant={error ? "destructive" : "success"}
              className="hidden md:inline-flex"
            >
              {error ? "Disconnected" : "Live · 3s"}
            </Badge>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Refresh jobs"
                    onClick={handleRefresh}
                    disabled={refreshing}
                  />
                }
              >
                {refreshing ? <Spinner /> : <RefreshCwIcon />}
              </TooltipTrigger>
              <TooltipContent>Refresh now</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Toggle theme"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                  />
                }
              >
                {isDark ? <SunIcon /> : <MoonIcon />}
              </TooltipTrigger>
              <TooltipContent>
                {isDark ? "Switch to light" : "Switch to dark"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Sign out"
                    onClick={handleLogout}
                  />
                }
              >
                <LogOutIcon />
              </TooltipTrigger>
              <TooltipContent>Sign out</TooltipContent>
            </Tooltip>

            <Dialog
              open={addOpen}
              onOpenChange={(open) => {
                setAddOpen(open)
                if (!open) {
                  setAddError(null)
                }
              }}
            >
              <DialogTrigger
                render={
                  <Button size="sm">
                    <PlusIcon data-icon="inline-start" />
                    <span className="hidden sm:inline">Add Email</span>
                    <span className="sm:hidden">Add</span>
                  </Button>
                }
              />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Start Email Job</DialogTitle>
                  <DialogDescription>
                    Starts immediately with a 16-day countdown in {dbNamespace}.
                  </DialogDescription>
                </DialogHeader>

                <form id="add-email-form" onSubmit={handleAddSubmit}>
                  <FieldGroup>
                    <Field data-invalid={addError ? true : undefined}>
                      <FieldLabel htmlFor="job-email">Email</FieldLabel>
                      <Input
                        id="job-email"
                        type="email"
                        placeholder="user@gmail.com"
                        value={newEmail}
                        onChange={(e) => {
                          setNewEmail(e.target.value)
                          if (addError) setAddError(null)
                        }}
                        aria-invalid={addError ? true : undefined}
                        autoFocus
                      />
                      {addError ? (
                        <FieldError>{addError}</FieldError>
                      ) : (
                        <FieldDescription>
                          Stored as lowercase and starts running right away.
                        </FieldDescription>
                      )}
                    </Field>
                  </FieldGroup>
                </form>

                <DialogFooter>
                  <DialogClose render={<Button variant="outline" />}>
                    Cancel
                  </DialogClose>
                  <Button
                    type="submit"
                    form="add-email-form"
                    disabled={submittingAdd}
                  >
                    {submittingAdd ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <PlayIcon data-icon="inline-start" />
                    )}
                    Start Job
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
            Worker Control
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage email jobs, toggle running state, and monitor 16-day uptime.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card size="sm">
            <CardHeader>
              <CardDescription>Total Emails</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{jobs.length}</CardTitle>
              <CardAction>
                <div className="flex size-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <MailIcon className="size-4" />
                </div>
              </CardAction>
            </CardHeader>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardDescription>Running Workers</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {runningCount}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / {jobs.length}
                </span>
              </CardTitle>
              <CardAction>
                <div className="flex size-9 items-center justify-center rounded-lg border border-success/25 bg-success/12 text-success">
                  <ActivityIcon className="size-4" />
                </div>
              </CardAction>
            </CardHeader>
          </Card>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Backend or database unavailable</AlertTitle>
            <AlertDescription>
              {error} — make sure python3 app.py is running.
            </AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                Retry
              </Button>
            </AlertAction>
          </Alert>
        )}

        {isDeveloper ? (
          <Tabs defaultValue="jobs" className="gap-4">
            <TabsList className="grid w-full grid-cols-2 sm:w-fit">
              <TabsTrigger value="jobs">
                <MailIcon data-icon="inline-start" />
                Email Jobs
              </TabsTrigger>
              <TabsTrigger value="users">
                <UsersIcon data-icon="inline-start" />
                Users ({users.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="jobs">{jobsCard}</TabsContent>
            <TabsContent value="users">{usersCard}</TabsContent>
          </Tabs>
        ) : (
          jobsCard
        )}
      </main>

      <BrandFooter />
    </div>
  )
}

export default App
