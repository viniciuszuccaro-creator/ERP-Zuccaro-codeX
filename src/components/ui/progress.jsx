
import * as React from "react"
import { cn } from "@/lib/utils"

/** @type {React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & {value?: number} & React.RefAttributes<HTMLDivElement>>} */
const Progress = React.forwardRef(({ className, value, ...props }, ref) => {
  const numeric = Number(value);
  const safeValue = Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;
  return (
  <div
    ref={ref}
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(safeValue)}
    className={cn(
      "relative h-4 w-full overflow-hidden rounded-full bg-slate-200",
      className
    )}
    {...props}
  >
    <div
      className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300"
      style={{ width: `${safeValue}%` }}
      aria-hidden
    />
  </div>
  );
})
Progress.displayName = "Progress"

export { Progress }
