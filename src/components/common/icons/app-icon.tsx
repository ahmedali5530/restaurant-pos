import type { Icon, IconProps } from "@phosphor-icons/react";

/** Renders a Phosphor icon component chosen at runtime. */
export function AppIcon({icon: IconCmp, ...props}: IconProps & {icon: Icon}) {
  return <IconCmp {...props} />;
}
