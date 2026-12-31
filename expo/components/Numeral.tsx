import { Text, type TextProps } from "react-native";

import { numeral } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface NumeralProps extends TextProps {
  size: number;
  className?: string;
}

/** A chart position or a score, in the condensed chart face with figures that hold their width. */
export function Numeral({ size, className, style, ...props }: NumeralProps) {
  return (
    <Text
      className={cn("text-foreground", className)}
      style={[
        { fontFamily: numeral, fontSize: size, lineHeight: Math.round(size * 1.2), fontVariant: ["tabular-nums"] },
        style,
      ]}
      {...props}
    />
  );
}
