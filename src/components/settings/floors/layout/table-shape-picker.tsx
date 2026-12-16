import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faCircle, faSquare, faSquareFull} from "@fortawesome/free-solid-svg-icons";
import {IconTooltipButton} from "@/components/common/input/icon.tooltip.button.tsx";
import {useTranslation} from "react-i18next";
import {
  normalizeTableShape,
  TABLE_SHAPE_TOKENS,
  type TableShapeToken,
} from "@/components/settings/floors/layout/table-shape.ts";

const SHAPE_LABEL_KEYS: Record<TableShapeToken, string> = {
  square: "forms.roundnessSquare",
  rounded: "forms.roundnessRounded",
  circle: "forms.roundnessCircle",
  pill: "forms.roundnessPill",
  oval: "forms.roundnessOval",
  diamond: "forms.roundnessDiamond",
  hexagon: "forms.roundnessHexagon",
};

function ShapeGlyph({shape}: {shape: TableShapeToken}) {
  if (shape === "square") return <FontAwesomeIcon icon={faSquareFull} />;
  if (shape === "rounded") return <FontAwesomeIcon icon={faSquare} />;
  if (shape === "circle") return <FontAwesomeIcon icon={faCircle} />;
  if (shape === "pill") {
    return (
      <span
        className="inline-block w-5 h-3 border-2 border-current rounded-full"
        aria-hidden
      />
    );
  }
  if (shape === "oval") {
    return (
      <span
        className="inline-block w-5 h-3 border-2 border-current"
        style={{borderRadius: "50%"}}
        aria-hidden
      />
    );
  }
  if (shape === "diamond") {
    return (
      <span
        className="inline-block w-3 h-3 border-2 border-current rotate-45"
        aria-hidden
      />
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="fill-none stroke-current stroke-2">
      <polygon points="7,2 17,2 22,12 17,22 7,22 2,12" />
    </svg>
  );
}

export function TableShapePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (shape: TableShapeToken) => void;
}) {
  const {t} = useTranslation(["admin"]);
  const active = normalizeTableShape(value);

  return (
    <div className="flex flex-wrap gap-2">
      {TABLE_SHAPE_TOKENS.map((shape) => (
        <IconTooltipButton
          key={shape}
          label={t(SHAPE_LABEL_KEYS[shape], {defaultValue: shape})}
          variant="primary"
          flat
          active={active === shape}
          onClick={() => onChange(shape)}
        >
          <ShapeGlyph shape={shape} />
        </IconTooltipButton>
      ))}
    </div>
  );
}
