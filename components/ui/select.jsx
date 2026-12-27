"use client";
import * as Primitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export const Select = Primitive.Root;
export const SelectValue = Primitive.Value;
export function SelectTrigger({children, className, ...props}) {
  return <Primitive.Trigger data-slot="select-trigger" className={cn("picker-trigger", className)} {...props}>
    {children}<Primitive.Icon asChild><ChevronDown size={15}/></Primitive.Icon>
  </Primitive.Trigger>;
}
export function SelectContent({children, ...props}) {
  return <Primitive.Portal><Primitive.Content position="popper" align="start" sideOffset={8}
    collisionPadding={12} data-slot="select-content" className="picker-surface option-list" {...props}>
    <Primitive.ScrollUpButton className="option-scroll"><ChevronUp size={15}/></Primitive.ScrollUpButton>
    <Primitive.Viewport className="option-viewport">{children}</Primitive.Viewport>
    <Primitive.ScrollDownButton className="option-scroll"><ChevronDown size={15}/></Primitive.ScrollDownButton>
  </Primitive.Content></Primitive.Portal>;
}
export function SelectItem({children, ...props}) {
  return <Primitive.Item data-slot="select-item" className="picker-option" {...props}>
    <Primitive.ItemText>{children}</Primitive.ItemText>
    <Primitive.ItemIndicator data-slot="option-check"><Check size={15}/></Primitive.ItemIndicator>
  </Primitive.Item>;
}
