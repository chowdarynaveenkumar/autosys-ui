"use client"

import { Suspense } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import type { Job } from "@/types/job"
import CustomDependencyGraph from "@/components/custom-dependency-graph"

interface JobDependencyGraphWrapperProps {
  selectedJobName: string
  onJobSelect: (job: Job) => void
  isFullscreen?: boolean
}

export function JobDependencyGraphWrapper({
  selectedJobName,
  onJobSelect,
  isFullscreen = false,
}: JobDependencyGraphWrapperProps) {
  return (
    <div className="w-full h-full">
      <Suspense
        fallback={
          <Card className={`border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}>
            <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
              <CardTitle className="flex items-center gap-2">
                Dependency Graph
                <LoadingSpinner size="sm" className="ml-auto" />
              </CardTitle>
            </CardHeader>
            <CardContent className={`flex items-center justify-center ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"}`}>
              <div className="text-center">
                <LoadingSpinner size="lg" className="mx-auto mb-4" />
                <p className="text-muted-foreground">Loading dependency graph...</p>
              </div>
            </CardContent>
          </Card>
        }
      >
        <CustomDependencyGraph
          selectedJobName={selectedJobName}
          onJobSelect={onJobSelect}
          isFullscreen={isFullscreen}
        />
      </Suspense>
    </div>
  )
}
