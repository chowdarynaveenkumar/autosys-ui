// Import the API service functions
import {
  fetchJobs as apiFetchJobs,
  fetchJobDetails as apiFetchJobDetails,
  fetchJobDef as apiFetchJobDef,
  fetchJobRunHistory as apiFetchJobRunHistory,
  fetchJobDependencies as apiFetchJobDependencies,
  startJob as apiStartJob,
  forceStartJob as apiForceStartJob,
  cancelJob as apiCancelJob,
  holdJob as apiHoldJob,
  offHoldJob as apiOffHoldJob,
  iceJob as apiIceJob,
  offIceJob as apiOffIceJob,
  noexecJob as apiNoexecJob,
  offNoexecJob as apiOffNoexecJob,
  restartJob as apiRestartJob,
  resumeJob as apiResumeJob,
  suspendJob as apiSuspendJob,
} from "@/lib/api-service"
import { mockJobs, mockJobDefs, generateMockRunHistory, mockDependencies } from "@/lib/mock-data"
import type { Job, JobDef, JobRun, JobDependencies } from "@/types/job"
import type { ServerConfig } from "@/types/server-config"

// Simulate API delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Helper function to sort jobs
const sortJobs = (jobs: Job[], sortBy?: string): Job[] => {
  if (!sortBy) return jobs

  const sortField = sortBy.startsWith("-") ? sortBy.substring(1) : sortBy
  const sortDirection = sortBy.startsWith("-") ? -1 : 1

  return [...jobs].sort((a, b) => {
    // Handle undefined values
    const aValue = a[sortField as keyof Job] || ""
    const bValue = b[sortField as keyof Job] || ""

    // Case insensitive string comparison
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection * aValue.localeCompare(bValue)
    }

    // Numeric comparison
    if (aValue < bValue) return -1 * sortDirection
    if (aValue > bValue) return 1 * sortDirection
    return 0
  })
}

// Helper function to filter jobs
const filterJobs = (jobs: Job[], filter?: string): Job[] => {
  if (!filter) return jobs

  // Parse the filter string
  // Example: "name=@*search* AND status==RUNNING"
  const conditions = filter.split(" AND ").map((condition) => {
    const [field, operator, value] = condition.split(/([=@<>]+)/).map((s) => s.trim())
    return { field, operator, value: value.replace(/[*'"]/g, "") }
  })

  return jobs.filter((job) => {
    return conditions.every(({ field, operator, value }) => {
      const jobValue = job[field as keyof Job]

      if (operator === "==") {
        return jobValue === value
      }

      if (operator === "=@*") {
        return typeof jobValue === "string" && jobValue.toLowerCase().includes(value.toLowerCase())
      }

      return true
    })
  })
}

// API functions that use the server context
export async function fetchJobs(
  params: {
    count?: number
    filter?: string
    sortBy?: string
    startIndex?: number
  } = {},
  serverConfig?: ServerConfig | null,
): Promise<Job[]> {
  try {
    if (serverConfig) {
      return await apiFetchJobs(serverConfig, params)
    } else {
      // Use mock data in development when no server is selected
      await delay(800)

      // Apply filtering to mock data
      const filteredJobs = filterJobs(mockJobs, params.filter)

      // Apply sorting to mock data
      let sortedJobs = sortJobs(filteredJobs, params.sortBy)

      // Apply pagination
      if (params.startIndex !== undefined && params.count !== undefined) {
        sortedJobs = sortedJobs.slice(params.startIndex, params.startIndex + params.count)
      }

      return sortedJobs
    }
  } catch (error) {
    console.error("Error fetching jobs:", error)

    // Fallback to mock data in development
    if (process.env.NODE_ENV === "development") {
      await delay(800)
      return mockJobs
    }

    throw error
  }
}

export async function fetchJobDetails(jobName: string, serverConfig?: ServerConfig | null): Promise<Job> {
  try {
    if (serverConfig) {
      return await apiFetchJobDetails(serverConfig, jobName)
    } else {
      // Use mock data in development when no server is selected
      await delay(600)
      const job = mockJobs.find((j) => j.name === jobName)
      if (!job) {
        throw new Error(`Job not found: ${jobName}`)
      }
      return job
    }
  } catch (error) {
    console.error("Error fetching job details:", error)

    // Fallback to mock data in development
    if (process.env.NODE_ENV === "development") {
      await delay(600)
      const job = mockJobs.find((j) => j.name === jobName)
      if (!job) {
        throw new Error(`Job not found: ${jobName}`)
      }
      return job
    }

    throw error
  }
}

export async function fetchJobDef(jobName: string, serverConfig?: ServerConfig | null): Promise<JobDef> {
    try {
      if (serverConfig) {
        return await apiFetchJobDef(serverConfig, jobName)
      } else {
        // Use mock data in development when no server is selected
        await delay(600)
        const job = mockJobDefs[jobName]
        if (!job) {
          throw new Error(`Job not found: ${jobName}`)
        }
        return job
      }
    } catch (error) {
      console.error("Error fetching job details:", error)
  
      // Fallback to mock data in development
      if (process.env.NODE_ENV === "development") {
        await delay(600)
        const job = mockJobDefs[jobName]
        if (!job) {
          throw new Error(`Job not found: ${jobName}`)
        }
        return job
      }
  
      throw error
    }
  }

export async function fetchJobRunHistory(
  jobName: string,
  runCount = 10,
  serverConfig?: ServerConfig | null,
  verbose = false,
  runNumber?: number,
): Promise<JobRun[]> {
  try {
    if (serverConfig) {
      return await apiFetchJobRunHistory(serverConfig, jobName, runCount, verbose, runNumber)
    } else {
      // Use mock data in development when no server is selected
      await delay(700)
      const mockHistory = generateMockRunHistory(jobName).slice(0, runCount)

      // If verbose is true and we have a specific run number, add mock events
      if (verbose && runNumber) {
        const run = mockHistory.find((r) => r.runNum === runNumber)
        if (run) {
          run.events = {
            event: [
              {
                alarm: "0",
                evtNum: "1074",
                type: "101",
                machine: run.runMachine || "localhost",
                processedTime: new Date(new Date(run.runStartTime).getTime() - 10000).toISOString(),
                queuedTime: new Date(new Date(run.runStartTime).getTime() - 20000).toISOString(),
                status: "3",
                strStatus: "STARTING",
                ntry: "1",
              },
              {
                alarm: "0",
                evtNum: "1075",
                type: "101",
                machine: run.runMachine || "localhost",
                processedTime: run.runStartTime,
                queuedTime: run.runStartTime,
                status: "1",
                strStatus: "RUNNING",
                text: "Executing at WA_AGENT",
                ntry: "1",
              },
              {
                alarm: "0",
                evtNum: "1076",
                type: "101",
                machine: run.runMachine || "localhost",
                processedTime: run.runEndTime,
                queuedTime: new Date(new Date(run.runEndTime).getTime() - 2000).toISOString(),
                status: "4",
                strStatus: run.status,
                ntry: "1",
              },
            ],
          }
        }
      }

      return mockHistory
    }
  } catch (error) {
    console.error("Error fetching job run history:", error)

    // Fallback to mock data in development
    if (process.env.NODE_ENV === "development") {
      await delay(700)
      return generateMockRunHistory(jobName).slice(0, runCount)
    }

    throw error
  }
}

export async function fetchJobDependencies(
  jobName: string,
  serverConfig?: ServerConfig | null,
): Promise<JobDependencies> {
  try {
    if (serverConfig) {
      return await apiFetchJobDependencies(serverConfig, jobName)
    } else {
      // Use mock data in development when no server is selected
      await delay(500)
      const dependencies = mockDependencies[jobName]
      if (!dependencies) {
        return { predecessors: [], successors: [] }
      }
      return dependencies
    }
  } catch (error) {
    console.error("Error fetching job run history:", error)

    // Fallback to mock data in development
    if (process.env.NODE_ENV === "development") {
      await delay(500)
      const dependencies = mockDependencies[jobName]
      if (!dependencies) {
        return { predecessors: [], successors: [] }
      }
      return dependencies
    }

    throw error
  }
}

export async function fetchAllJobs(serverConfig?: ServerConfig | null): Promise<Job[]> {
  try {
    if (serverConfig) {
      return await apiFetchJobs(serverConfig, {})
    } else {
      // Use mock data in development when no server is selected
      await delay(800)
      return mockJobs
    }
  } catch (error) {
    console.error("Error fetching all jobs:", error)

    // Fallback to mock data in development
    if (process.env.NODE_ENV === "development") {
      await delay(800)
      return mockJobs
    }

    throw error
  }
}

// Job action functions
export async function startJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiStartJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Starting job: ${jobName}`)
  }
}

export async function forceStartJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiForceStartJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Force starting job: ${jobName}`)
  }
}

export async function cancelJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiCancelJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Cancelling job: ${jobName}`)
  }
}

export async function holdJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiHoldJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Holding job: ${jobName}`)
  }
}

export async function offHoldJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiOffHoldJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Taking job off hold: ${jobName}`)
  }
}

export async function iceJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiIceJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Putting job on ice: ${jobName}`)
  }
}

export async function offIceJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiOffIceJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Taking job off ice: ${jobName}`)
  }
}

export async function noexecJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiNoexecJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Putting job on noexec: ${jobName}`)
  }
}

export async function offNoexecJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiOffNoexecJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Taking job off noexec: ${jobName}`)
  }
}

export async function restartJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiRestartJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Restarting job: ${jobName}`)
  }
}

export async function resumeJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiResumeJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Resuming job: ${jobName}`)
  }
}

export async function suspendJob(
  jobName: string,
  application?: string,
  group?: string,
  serverConfig?: ServerConfig | null,
): Promise<void> {
  if (serverConfig) {
    await apiSuspendJob(serverConfig, jobName, application, group)
  } else {
    await delay(600)
    console.log(`Suspending job: ${jobName}`)
  }
}
