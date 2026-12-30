import {useTranslation} from "react-i18next";
import {Button} from "@/components/common/input/button.tsx";
import type {AiReportFormat} from "@/lib/ai.report.storage.ts";
import { ChartLine, ListBullets, MagicWand, Table } from "@phosphor-icons/react";
interface AiFormatSelectorProps {
  format: AiReportFormat;
  onChange: (format: AiReportFormat) => void;
  size?: "sm" | "md";
}

const FORMATS: {value: AiReportFormat; icon: typeof ListBullets; labelKey: string}[] = [
  {value: "list", icon: ListBullets, labelKey: "filters.list"},
  {value: "table", icon: Table, labelKey: "filters.table"},
  {value: "chart", icon: ChartLine, labelKey: "filters.chart"},
  {value: "analysis", icon: MagicWand, labelKey: "filters.analysis"},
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
