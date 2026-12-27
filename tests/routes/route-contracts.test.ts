import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { getAllRoutes } from "@/config/routes";

/**
 * Quét đệ quy tất cả các file page.tsx trong src/app/[locale]
 */
function getFileSystemPageRoutes(dir: string, baseDir: string = dir): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const routes: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      routes.push(...getFileSystemPageRoutes(fullPath, baseDir));
    } else if (entry.name === "page.tsx") {
      // Tính đường dẫn tương đối từ src/app/[locale]
      const relativePath = path.relative(baseDir, path.dirname(fullPath));

      // Loại bỏ Route Groups dạng (auth), (main)
      const cleanSegments = relativePath
        .split(path.sep)
        .filter((segment) => segment && !/^\(.*\)$/.test(segment));

      const normalizedRoute = cleanSegments.length === 0 ? "/" : `/${cleanSegments.join("/")}`;
      routes.push(normalizedRoute);
    }
  }

  return routes;
}

describe("2-Way Route Contract Integrity (CI Guard)", () => {
  const appLocaleDir = path.resolve(process.cwd(), "src/app/[locale]");
  const fileSystemRoutes = getFileSystemPageRoutes(appLocaleDir);
  const registeredRoutes = getAllRoutes().map((r) => r.path);

  it("mọi route được định nghĩa trong APP_ROUTES phải tồn tại page.tsx tương ứng trên filesystem", () => {
    const missingPages = registeredRoutes.filter(
      (registeredPath) => !fileSystemRoutes.includes(registeredPath),
    );

    expect(
      missingPages,
      `Các route sau đã khai báo trong Registry nhưng THIẾU file page.tsx: ${missingPages.join(", ")}`,
    ).toEqual([]);
  });

  it("mọi page.tsx trong src/app/[locale] phải được đăng ký trong APP_ROUTES Registry", () => {
    const unregisteredPages = fileSystemRoutes.filter(
      (fsPath) => !registeredRoutes.includes(fsPath),
    );

    expect(
      unregisteredPages,
      `Các trang sau tồn tại trên filesystem nhưng CHƯA ĐƯỢC ĐĂNG KÝ trong APP_ROUTES: ${unregisteredPages.join(", ")}`,
    ).toEqual([]);
  });

  it("số lượng route trong Registry và số lượng trang trên Filesystem phải khớp 100%", () => {
    expect(registeredRoutes.length).toBe(fileSystemRoutes.length);
  });
});
