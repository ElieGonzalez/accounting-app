"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export interface SwitchProps
  extends Omit<SwitchPrimitive.Root.Props, "onChange"> {
  onChange?: (checked: boolean) => void;
}

const Switch = React.forwardRef<HTMLElement, SwitchProps>(
  ({ className, checked, onCheckedChange, onChange, disabled, ...props }, ref) => {
    const handleCheckedChange = React.useCallback(
      (
        newChecked: boolean,
        eventDetails: SwitchPrimitive.Root.ChangeEventDetails
      ) => {
        onCheckedChange?.(newChecked, eventDetails);
        onChange?.(newChecked);
      },
      [onCheckedChange, onChange]
    );

    return (
      <SwitchPrimitive.Root
        ref={ref}
        data-slot="switch"
        checked={checked}
        onCheckedChange={handleCheckedChange}
        disabled={disabled}
        className={cn(
          "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-[checked]:bg-primary data-checked:bg-primary data-[unchecked]:bg-input data-unchecked:bg-input",
          className
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className={cn(
            "pointer-events-none block h-5 w-5 rounded-full bg-background shadow-xs ring-0 transition-transform data-[checked]:translate-x-5 data-checked:translate-x-5 data-[unchecked]:translate-x-0 data-unchecked:translate-x-0"
          )}
        />
      </SwitchPrimitive.Root>
    );
  }
);

Switch.displayName = "Switch";

export { Switch };
