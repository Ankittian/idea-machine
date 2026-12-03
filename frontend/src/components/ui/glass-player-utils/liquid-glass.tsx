import * as React from "react";
import { cn } from "@/lib/utils";

type Props = React.ComponentProps<"div"> & { variant?: "frosted" | "clear" };

/** Minimal frosted-glass surface exposing the CSS vars the Glass Player expects. */
export function LiquidGlass({ variant = "frosted", className, style, ...props }: Props) {
  return (
    <div
      className={cn(
        "relative border border-white/30 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.45),inset_0_1px_0_rgb(255_255_255/0.4)]",
        variant === "frosted"
          ? "bg-white/15 backdrop-blur-2xl backdrop-saturate-150"
          : "bg-white/5 backdrop-blur-md",
        className,
      )}
      style={
        {
          "--glass-foreground": "#fff",
          "--glass-highlight": "rgb(255 255 255 / 0.18)",
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
