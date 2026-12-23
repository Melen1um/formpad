import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * A borderless textarea that grows with its content, for document-style editing.
 * An invisible copy of the text sits in the same grid cell and gives the cell its height,
 * so the size is right in the server-rendered page and nothing moves when scripts load.
 * The bottom padding makes room for the tails of letters like "g" when lines are set tight.
 */
export const AutoTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }
>(function AutoTextarea({ className, value, placeholder, ...props }, ref) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)]", className)}>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        className="col-start-1 row-start-1 block h-full w-full resize-none overflow-hidden bg-transparent p-0 pb-[0.1em] outline-none placeholder:text-faint"
        {...props}
      />
      <div aria-hidden="true" className="invisible col-start-1 row-start-1 pb-[0.1em] break-words whitespace-pre-wrap">
        {value || placeholder}
        {/* Keeps the height of a last line that is still empty. */}
        {"\u200b"}
      </div>
    </div>
  );
});
