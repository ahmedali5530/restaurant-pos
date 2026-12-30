import { Dialog, OverlayArrow, Popover as BasePopover, PopoverProps } from 'react-aria-components';
import React from "react";

interface MyPopoverProps extends Omit<PopoverProps, 'children'> {
  children: React.ReactNode;
}

export function Popover({ children, ...props }: MyPopoverProps) {
  return (
    <BasePopover
      {...props}
      className="overlay-popover placement-bottom:mt-2 placement-top:mb-2 group rounded-lg shadow-xl border border-border bg-surface-elevated"
    >
      <OverlayArrow>
        <svg
          viewBox="0 0 12 12"
          className="block fill-[rgb(var(--surface-elevated))] group-placement-bottom:rotate-180 w-4 h-4"
        >
          <path d="M0 0L6 6L12 0"/>
        </svg>
      </OverlayArrow>
      <Dialog className="p-2 outline-none text-foreground">
        {children}
      </Dialog>
    </BasePopover>
  );
}
