import { Card, CardContent } from "@/components/ui/card"
import { JobStatusBadge } from "@/components/job-status-badge"
import type { Job } from "@/types/job"

interface JobNodeTooltipProps {
  job: Job
  visible: boolean
  x: number
  y: number
}

export function JobNodeTooltip({ job, visible, x, y }: JobNodeTooltipProps) {
  if (!visible) return null

  return (
    <div
      className="absolute z-[1100] pointer-events-none"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        transform: "translate(-50%, -130%)",
      }}
    >
      <Card className="shadow-lg border-border/50 animate-in fade-in zoom-in-95 duration-200 min-w-[250px] max-w-[350px]">
        <CardContent className="p-3 space-y-2">
          <div className="flex justify-between items-center">
            <h4 className="font-medium text-sm">{job.name}</h4>
            <JobStatusBadge status={job.status} />
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div className="text-muted-foreground">Type:</div>
            <div className="font-medium">{job.type || "N/A"}</div>

            <div className="text-muted-foreground">Machine:</div>
            <div className="font-medium">{job.machine || "N/A"}</div>

            <div className="text-muted-foreground">Application:</div>
            <div className="font-medium">{job.application || "N/A"}</div>

            <div className="text-muted-foreground">Group:</div>
            <div className="font-medium">{job.group || "N/A"}</div>

            <div className="text-muted-foreground">Owner:</div>
            <div className="font-medium">{job.owner || "N/A"}</div>
          </div>

          {job.description && (
            <div className="border-t pt-1 mt-1">
              <div className="text-xs text-muted-foreground">Description:</div>
              <div className="text-xs line-clamp-2">{job.description}</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
