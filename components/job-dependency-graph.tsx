"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { RefreshCw } from "lucide-react"
import { fetchAllJobs, fetchJobDependencies } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import type { Job } from "@/types/job"
import { JobDependencyFullscreen } from "@/components/job-dependency-fullscreen"
import { JobNodeTooltip } from "@/components/job-node-tooltip"

// Import ReactFlow types directly
import type { Node, Edge, NodeTypes, ReactFlowInstance } from "reactflow"

// Import ReactFlow styles
import "reactflow/dist/style.css"

// Define Position and MarkerType constants since we can't dynamically import them
const Position = {
  Left: "left",
  Right: "right",
  Top: "top",
  Bottom: "bottom",
}

const MarkerType = {
  Arrow: "arrow",
  ArrowClosed: "arrowclosed",
}

// Custom node component with improved visibility
const JobNode = ({ data }: { data: any }) => {
  return (
    <div
      className={`px-4 py-2 rounded-md shadow-md border transition-all duration-300 min-w-[120px] ${
        data.selected
          ? "border-primary bg-primary/10 shadow-lg"
          : data.status === "RUNNING"
            ? "border-status-running bg-status-running/5"
            : data.status === "SUCCESS"
              ? "border-status-success bg-status-success/5"
              : data.status === "FAILURE"
                ? "border-status-failure bg-status-failure/5"
                : data.status === "ON_HOLD"
                  ? "border-status-onhold bg-status-onhold/5"
                  : data.status === "ON_ICE"
                    ? "border-status-onice bg-status-onice/5"
                    : data.status === "ON_NOEXEC"
                      ? "border-status-onnoexec bg-status-onnoexec/5"
                      : data.status === "SUSPENDED"
                        ? "border-status-suspended bg-status-suspended/5"
                        : data.status === "TERMINATED"
                          ? "border-status-terminated bg-status-terminated/5"
                          : "border-muted bg-background"
      }`}
      onMouseEnter={() => data.onNodeHover(data.id, true)}
      onMouseLeave={() => data.onNodeHover(data.id, false)}
    >
      <div className="font-medium text-sm">{data.label}</div>
      <div className="text-xs text-muted-foreground">{data.application || "No Application"}</div>
      <div
        className={`mt-1 text-xs px-1.5 py-0.5 rounded-full inline-block ${
          data.status === "RUNNING"
            ? "bg-status-running/10 text-status-running"
            : data.status === "SUCCESS"
              ? "bg-status-success/10 text-status-success"
              : data.status === "FAILURE"
                ? "bg-status-failure/10 text-status-failure"
                : data.status === "ON_HOLD"
                  ? "bg-status-onhold/10 text-status-onhold"
                  : data.status === "ON_ICE"
                    ? "bg-status-onice/10 text-status-onice"
                    : data.status === "ON_NOEXEC"
                      ? "bg-status-onnoexec/10 text-status-onnoexec"
                      : data.status === "SUSPENDED"
                        ? "bg-status-suspended/10 text-status-suspended"
                        : data.status === "TERMINATED"
                          ? "bg-status-terminated/10 text-status-terminated"
                          : "bg-muted/10 text-muted-foreground"
        }`}
      >
        {data.status}
      </div>
    </div>
  )
}

const nodeTypes: NodeTypes = {
  jobNode: JobNode,
}

interface JobDependencyGraphProps {
  selectedJobName: string
  onJobSelect: (job: Job) => void
  isFullscreen?: boolean
}

export function JobDependencyGraph({ selectedJobName, onJobSelect, isFullscreen = false }: JobDependencyGraphProps) {
  const { selectedServer } = useServer()
  const [nodes, setNodes] = useState<Node[]>([])
  const [edges, setEdges] = useState<Edge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [jobs, setJobs] = useState<Record<string, Job>>({})
  const [graphLayout, setGraphLayout] = useState<"horizontal" | "vertical">("horizontal")
  const [initialized, setInitialized] = useState(false)
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null)
  const [reactFlowLoaded, setReactFlowLoaded] = useState(false)
  const [ReactFlow, setReactFlow] = useState<any>(null)
  const [ReactFlowComponents, setReactFlowComponents] = useState<{
    Background: any
    Controls: any
    MiniMap: any
  } | null>(null)

  // Load ReactFlow dynamically on client side
  useEffect(() => {
    if (typeof window !== "undefined") {
      Promise.all([
        import("reactflow").then((mod) => {
          setReactFlow(() => mod.default)
          return mod
        }),
        import("reactflow").then((mod) => ({
          Background: mod.Background,
          Controls: mod.Controls,
          MiniMap: mod.MiniMap,
        })),
      ])
        .then(([_, components]) => {
          setReactFlowComponents(components)
          setReactFlowLoaded(true)
        })
        .catch((err) => {
          console.error("Failed to load ReactFlow:", err)
          setError("Failed to load dependency graph visualization. Please try again.")
        })
    }
  }, [])

  // Tooltip state
  const [tooltipInfo, setTooltipInfo] = useState<{
    visible: boolean
    jobId: string | null
    x: number
    y: number
  }>({
    visible: false,
    jobId: null,
    x: 0,
    y: 0,
  })

  // Reference to the flow container for tooltip positioning
  const flowContainerRef = useRef<HTMLDivElement>(null)

  // Handle node hover
  const handleNodeHover = useCallback((nodeId: string, isHovering: boolean) => {
    if (isHovering) {
      // Find the DOM element of the node
      const nodeElement = document.querySelector(`[data-id="${nodeId}"]`)
      if (nodeElement && flowContainerRef.current) {
        const rect = nodeElement.getBoundingClientRect()
        const containerRect = flowContainerRef.current.getBoundingClientRect()

        // Calculate position relative to the flow container
        const x = rect.left + rect.width / 2 - containerRect.left
        const y = rect.top - containerRect.top

        setTooltipInfo({
          visible: true,
          jobId: nodeId,
          x,
          y,
        })
      }
    } else {
      setTooltipInfo((prev) => ({
        ...prev,
        visible: false,
      }))
    }
  }, [])

  // Function to create graph data from job dependencies
  const createGraphData = useCallback(
    async (jobName: string) => {
      console.log("Creating graph data for job:", jobName)
      setLoading(true)
      setError(null)

      try {
        // Fetch all jobs to get their status and details
        const allJobs = await fetchAllJobs(selectedServer)
        console.log("Fetched all jobs:", allJobs)

        const jobsMap: Record<string, Job> = {}
        allJobs.forEach((job) => {
          jobsMap[job.name] = job
        })
        setJobs(jobsMap)

        // Fetch dependencies for the selected job
        const dependencies = await fetchJobDependencies(jobName, selectedServer)
        console.log("Fetched dependencies:", dependencies)

        // Create nodes and edges arrays
        const graphNodes: Node[] = []
        const graphEdges: Edge[] = []

        // Calculate spacing based on number of nodes
        const predecessorCount = dependencies.predecessors.length
        const successorCount = dependencies.successors.length
        const maxCount = Math.max(predecessorCount, successorCount, 1)
        const spacing = Math.min(100, 300 / maxCount)

        // Add selected job node at the center
        graphNodes.push({
          id: jobName,
          type: "jobNode",
          position: { x: 0, y: 0 },
          data: {
            label: jobName,
            selected: true,
            status: jobsMap[jobName]?.status || "UNKNOWN",
            application: jobsMap[jobName]?.application,
            id: jobName,
            onNodeHover: handleNodeHover,
          },
          style: { zIndex: 1000 }, // Ensure node is visible
        })

        // Add predecessor nodes and edges
        dependencies.predecessors.forEach((pred, index) => {
          const yPos = (index - (predecessorCount - 1) / 2) * spacing
          const xPos = graphLayout === "horizontal" ? -250 : 0
          const yOffset = graphLayout === "horizontal" ? yPos : -150

          graphNodes.push({
            id: pred,
            type: "jobNode",
            position: { x: xPos, y: yOffset },
            data: {
              label: pred,
              selected: false,
              status: jobsMap[pred]?.status || "UNKNOWN",
              application: jobsMap[pred]?.application,
              id: pred,
              onNodeHover: handleNodeHover,
            },
            style: { zIndex: 1000 }, // Ensure node is visible
          })

          graphEdges.push({
            id: `${pred}-${jobName}`,
            source: pred,
            target: jobName,
            animated: true,
            type: "default", // Use default edge type
            style: {
              stroke: "#94a3b8",
              strokeWidth: 2,
            },
            zIndex: 999, // Ensure edges are visible but below nodes
          })
        })

        // Add successor nodes and edges
        dependencies.successors.forEach((succ, index) => {
          const yPos = (index - (successorCount - 1) / 2) * spacing
          const xPos = graphLayout === "horizontal" ? 250 : 0
          const yOffset = graphLayout === "horizontal" ? yPos : 150

          graphNodes.push({
            id: succ,
            type: "jobNode",
            position: { x: xPos, y: yOffset },
            data: {
              label: succ,
              selected: false,
              status: jobsMap[succ]?.status || "UNKNOWN",
              application: jobsMap[succ]?.application,
              id: succ,
              onNodeHover: handleNodeHover,
            },
            style: { zIndex: 1000 }, // Ensure node is visible
          })

          graphEdges.push({
            id: `${jobName}-${succ}`,
            source: jobName,
            target: succ,
            animated: true,
            type: "default", // Use default edge type
            style: {
              stroke: "#94a3b8",
              strokeWidth: 2,
            },
            zIndex: 999, // Ensure edges are visible but below nodes
          })
        })

        console.log("Created nodes:", graphNodes)
        console.log("Created edges:", graphEdges)

        setNodes(graphNodes)
        setEdges(graphEdges)
        setInitialized(true)
      } catch (err) {
        console.error("Error creating graph data:", err)
        setError("Failed to load dependency graph. Please try again.")
      } finally {
        setLoading(false)
      }
    },
    [graphLayout, handleNodeHover, selectedServer],
  )

  useEffect(() => {
    if (selectedJobName) {
      createGraphData(selectedJobName)
    }
  }, [selectedJobName, createGraphData])

  // Update graph when layout changes
  useEffect(() => {
    if (initialized && selectedJobName) {
      createGraphData(selectedJobName)
    }
  }, [graphLayout, initialized, selectedJobName, createGraphData])

  const handleNodeClick = (_event: React.MouseEvent, node: Node) => {
    const jobName = node.id
    if (jobs[jobName]) {
      onJobSelect(jobs[jobName])
    }
  }

  const toggleLayout = () => {
    setGraphLayout((prev) => (prev === "horizontal" ? "vertical" : "horizontal"))
  }

  // Force fit view when nodes change
  const onInit = useCallback((instance: ReactFlowInstance) => {
    console.log("ReactFlow initialized")
    setReactFlowInstance(instance)
    setTimeout(() => {
      instance.fitView({ padding: 0.2 })
    }, 100)
  }, [])

  // Default props for ReactFlow
  const defaultEdgeOptions = useMemo(
    () => ({
      type: "default",
      style: { stroke: "#94a3b8", strokeWidth: 2 },
    }),
    [],
  )

  const onNodesChange = useCallback((changes: any) => {
    setNodes((nds) => {
      // Apply changes to nodes
      const newNodes = [...nds]
      changes.forEach((change: any) => {
        if (change.type === "position" && change.dragging) {
          const nodeIndex = newNodes.findIndex((n) => n.id === change.id)
          if (nodeIndex !== -1) {
            newNodes[nodeIndex] = {
              ...newNodes[nodeIndex],
              position: {
                x: change.position.x,
                y: change.position.y,
              },
            }
          }
        }
      })
      return newNodes
    })
  }, [])

  const onEdgesChange = useCallback((changes: any) => {
    setEdges((eds) => {
      // Apply changes to edges
      return [...eds]
    })
  }, [])

  if (loading && !initialized) {
    return (
      <Card
        className={`border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}
      >
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex items-center gap-2">
            Dependency Graph
            <LoadingSpinner size="sm" className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent
          className={`flex items-center justify-center ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"}`}
        >
          <div className="text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-muted-foreground">Loading dependency graph...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card
        className={`border border-destructive/20 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}
      >
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-destructive/5">
          <CardTitle>Dependency Graph</CardTitle>
        </CardHeader>
        <CardContent
          className={`p-4 flex flex-col items-center justify-center ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"}`}
        >
          <div className="bg-destructive/10 text-destructive p-3 rounded-md border border-destructive/20 animate-pulse mb-4">
            {error}
          </div>
          <Button
            variant="outline"
            className="transition-all duration-300 hover:bg-primary/10 hover:text-primary hover:border-primary/50"
            onClick={() => createGraphData(selectedJobName)}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  // If no nodes are available, show a message
  if (nodes.length === 0) {
    return (
      <Card
        className={`border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}
      >
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle>Dependency Graph</CardTitle>
        </CardHeader>
        <CardContent
          className={`flex items-center justify-center ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"}`}
        >
          <div className="text-center">
            <p className="text-muted-foreground mb-4">No dependencies found for this job.</p>
            <Button
              variant="outline"
              className="transition-all duration-300 hover:bg-primary/10 hover:text-primary hover:border-primary/50"
              onClick={() => createGraphData(selectedJobName)}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Get the current job for the tooltip
  const tooltipJob = tooltipInfo.jobId ? jobs[tooltipInfo.jobId] : null

  // If ReactFlow hasn't loaded yet, show loading
  if (!reactFlowLoaded || !ReactFlow || !ReactFlowComponents) {
    return (
      <Card
        className={`border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}
      >
        <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex items-center gap-2">
            Dependency Graph
            <LoadingSpinner size="sm" className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent
          className={`flex items-center justify-center ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"}`}
        >
          <div className="text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-muted-foreground">Loading visualization components...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const { Background, Controls, MiniMap } = ReactFlowComponents

  return (
    <Card
      className={`border border-border/50 overflow-hidden transition-all duration-300 hover:shadow-md ${isFullscreen ? "h-full" : "h-[400px]"}`}
    >
      <CardHeader className="pb-2 bg-gradient-subtle from-background to-muted/20">
        <CardTitle className="flex items-center justify-between">
          <span>Dependency Graph</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 transition-all duration-300 hover:bg-primary/10"
              onClick={toggleLayout}
            >
              {graphLayout === "horizontal" ? "Vertical Layout" : "Horizontal Layout"}
            </Button>
            {loading && <LoadingSpinner size="sm" />}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className={`p-0 ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"} relative`}>
        {!isFullscreen && <JobDependencyFullscreen selectedJobName={selectedJobName} onJobSelect={onJobSelect} />}
        <div ref={flowContainerRef} style={{ width: "100%", height: "100%" }} className="bg-white relative">
          {typeof window !== "undefined" && (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={handleNodeClick}
              nodeTypes={nodeTypes}
              fitView
              onInit={onInit}
              defaultEdgeOptions={defaultEdgeOptions}
              minZoom={0.2}
              maxZoom={4}
              nodesDraggable={true}
              elementsSelectable={true}
            >
              <Background color="#94a3b8" gap={16} size={1} />
              <Controls showInteractive={false} />
              <MiniMap
                nodeColor={(node) => {
                  const status = node.data?.status || "UNKNOWN"
                  if (node.data?.selected) return "#3b82f6" // primary color
                  switch (status) {
                    case "RUNNING":
                      return "#3b82f6" // status-running
                    case "SUCCESS":
                      return "#10b981" // status-success
                    case "FAILURE":
                      return "#ef4444" // status-failure
                    case "TERMINATED":
                      return "#f97316" // status-terminated
                    case "ON_HOLD":
                      return "#eab308" // status-onhold
                    case "ON_ICE":
                      return "#06b6d4" // status-onice
                    case "ON_NOEXEC":
                      return "#8b5cf6" // status-onnoexec
                    case "SUSPENDED":
                      return "#ec4899" // status-suspended
                    default:
                      return "#6b7280" // status-inactive
                  }
                }}
                maskColor="rgba(240, 240, 240, 0.6)"
              />
            </ReactFlow>
          )}

          {/* Tooltip */}
          {tooltipJob && (
            <JobNodeTooltip job={tooltipJob} visible={tooltipInfo.visible} x={tooltipInfo.x} y={tooltipInfo.y} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}
