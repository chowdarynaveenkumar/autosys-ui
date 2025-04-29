"use client"

import type React from "react"
import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { RefreshCw, ZoomIn, ZoomOut, Maximize, Search, Filter } from "lucide-react"
import { fetchAllJobs, fetchJobDependencies } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import type { Job } from "@/types/job"
import { JobNodeTooltip } from "@/components/job-node-tooltip"
import { JobDependencyFullscreen } from "@/components/job-dependency-fullscreen"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { motion, AnimatePresence } from "framer-motion"

interface GraphNode {
  id: string
  label: string
  status: string
  application?: string
  x: number
  y: number
  selected: boolean
  highlighted: boolean
  inPath: boolean
}

interface GraphEdge {
  id: string
  source: string
  target: string
  highlighted: boolean
  animated: boolean
}

interface CustomDependencyGraphProps {
  selectedJobName: string
  onJobSelect: (job: Job) => void
  isFullscreen?: boolean
}

// Main component export
export function CustomDependencyGraph({
  selectedJobName,
  onJobSelect,
  isFullscreen = false,
}: CustomDependencyGraphProps) {
  const { selectedServer } = useServer()
  const [nodes, setNodes] = useState<GraphNode[]>([])
  const [edges, setEdges] = useState<GraphEdge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [jobs, setJobs] = useState<Record<string, Job>>({})
  const [graphLayout, setGraphLayout] = useState<"horizontal" | "vertical">("horizontal")
  const [initialized, setInitialized] = useState(false)
  const [viewBox, setViewBox] = useState("-500 -300 1000 600")
  const [scale, setScale] = useState(1)
  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const svgRef = useRef<SVGSVGElement>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [showSearch, setShowSearch] = useState(false)
  const [showMiniMap, setShowMiniMap] = useState(true)
  const [highlightedPath, setHighlightedPath] = useState<string | null>(null)
  const [layoutTransitioning, setLayoutTransitioning] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)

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

  // Reference to the container for tooltip positioning
  const containerRef = useRef<HTMLDivElement>(null)

  // Handle node hover
  const handleNodeHover = useCallback(
    (nodeId: string, isHovering: boolean) => {
      if (isHovering) {
        const node = nodes.find((n) => n.id === nodeId)
        if (node && containerRef.current) {
          const containerRect = containerRef.current.getBoundingClientRect()
          const svgRect = svgRef.current?.getBoundingClientRect() || containerRect

          // Calculate position in viewport coordinates
          const svgPoint = svgRef.current?.createSVGPoint()
          if (svgPoint && svgRef.current) {
            svgPoint.x = node.x
            svgPoint.y = node.y
            const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM() || new DOMMatrix())

            setTooltipInfo({
              visible: true,
              jobId: nodeId,
              x: transformedPoint.x - svgRect.left,
              y: transformedPoint.y - svgRect.top - 20,
            })
          }
        }

        // Highlight the dependency path
        highlightDependencyPath(nodeId)
      } else {
        setTooltipInfo((prev) => ({
          ...prev,
          visible: false,
        }))

        // Remove path highlighting if not the selected node
        if (nodeId !== selectedJobName) {
          setHighlightedPath(null)
          resetPathHighlighting()
        }
      }
    },
    [nodes, selectedJobName],
  )

  // Function to highlight the complete dependency path for a node
  const highlightDependencyPath = useCallback(
    (nodeId: string) => {
      setHighlightedPath(nodeId)

      // Create a set of all nodes in the path
      const nodesInPath = new Set<string>()
      const edgesInPath = new Set<string>()

      // Add the starting node
      nodesInPath.add(nodeId)

      // Find all predecessor paths
      const findPredecessors = (id: string) => {
        const incomingEdges = edges.filter((e) => e.target === id)
        incomingEdges.forEach((edge) => {
          edgesInPath.add(edge.id)
          if (!nodesInPath.has(edge.source)) {
            nodesInPath.add(edge.source)
            findPredecessors(edge.source)
          }
        })
      }

      // Find all successor paths
      const findSuccessors = (id: string) => {
        const outgoingEdges = edges.filter((e) => e.source === id)
        outgoingEdges.forEach((edge) => {
          edgesInPath.add(edge.id)
          if (!nodesInPath.has(edge.target)) {
            nodesInPath.add(edge.target)
            findSuccessors(edge.target)
          }
        })
      }

      // Find all paths
      findPredecessors(nodeId)
      findSuccessors(nodeId)

      // Update nodes
      setNodes((currentNodes) =>
        currentNodes.map((node) => ({
          ...node,
          inPath: nodesInPath.has(node.id),
          highlighted: node.id === nodeId,
        })),
      )

      // Update edges
      setEdges((currentEdges) =>
        currentEdges.map((edge) => ({
          ...edge,
          highlighted: edgesInPath.has(edge.id),
          animated: edgesInPath.has(edge.id),
        })),
      )
    },
    [edges],
  )

  // Reset path highlighting
  const resetPathHighlighting = useCallback(() => {
    setNodes((currentNodes) =>
      currentNodes.map((node) => ({
        ...node,
        inPath: false,
        highlighted: node.id === selectedJobName,
      })),
    )

    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        highlighted: false,
        animated: true,
      })),
    )
  }, [selectedJobName])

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
        const graphNodes: GraphNode[] = []
        const graphEdges: GraphEdge[] = []

        // Calculate spacing based on number of nodes
        const predecessorCount = dependencies.predecessors.length
        const successorCount = dependencies.successors.length
        const maxCount = Math.max(predecessorCount, successorCount, 1)
        const spacing = Math.min(100, 300 / maxCount)

        // Add selected job node at the center
        graphNodes.push({
          id: jobName,
          label: jobName,
          status: jobsMap[jobName]?.strStatus || "UNKNOWN",
          application: jobsMap[jobName]?.application,
          x: 0,
          y: 0,
          selected: true,
          highlighted: false,
          inPath: false,
        })

        // Add predecessor nodes and edges
        dependencies.predecessors.forEach((pred, index) => {
          const yPos = (index - (predecessorCount - 1) / 2) * spacing
          const xPos = graphLayout === "horizontal" ? -250 : 0
          const yOffset = graphLayout === "horizontal" ? yPos : -150

          graphNodes.push({
            id: pred,
            label: pred,
            status: jobsMap[pred]?.strStatus || "UNKNOWN",
            application: jobsMap[pred]?.application,
            x: xPos,
            y: yOffset,
            selected: false,
            highlighted: false,
            inPath: false,
          })

          graphEdges.push({
            id: `${pred}-${jobName}`,
            source: pred,
            target: jobName,
            highlighted: false,
            animated: true,
          })
        })

        // Add successor nodes and edges
        dependencies.successors.forEach((succ, index) => {
          const yPos = (index - (successorCount - 1) / 2) * spacing
          const xPos = graphLayout === "horizontal" ? 250 : 0
          const yOffset = graphLayout === "horizontal" ? yPos : 150

          graphNodes.push({
            id: succ,
            label: succ,
            status: jobsMap[succ]?.strStatus || "UNKNOWN",
            application: jobsMap[succ]?.application,
            x: xPos,
            y: yOffset,
            selected: false,
            highlighted: false,
            inPath: false,
          })

          graphEdges.push({
            id: `${jobName}-${succ}`,
            source: jobName,
            target: succ,
            highlighted: false,
            animated: true,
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
    [graphLayout, selectedServer],
  )

  useEffect(() => {
    if (selectedJobName) {
      createGraphData(selectedJobName)
    }
  }, [selectedJobName, createGraphData])

  // Update graph when layout changes
  useEffect(() => {
    if (initialized && selectedJobName) {
      setLayoutTransitioning(true)
      createGraphData(selectedJobName).then(() => {
        setTimeout(() => {
          setLayoutTransitioning(false)
        }, 500)
      })
    }
  }, [graphLayout, initialized, selectedJobName, createGraphData])

  const handleNodeClick = (nodeId: string) => {
    const job = jobs[nodeId]
    if (job) {
      onJobSelect(job)
    }
  }

  const toggleLayout = () => {
    setGraphLayout((prev) => (prev === "horizontal" ? "vertical" : "horizontal"))
  }

  // Zoom controls
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev * 1.2, 4))
  }

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev / 1.2, 0.2))
  }

  const handleReset = () => {
    setScale(1)
    setTranslate({ x: 0, y: 0 })
  }

  // Pan controls
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button === 0) {
      // Left mouse button
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDragging) {
      const dx = e.clientX - dragStart.x
      const dy = e.clientY - dragStart.y
      setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }))
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "RUNNING":
        return "#3b82f6"
      case "SUCCESS":
        return "#10b981"
      case "FAILURE":
        return "#ef4444"
      case "TERMINATED":
        return "#f97316"
      case "ON_HOLD":
        return "#eab308"
      case "ON_ICE":
        return "#06b6d4"
      case "ON_NOEXEC":
        return "#8b5cf6"
      case "SUSPENDED":
        return "#ec4899"
      default:
        return "#6b7280"
    }
  }

  // Handle search
  const handleSearch = () => {
    if (!searchTerm) {
      resetPathHighlighting()
      return
    }

    const matchingNodes = nodes.filter((node) => node.label.toLowerCase().includes(searchTerm.toLowerCase()))

    if (matchingNodes.length > 0) {
      // Highlight the first matching node
      highlightDependencyPath(matchingNodes[0].id)

      // If it's not the selected node, we'll just highlight it
      setNodes((currentNodes) =>
        currentNodes.map((node) => ({
          ...node,
          highlighted: matchingNodes.some((match) => match.id === node.id),
        })),
      )
    }
  }

  // Filter nodes by status
  const filteredNodes = useMemo(() => {
    if (!statusFilter) return nodes
    return nodes.filter((node) => node.status === statusFilter)
  }, [nodes, statusFilter])

  // Status options for filtering
  const statusOptions = [
    { value: "RUNNING", label: "Running", color: "#3b82f6" },
    { value: "SUCCESS", label: "Success", color: "#10b981" },
    { value: "FAILURE", label: "Failure", color: "#ef4444" },
    { value: "TERMINATED", label: "Terminated", color: "#f97316" },
    { value: "ON_HOLD", label: "On Hold", color: "#eab308" },
    { value: "ON_ICE", label: "On Ice", color: "#06b6d4" },
    { value: "ON_NOEXEC", label: "On Noexec", color: "#8b5cf6" },
    { value: "SUSPENDED", label: "Suspended", color: "#ec4899" },
  ]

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
              disabled={layoutTransitioning}
            >
              {graphLayout === "horizontal" ? "Vertical Layout" : "Horizontal Layout"}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 transition-all duration-300 hover:bg-primary/10"
              onClick={() => setShowSearch(!showSearch)}
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 transition-all duration-300 hover:bg-primary/10 ${showFilters ? "bg-primary/10" : ""}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
            </Button>
            {loading && <LoadingSpinner size="sm" />}
          </div>
        </CardTitle>
      </CardHeader>

      {/* Search bar */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-2 border-b flex gap-2">
              <Input
                placeholder="Search jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="flex-1"
              />
              <Button variant="secondary" size="sm" onClick={handleSearch}>
                Search
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-2 border-b">
              <div className="text-sm font-medium mb-2">Filter by status:</div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="outline"
                  className={`cursor-pointer ${!statusFilter ? "bg-primary/10 border-primary" : ""}`}
                  onClick={() => setStatusFilter(null)}
                >
                  All
                </Badge>
                {statusOptions.map((option) => (
                  <Badge
                    key={option.value}
                    variant="outline"
                    className={`cursor-pointer ${statusFilter === option.value ? "bg-opacity-20 border-2" : ""}`}
                    style={{
                      backgroundColor: statusFilter === option.value ? `${option.color}20` : undefined,
                      borderColor: statusFilter === option.value ? option.color : undefined,
                      color: statusFilter === option.value ? option.color : undefined,
                    }}
                    onClick={() => setStatusFilter(option.value)}
                  >
                    {option.label}
                  </Badge>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CardContent className={`p-0 ${isFullscreen ? "h-[calc(100%-56px)]" : "h-[calc(400px-56px)]"} relative`}>
        {!isFullscreen && <JobDependencyFullscreen selectedJobName={selectedJobName} onJobSelect={onJobSelect} />}

        <div
          ref={containerRef}
          className="w-full h-full bg-white relative overflow-hidden"
          style={{ cursor: isDragging ? "grabbing" : "grab" }}
        >
          {/* Control Groups */}
          <div className="absolute top-2 left-2 z-10 flex gap-4">
            {/* Zoom Controls */}
            <div className="bg-background/80 backdrop-blur-sm border rounded-lg p-1 flex gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
            </div>

            {/* Reset Control */}
            <div className="bg-background/80 backdrop-blur-sm border rounded-lg p-1">
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={handleReset}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>

            {/* Mini-map toggle */}
            <div className="bg-background/80 backdrop-blur-sm border rounded-lg p-1">
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 hover:bg-primary/10 ${showMiniMap ? "bg-primary/10" : ""}`}
                onClick={() => setShowMiniMap(!showMiniMap)}
              >
                <Maximize className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Mini-map */}
          {showMiniMap && (
            <div className="absolute bottom-2 right-2 z-10 border rounded-lg overflow-hidden bg-background/80 backdrop-blur-sm shadow-md">
              <svg width="150" height="100" viewBox="-500 -300 1000 600" className="bg-white">
                {/* Background */}
                <rect x="-500" y="-300" width="1000" height="600" fill="#f8fafc" />

                {/* Edges */}
                {edges.map((edge) => {
                  const sourceNode = nodes.find((n) => n.id === edge.source)
                  const targetNode = nodes.find((n) => n.id === edge.target)

                  if (!sourceNode || !targetNode) return null

                  return (
                    <line
                      key={edge.id}
                      x1={sourceNode.x}
                      y1={sourceNode.y}
                      x2={targetNode.x}
                      y2={targetNode.y}
                      stroke={edge.highlighted ? "#3b82f6" : "#cbd5e1"}
                      strokeWidth="2"
                    />
                  )
                })}

                {/* Nodes */}
                {nodes.map((node) => (
                  <rect
                    key={node.id}
                    x={node.x - 10}
                    y={node.y - 5}
                    width="20"
                    height="10"
                    fill={
                      node.highlighted
                        ? "#3b82f6"
                        : node.selected
                          ? "#93c5fd"
                          : node.inPath
                            ? "#bfdbfe"
                            : getStatusColor(node.status) + "40"
                    }
                    stroke={node.selected ? "#3b82f6" : getStatusColor(node.status)}
                    strokeWidth={node.selected ? "2" : "1"}
                  />
                ))}

                {/* Viewport indicator */}
                <rect
                  x={-500 / scale - translate.x / scale}
                  y={-300 / scale - translate.y / scale}
                  width={1000 / scale}
                  height={600 / scale}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                />
              </svg>
            </div>
          )}

          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            viewBox={viewBox}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{
              transform: `scale(${scale}) translate(${translate.x}px, ${translate.y}px)`,
              transformOrigin: "center",
              transition: isDragging ? "none" : "transform 0.3s ease-out",
            }}
          >
            {/* Background grid */}
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#f0f0f0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="2000" height="2000" fill="url(#grid)" x="-1000" y="-1000" />

            {/* Arrow marker definition */}
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
              </marker>
              <marker id="arrowhead-highlighted" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
              </marker>
            </defs>

            {/* Edges */}
            {edges.map((edge) => {
              const sourceNode = nodes.find((n) => n.id === edge.source)
              const targetNode = nodes.find((n) => n.id === edge.target)

              if (!sourceNode || !targetNode) return null

              // Create a path for the edge
              const path = `M${sourceNode.x},${sourceNode.y} L${targetNode.x},${targetNode.y}`

              return (
                <g key={edge.id}>
                  <line
                    x1={sourceNode.x}
                    y1={sourceNode.y}
                    x2={targetNode.x}
                    y2={targetNode.y}
                    stroke={edge.highlighted ? "#3b82f6" : "#94a3b8"}
                    strokeWidth={edge.highlighted ? "3" : "2"}
                    strokeOpacity={edge.highlighted ? "1" : "0.7"}
                    markerEnd={edge.highlighted ? "url(#arrowhead-highlighted)" : "url(#arrowhead)"}
                    className={edge.highlighted ? "filter drop-shadow-sm" : ""}
                  />
                  {/* Animated dot for edge */}
                  {edge.animated && (
                    <circle r="3" fill={edge.highlighted ? "#3b82f6" : "#94a3b8"}>
                      <animateMotion dur={edge.highlighted ? "2s" : "3s"} repeatCount="indefinite" path={path} />
                    </circle>
                  )}
                </g>
              )
            })}

            {/* Nodes */}
            {filteredNodes.map((node) => (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => handleNodeClick(node.id)}
                onMouseEnter={() => handleNodeHover(node.id, true)}
                onMouseLeave={() => handleNodeHover(node.id, false)}
                style={{ cursor: "pointer" }}
                className={`transition-transform duration-500 ${layoutTransitioning ? "ease-in-out" : ""}`}
              >
                {/* Node highlight effect */}
                {(node.highlighted || node.inPath) && (
                  <circle
                    r="65"
                    fill={node.highlighted ? "rgba(59, 130, 246, 0.1)" : "rgba(59, 130, 246, 0.05)"}
                    className={node.highlighted ? "animate-pulse" : ""}
                  />
                )}

                {/* Node background with shadow */}
                <rect
                  x="-60"
                  y="-30"
                  width="120"
                  height="60"
                  rx="5"
                  ry="5"
                  fill="white"
                  stroke={
                    node.highlighted
                      ? "#3b82f6"
                      : node.selected
                        ? "#3b82f6"
                        : node.inPath
                          ? "#93c5fd"
                          : getStatusColor(node.status)
                  }
                  strokeWidth={node.highlighted || node.selected ? "3" : node.inPath ? "2" : "2"}
                  className={
                    node.highlighted || node.selected
                      ? "filter drop-shadow-md"
                      : node.inPath
                        ? "filter drop-shadow-sm"
                        : ""
                  }
                />

                {/* Node label */}
                <text
                  textAnchor="middle"
                  y="-10"
                  fontSize="12"
                  fontWeight={node.highlighted || node.selected ? "600" : "500"}
                  fill={node.highlighted || node.selected ? "#3b82f6" : "#000"}
                >
                  {node.label}
                </text>

                {/* Application */}
                <text textAnchor="middle" y="10" fontSize="10" fill="#6b7280">
                  {node.application || "No Application"}
                </text>

                {/* Status badge */}
                <rect
                  x="-40"
                  y="15"
                  width="80"
                  height="16"
                  rx="8"
                  ry="8"
                  fill={`${getStatusColor(node.status)}20`}
                  className={node.status === "RUNNING" ? "animate-pulse" : ""}
                />
                <text textAnchor="middle" y="27" fontSize="10" fill={getStatusColor(node.status)}>
                  {node.status}
                </text>
              </g>
            ))}
          </svg>

          {/* Tooltip */}
          {tooltipJob && (
            <JobNodeTooltip job={tooltipJob} visible={tooltipInfo.visible} x={tooltipInfo.x} y={tooltipInfo.y} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Add a default export as well for better compatibility
export default CustomDependencyGraph
