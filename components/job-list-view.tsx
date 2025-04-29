"use client"

import { useState, useEffect, useMemo } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, RefreshCw, Search, SlidersHorizontal } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { JobStatusBadge } from "@/components/job-status-badge"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { MotionTr, pulseAnimation } from "@/lib/motion"
import { AnimatePresence } from "framer-motion"
import { fetchJobs } from "@/lib/api"
import { useServer } from "@/providers/server-context"
import type { Job } from "@/types/job"
import {
  Play,
  PlayCircle,
  XCircle,
  PauseCircle,
  SkipForward,
  PauseIcon as HandPause,
  HandIcon as HandStop,
  Snowflake,
  Ban,
  Clock,
  HardDrive,
  CheckCircle, // Tick mark for success
  AlertTriangle,
} from "lucide-react"

interface JobListViewProps {
  onJobSelect: (job: Job) => void
  onListRefreshed: () => void // Callback for when refresh is triggered
}

export function JobListView({ onJobSelect }: JobListViewProps) {
  const { selectedServer } = useServer()
  const [jobs, setJobs] = useState<Job[]>([])
  const [allJobs, setAllJobs] = useState<Job[]>([]) // Store all jobs for filtering
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [applicationFilter, setApplicationFilter] = useState<string>("")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [sortField, setSortField] = useState<string>("name")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [totalJobs, setTotalJobs] = useState(0)

  // Dynamically generate application options from the jobs data
  const applicationOptions = useMemo(() => {
    if (!allJobs.length) return [{ value: "all", label: "All Applications" }]

    // Extract unique application values
    const uniqueApplications = new Set<string>()
    allJobs.forEach((job) => {
      if (job.application) {
        uniqueApplications.add(job.application)
      }
    })

    // Sort applications alphabetically
    const sortedApplications = Array.from(uniqueApplications).sort()

    // Create options array with "All Applications" as the first option
    return [
      { value: "all", label: "All Applications" },
      ...sortedApplications.map((app) => ({ value: app, label: app })),
    ]
  }, [allJobs])

  const loadJobs = async () => {
    setLoading(true)
    setError(null)

    try {
      console.log("Loading jobs with params:", {
        selectedServer,
        searchTerm,
        statusFilter,
        applicationFilter,
        currentPage,
        itemsPerPage,
        sortField,
        sortDirection,
      })

      // Build filter string based on UI filters
      let filter = ""

      if (searchTerm) {
        filter += `name=@*${searchTerm}*`
      }

      if (statusFilter && statusFilter !== "all") {
        filter += filter ? ";" : ""
        filter += `strStatus==${statusFilter}`
      }

      if (applicationFilter && applicationFilter !== "all") {
        filter += filter ? ";" : ""
        filter += `application==${applicationFilter}`
      }

      // Calculate pagination parameters
      const startIndex = currentPage

      // Build sort parameter
      const sortBy = sortDirection === "desc" ? `-${sortField}` : sortField

      console.log("Making API call with:", {
        count: itemsPerPage,
        filter,
        sortBy,
        startIndex,
      })

      // First, fetch all jobs to get the total count and populate application filter
      if (!allJobs.length || searchTerm || statusFilter !== "" || applicationFilter !== "") {
        const allJobsResponse = await fetchJobs(
          {
            filter,
          },
          selectedServer,
        )
        setAllJobs(allJobsResponse)
        setTotalJobs(allJobsResponse.length)
      }

      // Then fetch the paginated jobs
      const response = await fetchJobs(
        {
          count: itemsPerPage,
          filter,
          sortBy,
          startIndex,
        },
        selectedServer,
      )

      console.log("API response:", response)

      setJobs(response)
    } catch (err) {
      console.error("Error loading jobs:", err)
      setError("Failed to load jobs. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  // Initialize filters after component mount to avoid hydration mismatch
  useEffect(() => {
    setStatusFilter("all")
    setApplicationFilter("all")
  }, [])

  useEffect(() => {
    if (selectedServer) {
      loadJobs()
    }
  }, [currentPage, itemsPerPage, sortField, sortDirection, selectedServer])

  // Separate effect for filters to avoid unnecessary API calls
  useEffect(() => {
    if (selectedServer && (statusFilter || applicationFilter !== "")) {
      setCurrentPage(1) // Reset to first page when filters change
      loadJobs()
    }
  }, [statusFilter, applicationFilter, selectedServer])

  const handleSearch = () => {
    setCurrentPage(1) // Reset to first page when searching
    loadJobs()
  }

  const handleSort = (field: string) => {
    if (sortField === field) {
      // Toggle direction if clicking the same field
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      // Default to ascending for a new field
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const handleRefresh = () => {
    setAllJobs([]) // Clear all jobs to force a fresh fetch
    loadJobs()
    onListRefreshed() // Notify parent that refresh was triggered
  }

  const handleRowClick = (job: Job) => {
    setSelectedJobId(job.name)
    onJobSelect(job)
  }

    // Status options
  const statusOptions = [
    { value: "all", label: "All Statuses", icon: null },
    { value: "RUNNING", label: "Running", icon: <Play className="h-4 w-4 mr-2" /> },
    { value: "STARTING", label: "Starting", icon: <PlayCircle className="h-4 w-4 mr-2" /> },
    { value: "SUCCESS", label: "Success", icon: <CheckCircle className="h-4 w-4 mr-2" /> },
    { value: "FAILURE", label: "Failure", icon: <Ban className="h-4 w-4 mr-2" /> },
    { value: "TERMINATED", label: "Terminated", icon: <XCircle className="h-4 w-4 mr-2" /> },
    { value: "ON_ICE", label: "On Ice", icon: <Snowflake className="h-4 w-4 mr-2" /> },
    { value: "INACTIVE", label: "Inactive", icon: <PauseCircle className="h-4 w-4 mr-2" /> },
    { value: "ACTIVATED", label: "Activated", icon: <SkipForward className="h-4 w-4 mr-2" /> },
    { value: "RESTART", label: "Restart", icon: <RefreshCw className="h-4 w-4 mr-2" /> },
    { value: "ON_HOLD", label: "On Hold", icon: <HandPause className="h-4 w-4 mr-2" /> },
    { value: "QUE_WAIT", label: "Queue Wait", icon: <Clock className="h-4 w-4 mr-2" /> },
    { value: "WAIT_REPLY", label: "Wait Reply", icon: <HandStop className="h-4 w-4 mr-2" /> },
    { value: "PEND_MACH", label: "Pending Machine", icon: <HardDrive className="h-4 w-4 mr-2" /> },
    { value: "RESWAIT", label: "Resource Wait", icon: <Clock className="h-4 w-4 mr-2" /> },
    { value: "ON_NOEXEC", label: "On Noexec", icon: <Ban className="h-4 w-4 mr-2" /> },
    { value: "SUSPENDED", label: "Suspended", icon: <AlertTriangle className="h-4 w-4 mr-2" /> },
  ]

  // Render loading skeleton
  if (loading && jobs.length === 0) {
    return (
      <Card className="overflow-hidden border border-border/50">
        <CardHeader className="pb-3 bg-gradient-subtle from-background to-muted/20">
          <CardTitle className="flex justify-between items-center">
            <span>Jobs</span>
            <LoadingSpinner />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4 space-y-2">
            <Skeleton className="h-10 w-full bg-gradient-subtle from-muted/40 via-muted/20 to-muted/40 animate-shimmer bg-[length:200%_100%]" />
          </div>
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

  return (
    <Card className="overflow-hidden border border-border/50 transition-all duration-300 hover:shadow-md">
      <CardHeader className="pb-3 bg-gradient-subtle from-background to-muted/20">
        <CardTitle className="flex justify-between items-center">
          <span className="text-xl">Jobs</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={loading}
            className="transition-all duration-300 hover:bg-primary/10 hover:text-primary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="sr-only">Refresh</span>
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="p-4 flex flex-col md:flex-row gap-4">
          <div className="flex-1 flex gap-2">
            <Input
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1 transition-all duration-300 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50"
            />
            <Button
              variant="secondary"
              size="icon"
              onClick={handleSearch}
              className="transition-all duration-300 hover:bg-primary/20 hover:text-primary"
            >
              <Search className="h-4 w-4" />
              <span className="sr-only">Search</span>
            </Button>
          </div>

          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] transition-all duration-300 hover:border-primary/50">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center">
                      {option.icon}
                      {option.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={applicationFilter} onValueChange={setApplicationFilter}>
              <SelectTrigger className="w-[150px] transition-all duration-300 hover:border-primary/50">
                <SelectValue placeholder="Application" />
              </SelectTrigger>
              <SelectContent>
                {applicationOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="transition-all duration-300 hover:border-primary/50 hover:bg-primary/10"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span className="sr-only">More filters</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setItemsPerPage(10)}>Show 10 per page</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setItemsPerPage(25)}>Show 25 per page</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setItemsPerPage(50)}>Show 50 per page</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {error && (
          <div className="mx-4 mb-4 bg-destructive/10 text-destructive p-3 rounded-md border border-destructive/20 animate-pulse">
            {error}
          </div>
        )}

        <div className="border-t">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead
                  className="cursor-pointer transition-colors hover:text-primary"
                  onClick={() => handleSort("name")}
                >
                  Job Name
                  {sortField === "name" && (
                    <span className="ml-1 inline-block transition-transform duration-200">
                      {sortDirection === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </TableHead>
                <TableHead
                  className="cursor-pointer transition-colors hover:text-primary"
                  onClick={() => handleSort("status")}
                >
                  Status
                  {sortField === "status" && (
                    <span className="ml-1 inline-block transition-transform duration-200">
                      {sortDirection === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </TableHead>
                <TableHead
                  className="cursor-pointer hidden md:table-cell transition-colors hover:text-primary"
                  onClick={() => handleSort("machine")}
                >
                  Machine
                  {sortField === "machine" && (
                    <span className="ml-1 inline-block transition-transform duration-200">
                      {sortDirection === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </TableHead>
                <TableHead
                  className="cursor-pointer hidden md:table-cell transition-colors hover:text-primary"
                  onClick={() => handleSort("application")}
                >
                  Application
                  {sortField === "application" && (
                    <span className="ml-1 inline-block transition-transform duration-200">
                      {sortDirection === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {loading && jobs.length === 0 ? (
                  Array(5)
                    .fill(0)
                    .map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                ) : jobs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No jobs found. Try adjusting your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  jobs.map((job) => (
                    <MotionTr
                      key={job.name}
                      className={`cursor-pointer transition-all duration-300 ${
                        selectedJobId === job.name ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"
                      }`}
                      onClick={() => handleRowClick(job)}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      whileHover={pulseAnimation}
                    >
                      <TableCell className="font-medium">{job.name}</TableCell>
                      <TableCell>
                        <JobStatusBadge status={job.strStatus} pulse={job.strStatus === "RUNNING"} />
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{job.machine}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {job.application && (
                          <Badge
                            variant="outline"
                            className="bg-primary/5 hover:bg-primary/10 transition-colors duration-300"
                          >
                            {job.application}
                          </Badge>
                        )}
                      </TableCell>
                    </MotionTr>
                  ))
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between p-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing {jobs.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
            {Math.min(currentPage * itemsPerPage, (currentPage - 1) * itemsPerPage + jobs.length)} of {totalJobs} jobs
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1 || loading}
              className="transition-all duration-300 hover:border-primary/50 hover:bg-primary/10"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous page</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={jobs.length < itemsPerPage || loading}
              className="transition-all duration-300 hover:border-primary/50 hover:bg-primary/10"
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next page</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
