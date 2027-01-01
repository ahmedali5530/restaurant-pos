import {Children, Fragment, isValidElement, ReactNode} from "react";
import { cn } from "@/lib/utils.ts";
import { SpinnerGapIcon, type Icon } from "@phosphor-icons/react";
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

const childrenContainIcon = (node: ReactNode): boolean => {
  let found = false;
  Children.forEach(node, (child) => {
    if (found || !isValidElement(child)) return;
    if (child.type === "svg" || child.type === "img") {
      found = true;
      return;
    }
    if (child.type === Fragment) {
      found = childrenContainIcon((child.props as {children?: ReactNode}).children);
      return;
    }
    if (typeof child.type === "string") {
      found = childrenContainIcon((child.props as {children?: ReactNode}).children);
      return;
    }
    const nested = (child.props as {children?: ReactNode}).children;
    found = nested == null || nested === false;
  });
  return found;
};

const childrenHaveLabel = (node: ReactNode): boolean => {
  let found = false;
  Children.forEach(node, (child) => {
    if (found || child == null || typeof child === "boolean") return;
    if (typeof child === "string" || typeof child === "number") {
      found = String(child).trim().length > 0;
      return;
    }
    if (!isValidElement(child)) return;
    if (child.type === Fragment || typeof child.type === "string") {
      found = childrenHaveLabel((child.props as {children?: ReactNode}).children);
    }
  });
  return found;
};

const renderButtonLabel = (node: ReactNode, hideTextOnMobile: boolean): ReactNode => {
  return Children.map(node, (child) => {
    if (child == null || typeof child === "boolean") return child;
    if (typeof child === "string" || typeof child === "number") {
      return hideTextOnMobile
        ? <span className="max-sm:sr-only">{child}</span>
        : child;
    }
    if (!isValidElement(child)) return child;
    if (child.type === Fragment) {
      return <>{renderButtonLabel((child.props as {children?: ReactNode}).children, hideTextOnMobile)}</>;
    }
    return child;
  });
};

export const Button = (props: ButtonProps) => {
  const { active, variant, size, iconButton, flat, icon: IconCmp, isLoading, disabled, children, filled, onClick, rightIcon: RightIcon, ...rest } = props;
  const label = typeof children === "function" ? null : children as ReactNode;
  const hasIcon = Boolean(IconCmp || RightIcon) || childrenContainIcon(label);
  const hasLabel = childrenHaveLabel(label);
  const hideLabelOnMobile = hasIcon && hasLabel;
  const iconGap = hasLabel ? (hideLabelOnMobile ? 'sm:mr-2' : 'mr-2') : '';
  const rightIconGap = hasLabel ? (hideLabelOnMobile ? 'sm:ml-2' : 'ml-2') : '';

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
          filled && 'btn-filled',
          hideLabelOnMobile && 'max-sm:[&_.mr-2]:mr-0 max-sm:[&_.ml-2]:ml-0',
        )
      }
      isDisabled={props.disabled || isLoading}
    >
      {IconCmp && (
        <span className={iconGap}>
          <IconCmp />
        </span>
      )}
      {isLoading && (
        <SpinnerGapIcon className={cn('animate-spin', iconGap)} />
      )}
      {(typeof children === "function" ? children : renderButtonLabel(label, hideLabelOnMobile)) as ReactNode}
      {RightIcon && (
        <span className={rightIconGap}>
          <RightIcon />
        </span>
      )}
    </AriaButton>
  );
};
