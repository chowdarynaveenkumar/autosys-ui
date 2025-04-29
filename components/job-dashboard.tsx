"use client"

import { useState } from "react"
import { ServerManagement } from "@/components/server-management"
import { JobListView } from "@/components/job-list-view"
import { JobDetailsPanel } from "@/components/job-details-panel"
import { JobRunHistoryPanel } from "@/components/job-run-history-panel"
import { JobDependenciesPanel } from "@/components/job-dependencies-panel"
import { JobDependencyGraphWrapper } from "@/components/job-dependency-graph-wrapper"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { useServer } from "@/providers/server-context"
import { MotionDiv, fadeIn, slideUp } from "@/lib/motion"
import { AnimatePresence } from "framer-motion"
import type { Job } from "@/types/job"

export function JobDashboard() {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [refreshKey, setRefreshKey] = useState(0) // Add state for forcing refresh
  const { toast } = useToast()
  const { selectedServer, isConfigured } = useServer()

  const handleJobSelect = (job: Job) => {
    setSelectedJob(job)
  }

  const handleActionSuccess = (action: string) => {
    toast({
      title: "Action Successful",
      description: `${action} action completed successfully.`,
      variant: "default",
      className: "bg-status-success text-white border-status-success",
    })
  }

  const handleActionError = (action: string, error: string) => {
    toast({
      title: "Action Failed",
      description: `${action} action failed: ${error}`,
      variant: "destructive",
    })
  }

  // Function to increment the refresh key, triggering panel reloads
  const handleListRefreshTrigger = () => {
    if (selectedJob) {
      setRefreshKey((prev) => prev + 1)
    }
  }

  return (
    <MotionDiv className="container mx-auto p-4 space-y-4" initial="hidden" animate="visible" variants={fadeIn}>
      <MotionDiv className="flex items-center justify-between" variants={slideUp}>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-status-running bg-clip-text text-transparent">
          AutoSys Job Jockey
        </h1>
      </MotionDiv>

      {/* Server Management */}
      <ServerManagement />

      {!isConfigured ? (
        <div className="bg-muted/20 border rounded-md p-8 text-center">
          <h2 className="text-xl font-medium mb-2">Server Configuration Required</h2>
          <p className="text-muted-foreground max-w-lg mx-auto mb-4">
            Please add and select a server configuration to connect to AutoSys Web Services. Click the "Add Server"
            button above to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <MotionDiv className="lg:col-span-2" variants={slideUp}>
            <JobListView onJobSelect={handleJobSelect} onListRefreshed={handleListRefreshTrigger} />
          </MotionDiv>

          <AnimatePresence mode="wait">
            {selectedJob ? (
              <MotionDiv
                key="job-details"
                className="lg:col-span-1"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <Tabs defaultValue="details" className="w-full">
                  <TabsList className="grid w-full grid-cols-4 mb-2">
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="history">History</TabsTrigger>
                    <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
                    <TabsTrigger value="graph">Graph</TabsTrigger>
                  </TabsList>
                  <AnimatePresence mode="wait">
                    <TabsContent value="details">
                      <JobDetailsPanel
                        key={`details-${selectedJob.name}-${refreshKey}`} // Add refreshKey to key
                        job={selectedJob}
                        onActionSuccess={handleActionSuccess}
                        onActionError={handleActionError}
                      />
                    </TabsContent>
                    <TabsContent value="history">
                      <JobRunHistoryPanel
                        key={`history-${selectedJob.name}-${refreshKey}`} // Add refreshKey to key
                        jobName={selectedJob.name}
                      />
                    </TabsContent>
                    <TabsContent value="dependencies">
                      <JobDependenciesPanel
                        key={`dependencies-${selectedJob.name}-${refreshKey}`} // Add refreshKey to key
                        jobName={selectedJob.name}
                      />
                    </TabsContent>
                    <TabsContent value="graph">
                      <JobDependencyGraphWrapper
                        key={`graph-${selectedJob.name}-${refreshKey}`} // Add refreshKey to key
                        selectedJobName={selectedJob.name} onJobSelect={handleJobSelect} />
                    </TabsContent>
                  </AnimatePresence>
                </Tabs>
              </MotionDiv>
            ) : (
              <MotionDiv
                key="no-selection"
                className="lg:col-span-1 border rounded-lg p-8 flex items-center justify-center bg-gradient-subtle from-background via-muted/20 to-background"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={fadeIn}
              >
                <p className="text-muted-foreground text-center">
                  Select a job to view details, history, and dependencies
                </p>
              </MotionDiv>
            )}
          </AnimatePresence>
        </div>
      )}
    </MotionDiv>
  )
}
