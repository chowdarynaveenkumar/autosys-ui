"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { MotionDiv, fadeIn, slideUp } from "@/lib/motion"
import { AnimatePresence } from "framer-motion"
import { fetchJobDependencies } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import type { JobDependencies } from "@/types/job"

interface JobDependenciesPanelProps {
  jobName: string
}

export function JobDependenciesPanel({ jobName }: JobDependenciesPanelProps) {
  const { selectedServer } = useServer()
  const [dependencies, setDependencies] = useState<JobDependencies | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadDependencies = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await fetchJobDependencies(jobName, selectedServer)
        setDependencies(data)
      } catch (err) {
        setError("Failed to load job dependencies. Please try again.")
        console.error("Error loading job dependencies:", err)
      } finally {
        setLoading(false)
      }
    }

    loadDependencies()
  }, [jobName, selectedServer])

  if (loading) {
    return (
      <Card className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex items-center gap-2">
            Dependencies
            <LoadingSpinner size="sm" className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-4">
            <Skeleton className="h-6 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
            <Skeleton className="h-24 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
            <Skeleton className="h-6 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
            <Skeleton className="h-24 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border border-destructive/20 overflow-hidden transition-all duration-300 hover:shadow-md">
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-destructive/5">
          <CardTitle>Dependencies</CardTitle>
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

  const hasPredecessors = dependencies?.predecessors && dependencies.predecessors.length > 0
  const hasSuccessors = dependencies?.successors && dependencies.successors.length > 0

  return (
    <Card className="border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md">
      <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
        <CardTitle>Dependencies</CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-6">
        <AnimatePresence mode="wait">
          <MotionDiv initial="hidden" animate="visible" exit="exit" variants={fadeIn}>
            <MotionDiv variants={slideUp} className="space-y-2">
              <h3 className="text-sm font-medium mb-2 flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-primary mr-2 animate-bounce-subtle"></span>
                Predecessors
              </h3>
              {!hasPredecessors ? (
                <p className="text-sm text-muted-foreground italic">No predecessor jobs.</p>
              ) : (
                <ul className="space-y-1 border rounded-md p-2 bg-gradient-subtle from-background to-muted/10">
                  {dependencies?.predecessors.map((pred, index) => (
                    <MotionDiv
                      key={pred}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <li className="text-sm p-2 hover:bg-primary/5 rounded transition-colors duration-300 border-b last:border-0 border-border/30 flex items-center">
                        <span className="inline-block w-1 h-1 rounded-full bg-primary mr-2"></span>
                        {pred}
                      </li>
                    </MotionDiv>
                  ))}
                </ul>
              )}
            </MotionDiv>

            <MotionDiv variants={slideUp} className="space-y-2 mt-6">
              <h3 className="text-sm font-medium mb-2 flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-status-success mr-2 animate-bounce-subtle"></span>
                Successors
              </h3>
              {!hasSuccessors ? (
                <p className="text-sm text-muted-foreground italic">No successor jobs.</p>
              ) : (
                <ul className="space-y-1 border rounded-md p-2 bg-gradient-subtle from-background to-muted/10">
                  {dependencies?.successors.map((succ, index) => (
                    <MotionDiv
                      key={succ}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <li className="text-sm p-2 hover:bg-status-success/5 rounded transition-colors duration-300 border-b last:border-0 border-border/30 flex items-center">
                        <span className="inline-block w-1 h-1 rounded-full bg-status-success mr-2"></span>
                        {succ}
                      </li>
                    </MotionDiv>
                  ))}
                </ul>
              )}
            </MotionDiv>
          </MotionDiv>
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}
