import type {ReactNode} from "react";

export function CardPageTitle({children}: {children?: ReactNode}) {
  if (!children) return null;
  return (
    <h1
      data-testid="page-title"
      className="mb-4 text-lg font-semibold truncate"
    >
      {children}
    </h1>
  );
}
