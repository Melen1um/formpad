import { FontAwesomeIcon, type FontAwesomeIconProps } from "@fortawesome/react-fontawesome";
import { cn } from "@/lib/cn";

/** Font Awesome solid icon, decorative by default. Give it a `title` when it carries meaning. */
export function Icon({ className, ...props }: FontAwesomeIconProps) {
  return (
    <FontAwesomeIcon
      aria-hidden={props.title ? undefined : true}
      className={cn("shrink-0", className)}
      fixedWidth
      {...props}
    />
  );
}
