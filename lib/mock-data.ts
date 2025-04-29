import type { Job, JobDef, JobRun, JobDependencies } from "@/types/job"
import { machine } from "os"

export const mockJobDefs: Record<string, string> = {
    "ETL_DAILY_LOAD": "insert_job: ETL_DAILY_LOAD \nmachine: server001 \n command echo",
    "REPORT_GENERATION": "Definition for REPORT_GENERATION",
    "DATA_BACKUP": "Definition for DATA_BACKUP",
  }

// Mock jobs data
export const mockJobs: Job[] = [
  {
    name: "ETL_DAILY_LOAD",
    status: "RUNNING",
    machine: "server001",
    application: "Finance",
    group: "ETL",
    type: "CMD",
    description: "Daily ETL process for financial data",
    owner: "etl_user",
    jobVersion: "1.2",
  },
  {
    name: "REPORT_GENERATION",
    status: "SUCCESS",
    machine: "server002",
    application: "Finance",
    group: "Reporting",
    type: "CMD",
    description: "Generate daily financial reports",
    owner: "report_user",
    jobVersion: "2.1",
  },
  {
    name: "DATA_BACKUP",
    status: "FAILURE",
    machine: "server003",
    application: "Operations",
    group: "Backup",
    type: "CMD",
    description: "Daily backup of all databases",
    owner: "backup_user",
    jobVersion: "1.0",
  },
  {
    name: "USER_SYNC",
    status: "INACTIVE",
    machine: "server001",
    application: "HR",
    group: "Integration",
    type: "CMD",
    description: "Synchronize user data with HR systems",
    owner: "hr_admin",
    jobVersion: "3.2",
  },
  {
    name: "INVOICE_PROCESSING",
    status: "ON_HOLD",
    machine: "server002",
    application: "Finance",
    group: "Invoicing",
    type: "CMD",
    description: "Process customer invoices",
    owner: "finance_user",
    jobVersion: "2.0",
  },
  {
    name: "INVENTORY_UPDATE",
    status: "ON_ICE",
    machine: "server003",
    application: "Sales",
    group: "Inventory",
    type: "CMD",
    description: "Update inventory levels",
    owner: "inventory_user",
    jobVersion: "1.5",
  },
  {
    name: "EMAIL_CAMPAIGN",
    status: "TERMINATED",
    machine: "server001",
    application: "Marketing",
    group: "Campaigns",
    type: "CMD",
    description: "Send marketing email campaign",
    owner: "marketing_user",
    jobVersion: "2.3",
  },
  {
    name: "LOG_CLEANUP",
    status: "ON_NOEXEC",
    machine: "server002",
    application: "Operations",
    group: "Maintenance",
    type: "CMD",
    description: "Clean up old log files",
    owner: "admin_user",
    jobVersion: "1.1",
  },
  {
    name: "CUSTOMER_REPORT",
    status: "SUSPENDED",
    machine: "server003",
    application: "Sales",
    group: "Reporting",
    type: "CMD",
    description: "Generate customer activity reports",
    owner: "sales_user",
    jobVersion: "2.2",
  },
  {
    name: "SYSTEM_HEALTH_CHECK",
    status: "RUNNING",
    machine: "server001",
    application: "Operations",
    group: "Monitoring",
    type: "CMD",
    description: "Check system health metrics",
    owner: "ops_user",
    jobVersion: "1.7",
  },
]

// Mock run history data
export const generateMockRunHistory = (jobName: string): JobRun[] => {
  const runs: JobRun[] = []
  const statuses = [
    "SUCCESS",
    "SUCCESS",
    "SUCCESS",
    "FAILURE",
    "SUCCESS",
    "RUNNING",
    "SUCCESS",
    "SUCCESS",
    "TERMINATED",
    "SUCCESS",
  ]

  for (let i = 0; i < 10; i++) {
    const runNumber = 1000 + i
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - i)
    startDate.setHours(Math.floor(Math.random() * 24))

    const endDate = new Date(startDate)
    endDate.setMinutes(endDate.getMinutes() + Math.floor(Math.random() * 60))

    runs.push({
      runNumber,
      status: statuses[i],
      startTime: startDate.toISOString(),
      endTime: i === 5 ? "" : endDate.toISOString(), // Running job has no end time
      runMachine: `server00${Math.floor(Math.random() * 3) + 1}`,
      exitCode:
        statuses[i] === "SUCCESS" ? 0 : statuses[i] === "FAILURE" ? Math.floor(Math.random() * 100) + 1 : undefined,
    })
  }

  return runs
}

// Mock dependencies data
export const mockDependencies: Record<string, JobDependencies> = {
  ETL_DAILY_LOAD: {
    predecessors: ["DATA_BACKUP", "SYSTEM_HEALTH_CHECK"],
    successors: ["REPORT_GENERATION", "INVOICE_PROCESSING"],
  },
  REPORT_GENERATION: {
    predecessors: ["ETL_DAILY_LOAD"],
    successors: ["EMAIL_CAMPAIGN", "CUSTOMER_REPORT"],
  },
  DATA_BACKUP: {
    predecessors: [],
    successors: ["ETL_DAILY_LOAD", "LOG_CLEANUP"],
  },
  USER_SYNC: {
    predecessors: ["SYSTEM_HEALTH_CHECK"],
    successors: [],
  },
  INVOICE_PROCESSING: {
    predecessors: ["ETL_DAILY_LOAD"],
    successors: [],
  },
  INVENTORY_UPDATE: {
    predecessors: ["SYSTEM_HEALTH_CHECK"],
    successors: ["CUSTOMER_REPORT"],
  },
  EMAIL_CAMPAIGN: {
    predecessors: ["REPORT_GENERATION"],
    successors: [],
  },
  LOG_CLEANUP: {
    predecessors: ["DATA_BACKUP"],
    successors: [],
  },
  CUSTOMER_REPORT: {
    predecessors: ["REPORT_GENERATION", "INVENTORY_UPDATE"],
    successors: [],
  },
  SYSTEM_HEALTH_CHECK: {
    predecessors: [],
    successors: ["ETL_DAILY_LOAD", "USER_SYNC", "INVENTORY_UPDATE"],
  },
}
