import { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { SpinnerGap, type Icon } from "@phosphor-icons/react";
import { Button as AriaButton, ButtonProps as BaseProps } from 'react-aria-components';

type Variant =
  | 'primary' | 'danger' | 'warning' | 'success' | 'custom' | 'gradient' | 'secondary' | string;

interface ButtonProps extends BaseProps {
  size?: "lg" | "xl" | "sm"
  active?: boolean;
  variant?: Variant
  iconButton?: boolean;
  flat?: boolean;
  icon?: Icon;
  rightIcon?: Icon;
  isLoading?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  onClick?: (event: any) => void;
  filled?: boolean;
}

export const Button = (props: ButtonProps) => {
  const { active, variant, size, iconButton, flat, icon: IconCmp, isLoading, disabled, children, filled, onClick, rightIcon: RightIcon, ...rest } = props;

  return (
    <AriaButton
      // SECURITY/a11y FIX: previously hard-coded `excludeFromTabOrder={true}`
      // on EVERY button, removing all primary buttons from keyboard tab
      // order. This was a serious keyboard accessibility regression — users
      // navigating with Tab couldn't reach any Button-based action.
      //
      // Now: buttons are tabbable by default. Callers that genuinely need to
      // exclude a button from tab order (e.g. decorative icon buttons) can
      // pass `excludeFromTabOrder` explicitly via {...rest}.
      {...rest}
      onPress={onClick}
      className={
        cn(
          'btn',
          variant && 'btn-' + variant,
          props.active ? 'active' : '',
          size && size,
          iconButton && 'btn-square',
          props.className && props.className,
          flat && 'btn-flat',
          filled && 'btn-filled'
        )
      }
      isDisabled={props.disabled || isLoading}
    >
      {IconCmp && (
        <span className={children === undefined ? '' : 'mr-2'}>
          <IconCmp />
        </span>
      )}
      {isLoading && (
        <SpinnerGap className={cn('animate-spin', children === undefined ? '' : 'mr-2')} />
      )}
      {children as ReactNode}
      {RightIcon && (
        <span className={children === undefined ? '' : 'ml-2'}>
          <RightIcon />
        </span>
      )}
    </AriaButton>
  );
};
