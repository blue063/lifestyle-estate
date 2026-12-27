"use client";
import * as Primitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

export const Popover = Primitive.Root;
export const PopoverTrigger = Primitive.Trigger;
export function PopoverContent({className, align = "start", sideOffset = 8, ...props}) {
  return <Primitive.Portal>
    <Primitive.Content data-slot="popover-content" align={align} sideOffset={sideOffset}
      collisionPadding={12} className={cn("picker-surface", className)} {...props}/>
  </Primitive.Portal>;
}
