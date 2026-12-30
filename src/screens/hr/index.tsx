import {useMemo} from "react";
import {useParams} from "react-router";
import {useTranslation} from "react-i18next";
import {HrDashboard} from "@/components/hr/dashboard/index.tsx";
import {HrEmployees} from "@/components/hr/employees/index.tsx";
import {HrDepartments} from "@/components/hr/departments/index.tsx";
import {HrPositions} from "@/components/hr/positions/index.tsx";
import {HrCostCenters} from "@/components/hr/cost_centers/index.tsx";
import {HrPayProfiles} from "@/components/hr/pay_profiles/index.tsx";
import {HrPayRules} from "@/components/hr/pay_rules/index.tsx";
import {HrScheduling} from "@/components/hr/scheduling/index.tsx";
import {HrAttendance} from "@/components/hr/attendance/index.tsx";
import {HrLeave} from "@/components/hr/leave/index.tsx";
import {HrHolidays} from "@/components/hr/holidays/index.tsx";
import {HrPayrollPeriods} from "@/components/hr/payroll_periods/index.tsx";
import {HrPayrollRuns} from "@/components/hr/payroll_runs/index.tsx";
import {HrAdjustments} from "@/components/hr/adjustments/index.tsx";
import {HrDocuments} from "@/components/hr/documents/index.tsx";
import {HrPerformance} from "@/components/hr/performance/index.tsx";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {CardPageTitle} from "@/components/common/card.page.title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";

/** Stable permission codes stored in user roles — not translated labels. */
export const HR_TAB_MODULES: Record<string, string> = {
  dashboard: "hr.dashboard",
  employees: "hr.employees",
  departments: "hr.departments",
  positions: "hr.positions",
  "cost-centers": "hr.cost_centers",
  "pay-profiles": "hr.pay_profiles",
  "pay-rules": "hr.pay_rules",
  scheduling: "hr.scheduling",
  attendance: "hr.attendance",
  leave: "hr.leave",
  holidays: "hr.holidays",
  "payroll-periods": "hr.payroll_periods",
  "payroll-runs": "hr.payroll_runs",
  adjustments: "hr.adjustments",
  documents: "hr.documents",
  performance: "hr.performance",
};

export const HrScreen = () => {
  const {t} = useTranslation("hr");
  const {t: tNav} = useTranslation("navigation");
  const {page} = useParams<{page: string}>();

  const pages = useMemo(() => filterPagesByBuildModule({
    dashboard: {component: <HrDashboard/>, title: t("tabs.dashboard")},
    attendance: {component: <HrAttendance/>, title: t("tabs.attendance")},
    scheduling: {component: <HrScheduling/>, title: t("tabs.scheduling")},
    employees: {component: <HrEmployees/>, title: t("tabs.employees")},
    departments: {component: <HrDepartments/>, title: t("tabs.departments")},
    positions: {component: <HrPositions/>, title: t("tabs.positions")},
    "cost-centers": {component: <HrCostCenters/>, title: t("tabs.costCenters")},
    "pay-profiles": {component: <HrPayProfiles/>, title: t("tabs.payProfiles")},
    "pay-rules": {component: <HrPayRules/>, title: t("tabs.payRules")},
    "payroll-periods": {component: <HrPayrollPeriods/>, title: t("tabs.payrollPeriods")},
    "payroll-runs": {component: <HrPayrollRuns/>, title: t("tabs.payrollRuns")},
    adjustments: {component: <HrAdjustments/>, title: t("tabs.adjustments")},
    leave: {component: <HrLeave/>, title: t("tabs.leave")},
    holidays: {component: <HrHolidays/>, title: t("tabs.holidays")},
    documents: {component: <HrDocuments/>, title: t("tabs.documents")},
    performance: {component: <HrPerformance/>, title: t("tabs.performance")},
  }, HR_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey];

  return (
    <>
      <DocumentTitle parts={[active?.title, tNav("sidebar.hr")]} />
      <div data-testid="hr-page">
        <div className="card">
          <CardPageTitle>{active?.title}</CardPageTitle>
          <div data-testid={`hr-panel-${selectedKey}`}>{active?.component}</div>
        </div>
      </div>
    </>
  );
};
