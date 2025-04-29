"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Maximize2 } from "lucide-react"
import { Suspense } from "react"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import type { Job } from "@/types/job"
import { JobDependencyGraphWrapper } from "@/components/job-dependency-graph-wrapper"

interface JobDependencyFullscreenProps {
  selectedJobName: string
  onJobSelect: (job: Job) => void
}

export function JobDependencyFullscreen({ selectedJobName, onJobSelect }: JobDependencyFullscreenProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="absolute top-2 right-2 z-10 bg-background/80 backdrop-blur-sm border rounded-lg p-1 flex items-center gap-2 hover:bg-primary/10"
        onClick={() => setIsOpen(true)}
      >
        <Maximize2 className="h-4 w-4" />
        <span className="text-sm">Fullscreen</span>
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[95vw] w-[95vw] h-[90vh] max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 border-b">
            <DialogTitle>Job Dependency Graph: {selectedJobName}</DialogTitle>
          </DialogHeader>
          <div className="h-[calc(90vh-60px)] w-full">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <LoadingSpinner size="lg" />
                </div>
              }
            >
              <JobDependencyGraphWrapper
                selectedJobName={selectedJobName}
                onJobSelect={onJobSelect}
                isFullscreen={true}
              />
            </Suspense>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
