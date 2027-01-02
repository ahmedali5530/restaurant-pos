import {DateTime} from "luxon";
import {Tables} from "@/api/db/tables.ts";
import {getLaborDashboardSnapshot, getLaborDashboardTrend} from "@/api/reports/labor/dashboard.ts";
import {
  fetchLeaveRequests,
  fetchScheduledShifts,
  fetchTimeEntries,
} from "@/api/reports/labor/fetch.ts";
import type {LaborCostResult, LaborDashboardSnapshot} from "@/api/reports/labor/shared/types.ts";
import {formatDateTimeForQuery} from "@/api/reports/shared/filters.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import {recordToString} from "@/api/reports/shared/records.ts";
import type {DbClient} from "@/api/reports/shared/types.ts";
import {forecastStaffNeed} from "@/api/reports/labor/staff-need.ts";
import type {Employee} from "@/api/model/employee.ts";
import type {EmployeeDocument} from "@/api/model/employee_document.ts";
import type {LeaveRequest} from "@/api/model/leave_request.ts";
import type {PayrollPeriod} from "@/api/model/payroll_period.ts";
import type {ScheduledShift} from "@/api/model/scheduled_shift.ts";
import type {TimeEntry} from "@/api/model/time_entry.ts";
import {getAppTimezone, toJsDate, toLuxonDateTime} from "@/lib/datetime.ts";
import {safeNumber} from "@/lib/utils.ts";

export type HrOpsPerson = {
  id: string;
  name: string;
  department?: string;
  detail?: string;
  href: string;
};

export type HrOpsCoverageRow = {
  department: string;
  scheduled: number;
  present: number;
  status: "covered" | "understaffed" | "overstaffed";
};

export type HrOpsDashboard = {
  snapshot: LaborDashboardSnapshot;
  trend: LaborCostResult[];
  yesterdayCost: number | null;
  notArrived: HrOpsPerson[];
  missing: HrOpsPerson[];
  late: HrOpsPerson[];
  onBreak: HrOpsPerson[];
  clockedIn: HrOpsPerson[];
  pendingApprovals: HrOpsPerson[];
  pendingLeave: HrOpsPerson[];
  leaveToday: HrOpsPerson[];
  expiringDocuments: HrOpsPerson[];
  coverage: HrOpsCoverageRow[];
  upcomingShifts: HrOpsPerson[];
  recentEntries: HrOpsPerson[];
  openPayrollPeriod: PayrollPeriod | null;
  staffNeed: {
    recommendedHeadcount: number;
    scheduledHeadcount?: number;
    gapHeadcount?: number;
    confidenceNote: string;
  } | null;
};

const employeeName = (employee?: Employee | null) => {
  if (!employee) return "—";
  return `${employee.first_name ?? ""} ${employee.last_name ?? ""}`.trim() || employee.employee_number || "—";
};

const departmentName = (shift?: ScheduledShift, employee?: Employee | null) =>
  shift?.department?.name || employee?.department?.name || "";

const isCancelled = (shift: ScheduledShift) => shift.status === "cancelled";

export const getHrOpsDashboard = async (db: DbClient): Promise<HrOpsDashboard> => {
  const now = DateTime.now().setZone(getAppTimezone());
  const startDate = formatDateTimeForQuery(now.startOf("day"));
  const endDate = formatDateTimeForQuery(now.endOf("day"));
  const today = now.toISODate() ?? "";
  const expiryLimit = now.plus({days: 30}).endOf("day").toUTC().toISO();

  const [
    snapshot,
    trend,
    employeesShifts,
    todayEntries,
    activeEntries,
    pendingLeave,
    approvedLeave,
    pendingEntries,
    documents,
    payrollPeriods,
  ] = await Promise.all([
    getLaborDashboardSnapshot(db),
    getLaborDashboardTrend(db),
    fetchScheduledShifts(db, {startDate, endDate}),
    fetchTimeEntries(db, {startDate, endDate, includeOpen: true}),
    fetchTimeEntries(db, {activeOnly: true, includeOpen: true}),
    fetchLeaveRequests(db, {statuses: ["pending"]}),
    fetchLeaveRequests(db, {statuses: ["approved"]}),
    db.query(
      `SELECT * FROM ${Tables.time_entries}
       WHERE approval_status = 'pending'
       ORDER BY clock_in DESC
       LIMIT 15
       FETCH employee`,
    ),
    db.query(
      `SELECT * FROM ${Tables.employee_documents}
       WHERE expires_at != NONE AND expires_at <= <datetime>$expiryLimit
       ORDER BY expires_at ASC
       LIMIT 15
       FETCH employee`,
      {expiryLimit},
    ),
    db.query(
      `SELECT * FROM ${Tables.payroll_periods}
       WHERE status = 'open'
       ORDER BY start_date DESC
       LIMIT 1`,
    ),
  ]);

  const shifts = employeesShifts.filter((shift) => !isCancelled(shift));
  const punchedIds = new Set(
    todayEntries.map((entry) => recordToString(entry.employee?.id ?? entry.employee)).filter(Boolean),
  );
  const clockedInIds = new Set(
    activeEntries.map((entry) => recordToString(entry.employee?.id ?? entry.employee)).filter(Boolean),
  );

  const notArrived: HrOpsPerson[] = [];
  const missing: HrOpsPerson[] = [];
  const upcomingShifts: HrOpsPerson[] = [];

  shifts.forEach((shift) => {
    const empId = recordToString(shift.employee?.id ?? shift.employee);
    const start = toLuxonDateTime(shift.start_at);
    const end = toLuxonDateTime(shift.end_at);
    const name = employeeName(shift.employee);
    const dept = departmentName(shift, shift.employee);
    const href = "/hr/attendance";
    if (!punchedIds.has(empId) && start <= now && end >= now) {
      notArrived.push({
        id: `late-in:${recordToString(shift.id)}`,
        name,
        department: dept,
        detail: start.toFormat("HH:mm"),
        href,
      });
    }
    if (!punchedIds.has(empId) && end < now) {
      missing.push({
        id: `missing:${recordToString(shift.id)}`,
        name,
        department: dept,
        detail: `${start.toFormat("HH:mm")}–${end.toFormat("HH:mm")}`,
        href,
      });
    }
    if (end > now) {
      upcomingShifts.push({
        id: `shift:${recordToString(shift.id)}`,
        name,
        department: dept,
        detail: `${start.toFormat("HH:mm")}–${end.toFormat("HH:mm")}`,
        href: "/hr/scheduling",
      });
    }
  });

  const late: HrOpsPerson[] = todayEntries
    .filter((entry) => safeNumber(entry.late_minutes) > 0)
    .map((entry) => ({
      id: `late:${recordToString(entry.id)}`,
      name: employeeName(entry.employee),
      department: entry.employee?.department?.name,
      detail: `${safeNumber(entry.late_minutes)} min`,
      href: "/hr/attendance",
    }));

  const clockedIn: HrOpsPerson[] = activeEntries.map((entry) => ({
    id: `in:${recordToString(entry.id)}`,
    name: employeeName(entry.employee),
    department: entry.employee?.department?.name,
    detail: toLuxonDateTime(entry.clock_in).toFormat("HH:mm"),
    href: "/hr/attendance",
  }));

  let onBreak: HrOpsPerson[] = [];
  try {
    const breakRows = unwrapQueryResult<any>(
      await db.query(
        `SELECT * FROM ${Tables.time_entry_breaks} WHERE end_at = NONE FETCH time_entry, time_entry.employee`,
      ),
    );
    onBreak = breakRows.map((row) => ({
      id: `break:${recordToString(row.id)}`,
      name: employeeName(row.time_entry?.employee),
      department: row.time_entry?.employee?.department?.name,
      href: "/hr/attendance",
    }));
  } catch {
    onBreak = [];
  }

  const pendingApprovals = unwrapQueryResult<TimeEntry>(pendingEntries).map((entry) => ({
    id: `approval:${recordToString(entry.id)}`,
    name: employeeName(entry.employee),
    department: entry.employee?.department?.name,
    detail: entry.clock_in ? toLuxonDateTime(entry.clock_in).toFormat("yyyy-MM-dd HH:mm") : undefined,
    href: "/hr/attendance",
  }));

  const pendingLeavePeople = pendingLeave.map((leave) => ({
    id: `leave-p:${recordToString(leave.id)}`,
    name: employeeName(leave.employee),
    department: leave.employee?.department?.name,
    detail: leave.leave_type?.name,
    href: "/hr/leave",
  }));

  const leaveToday = approvedLeave
    .filter((leave) => leaveOverlapsToday(leave, today))
    .map((leave) => ({
      id: `leave-t:${recordToString(leave.id)}`,
      name: employeeName(leave.employee),
      department: leave.employee?.department?.name,
      detail: leave.leave_type?.name,
      href: "/hr/leave",
    }));

  const expiringDocuments = unwrapQueryResult<EmployeeDocument>(documents).map((doc) => ({
    id: `doc:${recordToString(doc.id)}`,
    name: employeeName(doc.employee),
    department: doc.employee?.department?.name,
    detail: doc.title,
    href: "/hr/documents",
  }));

  const coverageMap = new Map<string, {scheduled: Set<string>; present: Set<string>}>();
  shifts.forEach((shift) => {
    const dept = departmentName(shift, shift.employee) || "Unassigned";
    const empId = recordToString(shift.employee?.id ?? shift.employee);
    const row = coverageMap.get(dept) || {scheduled: new Set<string>(), present: new Set<string>()};
    if (empId) {
      row.scheduled.add(empId);
      if (clockedInIds.has(empId)) row.present.add(empId);
    }
    coverageMap.set(dept, row);
  });

  const coverage: HrOpsCoverageRow[] = Array.from(coverageMap.entries())
    .map(([department, row]) => {
      const scheduled = row.scheduled.size;
      const present = row.present.size;
      let status: HrOpsCoverageRow["status"] = "covered";
      if (present < scheduled) status = "understaffed";
      if (present > scheduled) status = "overstaffed";
      return {department, scheduled, present, status};
    })
    .sort((a, b) => a.department.localeCompare(b.department));

  const recentSource = [...todayEntries];
  const seenRecent = new Set(todayEntries.map((entry) => recordToString(entry.id)));
  activeEntries.forEach((entry) => {
    const id = recordToString(entry.id);
    if (!seenRecent.has(id)) {
      recentSource.push(entry);
      seenRecent.add(id);
    }
  });
  const recentEntries = recentSource
    .sort((a, b) => (toJsDate(b.clock_in)?.getTime() ?? 0) - (toJsDate(a.clock_in)?.getTime() ?? 0))
    .slice(0, 8)
    .map((entry) => ({
      id: `recent:${recordToString(entry.id)}`,
      name: employeeName(entry.employee),
      department: entry.employee?.department?.name,
      detail: toLuxonDateTime(entry.clock_in).toFormat("yyyy-MM-dd HH:mm"),
      href: "/hr/attendance",
    }));

  const yesterday = trend.length >= 2 ? trend[trend.length - 2]?.totalCost ?? null : null;

  let staffNeed: HrOpsDashboard["staffNeed"] = null;
  try {
    const forecast = await forecastStaffNeed(db, {days: 1, targetDate: today});
    const day = forecast.days[0];
    if (day) {
      staffNeed = {
        recommendedHeadcount: day.recommendedHeadcount,
        scheduledHeadcount: day.scheduledHeadcount,
        gapHeadcount: day.gapHeadcount,
        confidenceNote: forecast.confidenceNote,
      };
    }
  } catch {
    staffNeed = null;
  }

  return {
    snapshot: {
      ...snapshot,
      scheduledTodayCount: shifts.length,
      missingCount: missing.length,
    },
    trend,
    yesterdayCost: yesterday,
    notArrived,
    missing,
    late,
    onBreak,
    clockedIn,
    pendingApprovals,
    pendingLeave: pendingLeavePeople,
    leaveToday,
    expiringDocuments,
    coverage,
    upcomingShifts: upcomingShifts.slice(0, 12),
    recentEntries,
    openPayrollPeriod: unwrapQueryResult<PayrollPeriod>(payrollPeriods)[0] ?? null,
    staffNeed,
  };
};

const leaveOverlapsToday = (leave: LeaveRequest, today: string) => {
  const start = toLuxonDateTime(leave.start_date).toISODate() ?? "";
  const end = toLuxonDateTime(leave.end_date).toISODate() ?? "";
  return Boolean(start && end && start <= today && end >= today);
};
