import React from "react";

export function ExternalLink({
  href,
  rel,
  target = "_blank",
  children,
  ...rest
}: React.ComponentProps<"a">) {
  return (
    <a href={href} target={target} rel={rel ?? "noopener noreferrer"} {...rest}>
      {children}
    </a>
  );
}
