import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface JobStatusBadgeProps {
  status: string
  pulse?: boolean
}

export function JobStatusBadge({ status, pulse = false }: JobStatusBadgeProps) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "outline"
  let className = ""

  switch (status) {
    case "RUNNING":
      variant = "outline"
      className = "bg-status-running/10 text-status-running border-status-running"
      if (pulse) className += " animate-pulse-glow"
      break
    case "SUCCESS":
      variant = "outline"
      className = "bg-status-success/10 text-status-success border-status-success"
      break
    case "FAILURE":
      variant = "outline"
      className = "bg-status-failure/10 text-status-failure border-status-failure"
      break
    case "TERMINATED":
      variant = "outline"
      className = "bg-status-terminated/10 text-status-terminated border-status-terminated"
      break
    case "ON_HOLD":
      variant = "outline"
      className = "bg-status-onhold/10 text-status-onhold border-status-onhold"
      break
    case "ON_ICE":
      variant = "outline"
      className = "bg-status-onice/10 text-status-onice border-status-onice"
      break
    case "ON_NOEXEC":
      variant = "outline"
      className = "bg-status-onnoexec/10 text-status-onnoexec border-status-onnoexec"
      break
    case "SUSPENDED":
      variant = "outline"
      className = "bg-status-suspended/10 text-status-suspended border-status-suspended"
      break
    default:
      variant = "outline"
      className = "bg-muted/10 text-muted-foreground"
  }

  return (
    <Badge variant={variant} className={cn(className, "transition-all duration-300")}>
      {status}
    </Badge>
  )
}
