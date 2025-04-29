"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { JobStatusBadge } from "@/components/job-status-badge"
import { motion } from "framer-motion"
import type { JobEvent } from "@/types/job"

interface JobRunEventsProps {
  events: JobEvent[]
}

export function JobRunEvents({ events }: JobRunEventsProps) {
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null)

  const formatDateTime = (dateTimeStr: string) => {
    if (!dateTimeStr) return "-"

    const date = new Date(dateTimeStr)
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date)
  }

  const getEventTypeLabel = (type: string) => {
    switch (type) {
        case "101": return "CHANGE_STATUS"
        case "103": return "CHK_N_START"
        case "105": return "KILLJOB"
        case "106": return "ALARM"
        case "107": return "STARTJOB"
        case "108": return "FORCE_STARTJOB"
        case "109": return "STOP_DEMON"
        case "110": return "JOB_ON_ICE"
        case "111": return "JOB_OFF_ICE"
        case "112": return "JOB_ON_HOLD"
        case "113": return "JOB_OFF_HOLD"
        case "114": return "CHK_MAX_ALARM"
        case "115": return "HEARTBEAT"
        case "116": return "CHECK_HEARTBEAT"
        case "117": return "COMMENT"
        case "118": return "CHK_BOX_TERM"
        case "119": return "DELETEJOB"
        case "120": return "CHANGE_PRIORITY"
        case "121": return "QUE_RECOVERY"
        case "122": return "CHK_RUN_WINDOW"
        case "125": return "SET_GLOBAL"
        case "126": return "SEND_SIGNAL"
        case "127": return "EXTERNAL_DEPENDENCY"
        case "128": return "RESEND_EXTERNAL_STATUS"
        case "129": return "REFRESH_EXTINST"
        case "130": return "MACH_OFFLINE"
        case "131": return "MACH_ONLINE"
        case "132": return "EXT_REREAD"
        case "133": return "INVALIDATE_MACH"
        case "135": return "CHK_START"
        case "136": return "CHK_COMPLETE"
        case "137": return "RELEASE_RESOURCE"
        case "138": return "CHK_TERM_RUNTIME"
        case "139": return "ALERT"
        case "140": return "REPLY_RESPONSE"
        case "141": return "STATE_CHANGE"
        case "142": return "MACH_PROVISION"
        case "143": return "RESTARTJOB"
        case "144": return "AGGREGATE"
        case "145": return "JOB_ON_NOEXEC"
        case "146": return "JOB_OFF_NOEXEC"
        case "147": return "BYPASS"
        case "148": return "SUSPENDJOB"
        case "149": return "RESUMEJOB"
      default:
        return `Type ${type}`
    }
  }
  const getAlarmLabel = (type: string) => {
    switch (type) {
        case "501": return "FORKFAIL"
        case "502": return "MINRUNALARM"
        case "503": return "JOBFAILURE"
        case "505": return "MAX_RETRYS"
        case "506": return "STARTJOBFAIL"
        case "507": return "EVENT_HDLR_ERROR"
        case "508": return "EVENT_QUE_ERROR"
        case "509": return "JOBNOT_ONICEHOLD"
        case "510": return "MAXRUNALARM"
        case "512": return "RESOURCE"
        case "513": return "MISSING_HEARTBEAT"
        case "514": return "CHASE"
        case "516": return "DATABASE_COMM"
        case "518": return "VERSION_MISMATCH"
        case "519": return "DB_ROLLOVER"
        case "520": return "EP_ROLLOVER"
        case "521": return "EP_SHUTDOWN"
        case "522": return "EP_HIGH_AVAIL"
        case "523": return "DB_PROBLEM"
        case "524": return "DUPLICATE_EVENT"
        case "525": return "INSTANCE_UNAVAILABLE"
        case "526": return "AUTO_PING"
        case "529": return "EXTERN_DEPS_ERROR"
        case "532": return "MACHINE_UNAVAILABLE"
        case "533": return "SERVICEDESK_FAILURE"
        case "534": return "UNINOTIFY_FAILURE"
        case "535": return "CPI_JOBNAME_INVALID"
        case "536": return "CPI_UNAVAILABLE"
        case "537": return "MUST_START_ALARM"
        case "538": return "MUST_COMPLETE_ALARM"
        case "539": return "WAIT_REPLY_ALARM"
        case "540": return "KILLJOBFAIL"
        case "541": return "SENDSIGFAIL"
        case "542": return "REPLY_RESPONSE_FAIL"
        case "543": return "RETURN_RESOURCE_FAIL"
        case "544": return "RESTARTJOBFAIL"
        case "545": return "APP_SERVER_SHUTDOWN"
        case "546": return "JOBNOT_ONNOEXEC"
        case "547": return "QUEUEDJOB_STARTFAIL"
        case "548": return "DBMAINT_FAILURE"
        case "549": return "MACHINE_DISKTHRESHOLD"
        case "550": return "SUSPENDJOBFAIL"
        case "551": return "RESUMEJOBFAIL"
        case "552": return "JOBTERMINATED"
        case "553": return "TELEMETRY_FAILURE"
        case "554": return "HELPDESK_FAILURE"
        case "650": return "SLA_MISSED_START"
        case "651": return "SLA_PREDICTED_MISSED_START"
        case "652": return "SLA_AT_RISK_START"
        case "653": return "SLA_MISSED_END"
        case "654": return "SLA_PREDICTED_MISSED_END"
        case "655": return "SLA_AT_RISK_END"
      default:
        return `Type ${type}`
    }
  }

  const toggleEvent = (evtNum: string) => {
    if (expandedEvent === evtNum) {
      setExpandedEvent(null)
    } else {
      setExpandedEvent(evtNum)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-2 mt-2"
    >
      <div className="text-sm font-medium mb-1">Event Timeline</div>
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
        {events.map((event) => (
          <Card
            key={event.evtNum}
            className={`border transition-all duration-300 cursor-pointer hover:shadow-sm ${
              expandedEvent === event.evtNum ? "bg-muted/10" : ""
            }`}
            onClick={() => toggleEvent(event.evtNum)}
          >
            <CardContent className="p-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-primary/5 text-primary">
                    {getEventTypeLabel(event.type)}
                  </Badge>
                  {event.alarm !== "0" && <JobStatusBadge status={getAlarmLabel(event.alarm)} />}
                  {event.status !== "0" && <JobStatusBadge status={event.strStatus} />}
                </div>
                <div className="text-xs text-muted-foreground">{formatDateTime(event.processedTime)}</div>
              </div>

              {event.text && <div className="mt-1 text-sm">{event.text}</div>}

              {expandedEvent === event.evtNum && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-2 pt-2 border-t text-xs grid grid-cols-2 gap-x-4 gap-y-1"
                >
                  <div className="text-muted-foreground">Event Number:</div>
                  <div>{event.evtNum}</div>

                  <div className="text-muted-foreground">Machine:</div>
                  <div>{event.machine}</div>

                  <div className="text-muted-foreground">Queued Time:</div>
                  <div>{formatDateTime(event.queuedTime)}</div>

                  <div className="text-muted-foreground">Processed Time:</div>
                  <div>{formatDateTime(event.processedTime)}</div>

                  <div className="text-muted-foreground">Try Number:</div>
                  <div>{event.ntry}</div>

                </motion.div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  )
}
