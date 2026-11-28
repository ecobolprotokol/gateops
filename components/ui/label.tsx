import * as React from "react";
import { cn } from "@/lib/utils";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => {
    return (
      <label
        className={cn("text-label-sm font-medium text-text-secondary mb-1.5 block", className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Label.displayName = "Label";

export { Label };