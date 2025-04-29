"use client"

import React from "react"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { JobStatusBadge } from "@/components/job-status-badge"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { MotionDiv, MotionTr } from "@/lib/motion"
import { AnimatePresence } from "framer-motion"
import { fetchJobRunHistory } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import { JobRunEvents } from "@/components/job-run-events"
import { ChevronDown, ChevronUp } from "lucide-react"
import type { JobRun } from "@/types/job"

interface JobRunHistoryPanelProps {
  jobName: string
}

export function JobRunHistoryPanel({ jobName }: JobRunHistoryPanelProps) {
  const { selectedServer } = useServer()
  const [runHistory, setRunHistory] = useState<JobRun[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedRunId, setExpandedRunId] = useState<number | null>(null)
  const [loadingDetails, setLoadingDetails] = useState(false)

  useEffect(() => {
    const loadRunHistory = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await fetchJobRunHistory(jobName, 10, selectedServer) // Fetch last 10 runs
        setRunHistory(data)
      } catch (err) {
        setError("Failed to load run history. Please try again.")
        console.error("Error loading run history:", err)
      } finally {
        setLoading(false)
      }
    }

    loadRunHistory()
  }, [jobName, selectedServer])

  const formatDateTime = (dateTimeStr: string) => {
    if (!dateTimeStr) return "-"

    const date = new Date(dateTimeStr)
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date)
  }

  const calculateDuration = (startTime: string, endTime: string) => {
    if (!startTime || !endTime) return "-"

    const start = new Date(startTime).getTime()
    const end = new Date(endTime).getTime()

    if (isNaN(start) || isNaN(end)) return "-"

    const durationMs = end - start

    if (durationMs < 0) return "-"

    // Format duration
    const seconds = Math.floor(durationMs / 1000) % 60
    const minutes = Math.floor(durationMs / (1000 * 60)) % 60
    const hours = Math.floor(durationMs / (1000 * 60 * 60))

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    } else {
      return `${seconds}s`
    }
  }

  const handleRowClick = async (run: JobRun) => {
    // If already expanded, collapse it
    if (expandedRunId === run.runNum) {
      setExpandedRunId(null)
      return
    }

    // If this run already has events, just expand it
    if (run.events) {
      setExpandedRunId(run.runNum)
      return
    }

    // Otherwise, fetch the detailed run information
    setExpandedRunId(run.runNum)
    setLoadingDetails(true)

    try {
      const detailedRun = await fetchJobRunHistory(
        jobName,
        1,
        selectedServer,
        true, // verbose
        run.runNum,
      )

      if (detailedRun.length > 0 && detailedRun[0].events) {
        // Update the run in the history with the detailed information
        setRunHistory((prevHistory) =>
          prevHistory.map((historyRun) =>
            historyRun.runNum === run.runNum ? { ...historyRun, events: detailedRun[0].events } : historyRun,
          ),
        )
      }
    } catch (err) {
      console.error("Error loading run details:", err)
    } finally {
      setLoadingDetails(false)
    }
  }

  if (loading) {
    return (
      <Card className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex items-center gap-2">
            Run History
            <LoadingSpinner size="sm" className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4 space-y-2">
            {Array(5)
              .fill(0)
              .map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-12 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]"
                />
              ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border border-destructive/20 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-destructive/5">
          <CardTitle>Run History</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="bg-destructive/10 text-destructive p-3 rounded-md border border-destructive/20 animate-pulse">
            {error}
          </div>
          <Button
            variant="outline"
            className="mt-4 w-full transition-all duration-300 hover:bg-primary/10 hover:text-primary hover:border-primary/50"
            onClick={() => setLoading(true)}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md">
      <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
        <CardTitle>Run History</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <AnimatePresence>
          {runHistory.length === 0 ? (
            <MotionDiv
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-8 text-muted-foreground"
            >
              No run history available for this job.
            </MotionDiv>
          ) : (
            <div className="border-t">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="w-[40px]"></TableHead>
                    <TableHead>Run</TableHead>
                    <TableHead>Retry</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {runHistory.map((run) => (
                      <React.Fragment key={run.runNum}>
                        <MotionTr
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`transition-colors duration-300 hover:bg-muted/50 cursor-pointer ${
                            expandedRunId === run.runNum ? "bg-muted/30" : ""
                          }`}
                          onClick={() => handleRowClick(run)}
                        >
                          <TableCell className="w-[40px] p-2">
                            {loadingDetails && expandedRunId === run.runNum ? (
                              <LoadingSpinner size="sm" />
                            ) : expandedRunId === run.runNum ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            )}
                          </TableCell>
                          <TableCell className="font-medium">{run.runNum}</TableCell>
                          <TableCell className="font-medium">{run.ntry}</TableCell>
                          <TableCell>
                            <JobStatusBadge status={run.strStatus} pulse={run.strStatus === "RUNNING"} />
                          </TableCell>
                        </MotionTr>

                        {/* Expanded details */}
                        {expandedRunId === run.runNum && (
                          <TableRow>
                            <TableCell colSpan={7} className="p-0 border-t-0">
                              <div className="bg-muted/5 p-4">
                                <div className="grid grid-cols-1 gap-4">
                                  <div>
                                    <div className="text-sm font-medium mb-1">Run Details</div>
                                    <div className="text-sm grid grid-cols-2 gap-x-4 gap-y-1">

                                      <div className="text-muted-foreground">Run Number:</div>
                                      <div>{run.runNum || "-"}</div>
                                      
                                      <div className="text-muted-foreground">Retry:</div>
                                      <div>{run.ntry || "-"}</div>
                                      
                                      <div className="text-muted-foreground">Run Machine:</div>
                                      <div>{run.runMachine || "-"}</div>
                                      
                                      <div className="text-muted-foreground">Start Time</div>
                                      <div>{formatDateTime(run.runStartTime) || "-"}</div>
                                      
                                      <div className="text-muted-foreground">End Time</div>
                                      <div>{formatDateTime(run.runEndTime) || "-"}</div>

                                      <div className="text-muted-foreground">Duration:</div>
                                      <div>{calculateDuration(run.runStartTime, run.runEndTime)}</div>
                                      
                                      <div className="text-muted-foreground">Exit Code:</div>
                                      <div>{run.exitCode}</div>
                                    </div>
                                  </div>
                                </div>

                                {/* Events section */}
                                {loadingDetails ? (
                                  <div className="mt-4 flex items-center justify-center p-4">
                                    <LoadingSpinner size="md" className="mr-2" />
                                    <span>Loading events...</span>
                                  </div>
                                ) : run.events && run.events.event && run.events.event.length > 0 ? (
                                  <JobRunEvents events={run.events.event} />
                                ) : (
                                  <div className="mt-4 text-center text-muted-foreground p-4">
                                    No event information available for this run.
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}
