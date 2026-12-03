import { cn } from "cn"
import * as React from "react"
import {
  ActivityIcon,
  AlertCircleIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  LogOutIcon,
  MailIcon,
  MoonIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  SquareIcon,
  SunIcon,
  TerminalIcon,
  Trash2Icon,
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
  FieldContent,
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
  deleteJob,
  fetchJobs,
  login,
  setAllJobsStatus,
  updateJob,
  verifySession,
  type Job,
} from "@/lib/api"

type StatusFilter = "all" | "running" | "stopped"
type AuthState = "checking" | "unauthenticated" | "authenticated"

const PAGE_SIZE = 10
const DEFAULT_DURATION_SECONDS = 16 * 24 * 60 * 60
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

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
          href="https://discord.com/invite/9hyVhnqgyQ"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Built by <span className="font-medium text-foreground">@lokeshpkz</span>
        </a>
      </div>
    </footer>
  )
}

export function App() {
  const { theme, setTheme } = useTheme()

  const [authState, setAuthState] = React.useState<AuthState>("checking")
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
  const [newRunning, setNewRunning] = React.useState(false)
  const [addError, setAddError] = React.useState<string | null>(null)
  const [submittingAdd, setSubmittingAdd] = React.useState(false)

  const handleAuthFailure = React.useCallback((message?: string) => {
    clearStoredToken()
    setJobs([])
    setAuthState("unauthenticated")
    setLoading(true)
    setError(null)
    if (message) {
      toast.add({
        title: "Session expired",
        description: message,
        type: "warning",
      })
    }
  }, [])

  React.useEffect(() => {
    let active = true
    const check = async () => {
      try {
        const ok = await verifySession()
        if (!active) return
        setAuthState(ok ? "authenticated" : "unauthenticated")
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

  const loadJobs = React.useCallback(async () => {
    try {
      const data = await fetchJobs()
      setJobs(data.jobs)
      setDbNamespace(`${data.db}.${data.collection}`)
      if (typeof data.default_duration === "number" && data.default_duration > 0) {
        setDefaultDuration(data.default_duration)
      }
      setError(null)
    } catch (err) {
      if (err instanceof AuthError) {
        handleAuthFailure("Please sign in again.")
        return
      }
      const message = err instanceof Error ? err.message : "Failed to load jobs."
      setError(message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [handleAuthFailure])

  const handleRefresh = () => {
    setRefreshing(true)
    void loadJobs()
  }

  React.useEffect(() => {
    if (authState !== "authenticated") {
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
        setError(null)
      } catch (err) {
        if (!active) return
        if (err instanceof AuthError) {
          handleAuthFailure("Please sign in again.")
          return
        }
        const message = err instanceof Error ? err.message : "Failed to load jobs."
        setError(message)
      } finally {
        if (active) setLoading(false)
      }
    }
    void runInitial()

    const timer = window.setInterval(() => {
      void loadJobs()
    }, 3000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [authState, loadJobs, handleAuthFailure])

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!loginPassword) {
      setLoginError("Please enter the password.")
      return
    }

    setLoginError(null)
    setLoggingIn(true)
    try {
      await login(loginPassword)
      setLoginPassword("")
      setShowPassword(false)
      setLoading(true)
      setAuthState("authenticated")
      toast.add({
        title: "Signed in",
        description: "Access granted to mail_otp control panel.",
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
    setJobs([])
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
        handleAuthFailure("Please sign in again.")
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
        handleAuthFailure("Please sign in again.")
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
        handleAuthFailure("Please sign in again.")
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
        handleAuthFailure("Please sign in again.")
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
      const created = await createJob(clean, newRunning)
      setJobs((prev) =>
        [...prev, created].sort((a, b) => a.email.localeCompare(b.email))
      )
      setNewEmail("")
      setNewRunning(false)
      setAddOpen(false)
      toast.add({
        title: "Email added",
        description: created.email,
        type: "success",
      })
    } catch (err) {
      if (err instanceof AuthError) {
        setAddOpen(false)
        handleAuthFailure("Please sign in again.")
        return
      }
      setAddError(err instanceof Error ? err.message : "Could not add email.")
    } finally {
      setSubmittingAdd(false)
    }
  }

  const filteredJobs = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return jobs.filter((job) => {
      if (statusFilter === "running" && !job.isrunning) return false
      if (statusFilter === "stopped" && job.isrunning) return false
      if (query && !job.email.toLowerCase().includes(query)) return false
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
  const totalUptime = jobs.reduce((sum, job) => sum + job.uptime, 0)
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
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-foreground">
                <TerminalIcon className="size-4" />
              </div>
              <span className="font-heading text-sm font-semibold tracking-tight sm:text-base">
                mail_otp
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
              <div className="mb-1 flex size-10 items-center justify-center rounded-lg border bg-muted/50 text-foreground">
                <LockIcon className="size-4" />
              </div>
              <CardTitle className="text-xl">Admin Access</CardTitle>
              <CardDescription>
                Enter your password to unlock the mail_otp control panel.
              </CardDescription>
            </CardHeader>

            <CardContent className="px-6">
              <form id="login-form" onSubmit={handleLoginSubmit}>
                <FieldGroup>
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
                        autoFocus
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

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-foreground">
              <TerminalIcon className="size-4" />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-heading text-sm font-semibold tracking-tight sm:text-base">
                mail_otp
              </span>
              <Badge variant="outline" className="hidden font-mono sm:inline-flex">
                {dbNamespace}
              </Badge>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge
              variant={error ? "destructive" : "secondary"}
              className="hidden sm:inline-flex"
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
                  <DialogTitle>Add Email Job</DialogTitle>
                  <DialogDescription>
                    Starts with a 16-day countdown in {dbNamespace}.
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
                          Stored as lowercase in {dbNamespace}.
                        </FieldDescription>
                      )}
                    </Field>

                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel htmlFor="job-running">Start immediately</FieldLabel>
                        <FieldDescription>
                          Sets initial isrunning flag to true.
                        </FieldDescription>
                      </FieldContent>
                      <Switch
                        id="job-running"
                        checked={newRunning}
                        onCheckedChange={setNewRunning}
                      />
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
                    {submittingAdd && <Spinner data-icon="inline-start" />}
                    Save Email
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
            Manage MongoDB email jobs, toggle running state, and monitor live uptime.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card size="sm">
            <CardHeader>
              <CardDescription>Total Emails</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{jobs.length}</CardTitle>
              <CardAction>
                <div className="flex size-8 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground">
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
                <div className="flex size-8 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground">
                  <ActivityIcon className="size-4" />
                </div>
              </CardAction>
            </CardHeader>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardDescription>Remaining Uptime</CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {formatUptime(totalUptime)}
              </CardTitle>
              <CardAction>
                <div className="flex size-8 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground">
                  <ClockIcon className="size-4" />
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

        <Card>
          <CardHeader className="gap-4 border-b">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <CardTitle>Email Jobs</CardTitle>
                <CardDescription>
                  Switch off any email to stop its active worker automatically.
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
                  placeholder="Search by email..."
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
                      ? "Add your first email job to start controlling workers from here."
                      : "Try clearing the search query or changing the status filter."}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  {jobs.length === 0 ? (
                    <Button size="sm" onClick={() => setAddOpen(true)}>
                      <PlusIcon data-icon="inline-start" />
                      Add Email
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
                        <TableHead>Status</TableHead>
                        <TableHead>Uptime</TableHead>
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
                            <TableCell>
                              <Badge
                                variant={
                                  job.isrunning
                                    ? "default"
                                    : job.uptime <= 0
                                      ? "outline"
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

                <div className="flex flex-col gap-2.5 md:hidden">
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
                                ? "default"
                                : job.uptime <= 0
                                  ? "outline"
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

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            Left: {formatUptime(job.uptime)}
                          </span>

                          <div className="flex items-center gap-2">
                            <Switch
                              aria-label={`Toggle ${job.email}`}
                              checked={job.isrunning}
                              disabled={busy}
                              onCheckedChange={(checked) =>
                                void handleToggle(job, checked)
                              }
                            />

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
      </main>

      <BrandFooter />
    </div>
  )
}

export default App
