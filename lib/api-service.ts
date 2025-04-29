import base64 from "base-64"
import type { ServerConfig } from "@/types/server-config"
import type { Job, JobResponse, JobDetailsResponse, JobRun, JobRunResponse, JobDependencies, JobDependenciesResponse, JobDef } from "@/types/job"
import { mockJobs } from "./mock-data"

export class APIError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// Helper function to create API URL
const createApiUrl = (serverConfig: ServerConfig, endpoint: string) => {
  const baseUrl = `https://${serverConfig.host}:${serverConfig.port}/AEWS`
  const fullUrl = `${baseUrl}${endpoint}`

  // Use local proxy in development
  //if (process.env.NODE_ENV === 'development') {
    return `/api/proxy?url=${encodeURIComponent(fullUrl)}`
  //}

  return fullUrl
}

// Helper function to create authorization header
const createAuthHeader = (serverConfig: ServerConfig) => {
  const credentials = `${serverConfig.username}:${serverConfig.password}`
  return `Basic ${base64.encode(credentials)}`
}

// API call function with authentication and error handling
async function apiCall<T>(serverConfig: ServerConfig, endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!serverConfig) {
    throw new Error("No server configuration selected")
  }

  const url = createApiUrl(serverConfig, endpoint)

  const headers: HeadersInit = {
    Authorization: createAuthHeader(serverConfig),
    "Content-Type": "application/json",
    ...options.headers,
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new APIError(`API error (${response.status}): ${errorText}`, response.status)
    }

    if (endpoint.includes("jil/job")) {
      return (await response.text()) as unknown as T
    }

    return (await response.json()) as T
  } catch (error) {
    if (error instanceof APIError) {
      throw error
    }

    // If we're in development mode and the API call fails, use mock data
    if (process.env.NODE_ENV === "development" && mockJobs) {
      console.warn("Using mock data due to API failure")

      // Return mock data based on endpoint and method
      if (endpoint.includes("/job") && options.method === "GET") {
        return mockJobs as unknown as T
      }
    }

    throw new Error(`API request failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// API Functions
export const fetchJobs = async (
  serverConfig: ServerConfig,
  params: {
    count?: number
    filter?: string
    sortBy?: string
    startIndex?: number
  } = {},
): Promise<Job[]> => {
  const queryParams = new URLSearchParams()

  if (params.count !== undefined) queryParams.append("count", params.count.toString())
  if (params.filter) queryParams.append("filter", params.filter)
  if (params.sortBy) queryParams.append("sort", params.sortBy)
  if (params.startIndex !== undefined) queryParams.append("startIndex", params.startIndex.toString())

  const endpoint = `/job?${queryParams.toString()}`
  const response = await apiCall<JobResponse | JobResponse[] | Job | Job[]>(serverConfig, endpoint)
  
  // Handle array of JobResponses
  if (Array.isArray(response) && response[0] && 'job' in response[0]) {
    return (response[0] as JobResponse).job
  }
  
  // Handle single JobResponse
  if (!Array.isArray(response) && 'job' in response) {
    return response.job
  }
  
  // Handle array of Jobs
  if (Array.isArray(response)) {
    return response as Job[]
  }
  
  // Handle single Job
  return [response as Job]
}

export const fetchJobDetails = async (serverConfig: ServerConfig, jobName: string): Promise<Job> => {
  const response = await apiCall<JobDetailsResponse>(serverConfig, `/job/${encodeURIComponent(jobName)}`)
  return response.job
}

export const fetchJobDef = async (serverConfig: ServerConfig, jobName: string): Promise<JobDef> => {
  const response = await apiCall<JobDef>(serverConfig, `/jil/job?name=${encodeURIComponent(jobName)}`)
  return String(response)
}

export const fetchJobRunHistory = async (
  serverConfig: ServerConfig,
  jobName: string,
  runCount = 10,
  verbose = false,
  runNumber?: number,
): Promise<JobRun[]> => {
  try {
    let endpoint = `/job-run-info/${encodeURIComponent(jobName)}`

    if (runNumber) {
        endpoint += `?runnum=${runNumber}`
    } else {
        endpoint += `?runcount=${runCount}`
    }
    
    if (verbose) {
      endpoint += "&verbose=1"
    }

    const response = await apiCall<JobRunResponse[]>(serverConfig, endpoint)

    console.log("Raw API Response:", response);

    // Directly return the jobRun array from the first element of the response
    if (response.length > 0 && response[0].jobRun) {
      console.log("Job Run History:", response[0].jobRun);
      return response[0].jobRun;
    } else {
      return [];
    }
  } catch (error) {
    console.error("Error fetching job run history:", error);
    return [];
  }
}

export const fetchJobDependencies = async (serverConfig: ServerConfig, jobName: string): Promise<JobDependencies> => {
  const response = await apiCall<JobDependenciesResponse[]>(serverConfig, `/job-dependencies/${encodeURIComponent(jobName)}`);
  console.log("Raw Job Dependencies Response:", JSON.stringify(response, null, 2));
  
  // Handle array response format
  if (Array.isArray(response) && response.length > 0) {
    const firstResponse = response[0];
    console.log("Processing first response item:", JSON.stringify(firstResponse, null, 2));
    
    return {
      predecessors: firstResponse.predecessors?.predecessor.map(p => p.name) || [],
      successors: firstResponse.successors?.successor?.map(s => s.name) || [],
    };
  }
  
  // Fallback for empty response
  return {
    predecessors: [],
    successors: [],
  };
}

// Job action functions
export const startJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/start-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const forceStartJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/force-start-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const cancelJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/cancel-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const holdJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/hold-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const offHoldJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/off-hold-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const iceJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/ice-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const offIceJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/off-ice-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const noexecJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/noexec-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const offNoexecJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/off-noexec-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const restartJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/restart-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const resumeJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/resume-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export const suspendJob = async (
  serverConfig: ServerConfig,
  jobName: string,
  application?: string,
  group?: string,
): Promise<void> => {
  const payload = { jobName: encodeURIComponent(jobName), application: application || '', group: group || '' }
  await apiCall(serverConfig, `/event/suspend-job`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
