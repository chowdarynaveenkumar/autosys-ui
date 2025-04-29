export interface Job {
  name: string
  status: string
  strStatus: string
  machine: string
  jobType: string
  application?: string
  group?: string
  owner?: string
  jobVersion?: string
  jobId?: string
  jobJoid?: string
  jobOverNum?: string
  jobWfJoid?: string
  jobWfName?: string
  description?: string
  
  self?: {
    "@href": string
    "@rel": string
  }
}

export interface JobResponse {
  job: Job[]
  self: {
    "@href": string
    "@rel": string
  }
}

export interface JobDetailsResponse {
  job: Job
  self: {
    "@href": string
    "@rel": string
  }
}

export interface JobRun {
  runNum: number
  ntry: number
  status: string
  runStartTime: string
  runEndTime: string
  runMachine?: string
  exitCode?: number
  averageRunTime?: number
  strStatus: string
  events?: {
    event: JobEvent[]
  }
}

export interface JobRunResponse {
  jobRun: JobRun[]
  self: {
    "@href": string
    "@rel": string
  }
}

export interface JobEvent {
    alarm: string
    evtNum: string
    type: string
    machine: string
    processedTime: string
    queuedTime: string
    status: string
    strStatus: string
    ntry: string
    text?: string
}

export interface JobDependencies {
  predecessors: string[]
  successors: string[]
}

export interface JobDependenciesResponse {
  predecessors?: {
    predecessor: Array<{ name: string; type: string; self: { "@href": string; "@rel": string } }>
  };
  successors?: {
    successor: Array<{ name: string; type: string; self: { "@href": string; "@rel": string } }>
  };
  self: {
    "@href": string
    "@rel": string
  };
}

export type JobDef = string;