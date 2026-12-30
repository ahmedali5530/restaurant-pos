import {useTranslation} from "react-i18next";
import {REPORTS_CUSTOMER_ANALYTICS} from "@/routes/posr.ts";
import {DateRange} from "@/components/reports/filters/date.range.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {BranchScopeFilter} from "@/components/reports/filters/branch.scope.filter.tsx";
import {Input} from "@/components/common/input/input.tsx";

export const CustomerAnalyticsFilter = () => {
  const {t} = useTranslation("reports");
  return (
    <form
      action={REPORTS_CUSTOMER_ANALYTICS}
      className="flex flex-col gap-3 items-start"
      target="_blank"
    >
      <DateRange isRequired label={t("filters.selectRange")} />
      <BranchScopeFilter />
      <div className="w-full">
        <Input
          name="q"
          label={t("filters.customerSearch")}
          placeholder={t("filters.customerSearchPlaceholder")}
        />
      </div>
      <Button variant="primary" filled type="submit">
        {t("filters.generate")}
      </Button>
    </form>
  );
};
