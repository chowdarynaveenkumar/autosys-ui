"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Play,
  PlayCircle,
  Square,
  PauseCircle,
  SkipForward,
  MoreHorizontal,
  PauseIcon as HandPause,
  HandIcon as HandStop,
  Snowflake,
  Ban,
  RefreshCw,
} from "lucide-react"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { motion } from "framer-motion"
import {
  startJob,
  forceStartJob,
  cancelJob,
  holdJob,
  offHoldJob,
  iceJob,
  offIceJob,
  noexecJob,
  offNoexecJob,
  restartJob,
  resumeJob,
  suspendJob,
} from "@/lib/api"
import type { Job } from "@/types/job"
import type { ServerConfig } from "@/types/server-config"

interface JobActionButtonsProps {
  job: Job
  onSuccess: (action: string) => void
  onError: (action: string, error: string) => void
  serverConfig?: ServerConfig | null
}

export function JobActionButtons({ job, onSuccess, onError, serverConfig }: JobActionButtonsProps) {
  const [loading, setLoading] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    action: string
    title: string
    description: string
    handler: () => Promise<void>
  } | null>(null)

  const handleAction = async (actionName: string, actionFn: () => Promise<void>, requiresConfirmation = false) => {
    if (requiresConfirmation) {
      let title = `Confirm ${actionName}`
      let description = `Are you sure you want to ${actionName.toLowerCase()} the job "${job.name}"?`

      if (actionName === "Cancel") {
        title = "Confirm Job Cancellation"
        description = `This will kill the running job "${job.name}". Are you sure you want to continue?`
      }

      setConfirmAction({
        action: actionName,
        title,
        description,
        handler: async () => {
          await executeAction(actionName, actionFn)
        },
      })
    } else {
      await executeAction(actionName, actionFn)
    }
  }

  const executeAction = async (actionName: string, actionFn: () => Promise<void>) => {
    setLoading(actionName)
    try {
      await actionFn()
      onSuccess(actionName)
    } catch (err) {
      onError(actionName, err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(null)
      setConfirmAction(null)
    }
  }

  // Define action handlers
  const handleStartJob = () => {
    return handleAction("Start", async () => {
      await startJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleForceStartJob = () => {
    return handleAction(
      "Force Start",
      async () => {
        await forceStartJob(job.name, job.application, job.group, serverConfig)
      },
      true,
    )
  }

  const handleCancelJob = () => {
    return handleAction(
      "Cancel",
      async () => {
        await cancelJob(job.name, job.application, job.group, serverConfig)
      },
      true,
    )
  }

  const handleHoldJob = () => {
    return handleAction("Hold", async () => {
      await holdJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleOffHoldJob = () => {
    return handleAction("Off Hold", async () => {
      await offHoldJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleIceJob = () => {
    return handleAction("Ice", async () => {
      await iceJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleOffIceJob = () => {
    return handleAction("Off Ice", async () => {
      await offIceJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleNoexecJob = () => {
    return handleAction("Noexec", async () => {
      await noexecJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleOffNoexecJob = () => {
    return handleAction("Off Noexec", async () => {
      await offNoexecJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleRestartJob = () => {
    return handleAction(
      "Restart",
      async () => {
        await restartJob(job.name, job.application, job.group, serverConfig)
      },
      true,
    )
  }

  const handleResumeJob = () => {
    return handleAction("Resume", async () => {
      await resumeJob(job.name, job.application, job.group, serverConfig)
    })
  }

  const handleSuspendJob = () => {
    return handleAction("Suspend", async () => {
      await suspendJob(job.name, job.application, job.group, serverConfig)
    })
  }

  // Determine which buttons to show based on job status
  const isRunning = job.status === "RUNNING"
  const isOnHold = job.status === "ON_HOLD"
  const isOnIce = job.status === "ON_ICE"
  const isOnNoexec = job.status === "ON_NOEXEC"
  const isSuspended = job.status === "SUSPENDED"

  // Button style variants
  const getButtonStyle = (type: string) => {
    switch (type) {
      case "start":
        return "bg-status-running hover:bg-status-running/80 text-white"
      case "cancel":
        return "bg-status-failure hover:bg-status-failure/80 text-white"
      case "hold":
        return "border-status-onhold text-status-onhold hover:bg-status-onhold/10"
      case "more":
        return "border-primary/30 hover:border-primary/50 hover:bg-primary/10"
      default:
        return ""
    }
  }

  return (
    <>
      <motion.div
        className="flex flex-wrap gap-2"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {!isRunning && (
          <Button
            variant="default"
            size="sm"
            onClick={handleStartJob}
            disabled={loading !== null}
            className={`transition-all duration-300 ${getButtonStyle("start")}`}
          >
            {loading === "Start" ? <LoadingSpinner size="sm" className="mr-2" /> : <Play className="h-4 w-4 mr-2" />}
            <span>Start</span>
          </Button>
        )}

        {isRunning && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleCancelJob}
            disabled={loading !== null}
            className={`transition-all duration-300 ${getButtonStyle("cancel")}`}
          >
            {loading === "Cancel" ? <LoadingSpinner size="sm" className="mr-2" /> : <Square className="h-4 w-4 mr-2" />}
            <span>Cancel</span>
          </Button>
        )}

        {!isOnHold ? (
          <Button
            variant="outline"
            size="sm"
            onClick={handleHoldJob}
            disabled={loading !== null}
            className={`transition-all duration-300 ${getButtonStyle("hold")}`}
          >
            {loading === "Hold" ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <HandPause className="h-4 w-4 mr-2" />
            )}
            <span>Hold</span>
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={handleOffHoldJob}
            disabled={loading !== null}
            className={`transition-all duration-300 ${getButtonStyle("hold")}`}
          >
            {loading === "Off Hold" ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <HandStop className="h-4 w-4 mr-2" />
            )}
            <span>Off Hold</span>
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={loading !== null}
              className={`transition-all duration-300 ${getButtonStyle("more")}`}
            >
              <MoreHorizontal className="h-4 w-4 mr-2" />
              <span>More Actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="animate-in fade-in-80 zoom-in-95 duration-300">
            <DropdownMenuItem
              onClick={handleForceStartJob}
              className="cursor-pointer transition-colors duration-200 hover:bg-status-running/10 hover:text-status-running"
            >
              <PlayCircle className="h-4 w-4 mr-2" />
              Force Start
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={handleRestartJob}
              className="cursor-pointer transition-colors duration-200 hover:bg-primary/10 hover:text-primary"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Restart
            </DropdownMenuItem>

            {!isOnIce ? (
              <DropdownMenuItem
                onClick={handleIceJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-onice/10 hover:text-status-onice"
              >
                <Snowflake className="h-4 w-4 mr-2" />
                Ice
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={handleOffIceJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-onice/10 hover:text-status-onice"
              >
                <Snowflake className="h-4 w-4 mr-2" />
                Off Ice
              </DropdownMenuItem>
            )}

            {!isOnNoexec ? (
              <DropdownMenuItem
                onClick={handleNoexecJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-onnoexec/10 hover:text-status-onnoexec"
              >
                <Ban className="h-4 w-4 mr-2" />
                Noexec
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={handleOffNoexecJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-onnoexec/10 hover:text-status-onnoexec"
              >
                <Ban className="h-4 w-4 mr-2" />
                Off Noexec
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            {!isSuspended ? (
              <DropdownMenuItem
                onClick={handleSuspendJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-suspended/10 hover:text-status-suspended"
              >
                <PauseCircle className="h-4 w-4 mr-2" />
                Suspend
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={handleResumeJob}
                className="cursor-pointer transition-colors duration-200 hover:bg-status-running/10 hover:text-status-running"
              >
                <SkipForward className="h-4 w-4 mr-2" />
                Resume
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent className="animate-in fade-in-80 zoom-in-95 duration-300">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmAction?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="transition-all duration-300 hover:bg-muted/50">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmAction?.handler()}
              className="bg-primary hover:bg-primary/80 transition-all duration-300"
            >
              {loading ? <LoadingSpinner size="sm" /> : "Continue"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
