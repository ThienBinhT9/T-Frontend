import { describe, it, expect } from "vitest";
import { cn } from "@/components/ui/utils";

describe("UI Utils - cn helper", () => {
  it("should merge simple class names", () => {
    expect(cn("px-2", "py-1")).toBe("px-2 py-1");
  });

  it("should handle conditional and falsy classes", () => {
    const isHidden = false;
    const isVisible = true;
    expect(cn("base-class", isHidden && "hidden", isVisible && "block", null, undefined)).toBe(
      "base-class block",
    );
  });

  it("should resolve Tailwind class conflicts with last one winning", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("bg-red-500", "bg-primary")).toBe("bg-primary");
  });
});
