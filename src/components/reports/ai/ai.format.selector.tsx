import {useTranslation} from "react-i18next";
import {Button} from "@/components/common/input/button.tsx";
import type {AiReportFormat} from "@/lib/ai.report.storage.ts";
import { ChartLineIcon, ListBulletsIcon, MagicWandIcon, TableIcon } from "@phosphor-icons/react";
interface AiFormatSelectorProps {
  format: AiReportFormat;
  onChange: (format: AiReportFormat) => void;
  size?: "sm" | "md";
}

const FORMATS: {value: AiReportFormat; icon: typeof ListBulletsIcon; labelKey: string}[] = [
  {value: "list", icon: ListBulletsIcon, labelKey: "filters.list"},
  {value: "table", icon: TableIcon, labelKey: "filters.table"},
  {value: "chart", icon: ChartLineIcon, labelKey: "filters.chart"},
  {value: "analysis", icon: MagicWandIcon, labelKey: "filters.analysis"},
];

export const AiFormatSelector = ({format, onChange, size = "md"}: AiFormatSelectorProps) => {
  const {t} = useTranslation("reports");

  return (
    <div className="input-group">
      {FORMATS.map(({value, icon, labelKey}) => (
        <Button
          key={value}
          variant="primary"
          size={size === "sm" ? "sm" : undefined}
          icon={icon}
          active={format === value}
          filled={format === value}
          onClick={() => onChange(value)}
        >
          {t(labelKey)}
        </Button>
      ))}
    </div>
  );
};
