import {HTMLAttributes} from "react";
import {cn} from "@/lib/utils.ts";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  dense?: boolean;
  nested?: boolean;
};

export function Card({className, dense, nested, ...props}: CardProps) {
  return (
    <div
      className={cn(nested ? "card-nested" : dense ? "card-dense" : "card", className)}
      {...props}
    />
  );
}
