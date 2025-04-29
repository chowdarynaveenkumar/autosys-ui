"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { JobStatusBadge } from "@/components/job-status-badge"
import { JobActionButtons } from "@/components/job-action-buttons"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { MotionDiv, fadeIn, slideUp } from "@/lib/motion"
import { AnimatePresence } from "framer-motion"
import { fetchJobDetails } from "@/lib/api"
import { fetchJobDef } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import type { Job, JobDef } from "@/types/job"

interface JobDetailsPanelProps {
  job: Job
  jobDef: JobDef
  onActionSuccess: (action: string) => void
  onActionError: (action: string, error: string) => void
}

export function JobDetailsPanel({ job, onActionSuccess, onActionError }: JobDetailsPanelProps) {
  const { selectedServer } = useServer()
  const [jobDetails, setJobDetails] = useState<Job | null>(null)
  const [jobDefDetails, setJobDefDetails] = useState<JobDef | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadJobDetails = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await fetchJobDetails(job.name, selectedServer)
        setJobDetails(data)
      } catch (err) {
        setError("Failed to load job details. Please try again.")
        console.error("Error loading job details:", err)
      } finally {
        setLoading(false)
      }
    }

    loadJobDetails()
  }, [job.name, selectedServer])

  /*
  useEffect(() => {
    const loadJobDefDetails = async () => {
        setLoading(true)
        setError(null)
  
        try {
          const jobDef = await fetchJobDef(job.name, selectedServer)
          setJobDefDetails(jobDef)
          } catch (err) {
          setError("Failed to load job def details. Please try again.")
          console.error("Error loading job def details:", err)
        } finally {
          setLoading(false)
        }
      }
    loadJobDefDetails()
  }, [job.name, selectedServer])
*/
  if (loading) {
    return (
      <Card className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex items-center gap-2">
            <Skeleton className="h-6 w-3/4 bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
            <LoadingSpinner size="sm" className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-4">
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-4 w-1/3 bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
                <Skeleton className="h-4 w-1/2 bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
              </div>
            ))}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border border-destructive/20 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-destructive/5">
          <CardTitle>Job Details</CardTitle>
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

  const details = jobDetails || job
  const defDetails = jobDefDetails || job

  return (
    <AnimatePresence mode="wait">
      <MotionDiv
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={fadeIn}
        className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md rounded-md"
      >
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
            <CardTitle className="text-xl">{details.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4">
            <MotionDiv variants={slideUp}>
              <JobActionButtons
                job={details}
                onSuccess={onActionSuccess}
                onError={onActionError}
                serverConfig={selectedServer}
              />
            </MotionDiv>

            <MotionDiv
              variants={slideUp}
              className="space-y-2 rounded-md border p-3 bg-card transition-all duration-300 hover:shadow-sm"
            >
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Status:</span>
                <JobStatusBadge status={details.strStatus} pulse={details.strStatus === "RUNNING"} />
              </div>

              <div className="flex justify-between">
                <span className="text-sm font-medium">Type:</span>
                <span className="text-sm">{details.jobType || "N/A"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm font-medium">Machine:</span>
                <span className="text-sm">{details.machine || "N/A"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm font-medium">Application:</span>
                <span className="text-sm">{details.application || "-"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm font-medium">Group:</span>
                <span className="text-sm">{details.group || "-"}</span>
              </div>

              {details.description && (
                <div className="pt-2 border-t mt-2">
                  <span className="text-sm font-medium">Description:</span>
                  <p className="text-sm mt-1 text-muted-foreground">{details.description}</p>
                </div>
              )}
              
              {/*{defDetails && (
                <div className="pt-2 border-t mt-2">
                  <span className="text-sm font-medium">Job Definition</span>
                  <p className="text-sm mt-1 text-muted-foreground">
                    {String(defDetails)
                      .replace(/^"|"$/g, '') // Remove leading and trailing quotes
                      .replace(/\\r\\n/g, '\n') // Replace Windows-style line endings with Unix-style
                      .replace(/\\r/g, '') // Remove any remaining carriage returns
                      .replace(/\\\"/g, '"')
                      .replace(/\\\\/g, '\\')
                      .split('\n') // Split by newline
                      .map((line, index) => (
                        <span key={index}>
                          {line}
                          <br /> 
                        </span>
                      ))}
                  </p>
                </div>
              )} */}
            </MotionDiv>
          </CardContent>
        </Card>
      </MotionDiv>
    </AnimatePresence>
  )
}
