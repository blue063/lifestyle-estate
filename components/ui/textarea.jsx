import { cn } from "@/lib/utils";

export function Textarea({className, ...props}) {
  return <textarea data-slot="textarea" className={cn("estate-textarea", className)} {...props}/>;
}
