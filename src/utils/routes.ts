import { z } from "zod";
import { appConfig } from "@/config/app";
import { IRoute, IRouteDefinition, TAppHref, TBuildPathFn, TRouteAccess } from "@/types/routes";

export function extractLocaleAndPath(pathname: string) {
  const [, rawLocale, ...rest] = pathname.split("/");
  const isLocaleValid = (appConfig.locales as readonly string[]).includes(rawLocale);
  const locale = isLocaleValid ? rawLocale : appConfig.defaultLocale;

  const cleanSubPath = rest.filter(Boolean).join("/");
  const path = cleanSubPath ? `/${cleanSubPath}` : "/";

  return { locale, path };
}

export function defineRoute<
  TPath extends string,
  TSearchSchema extends z.ZodType | undefined = undefined,
>(def: IRouteDefinition<TPath, TSearchSchema>): IRoute<TPath, TSearchSchema> {
  const buildPath = ((args?: {
    hash?: string;
    params?: Record<string, string | number>;
    searchParams?: Record<string, unknown>;
  }) => {
    let resolvedPath: string = def.path;

    if (args?.params) {
      Object.entries(args.params).forEach(([key, value]) => {
        resolvedPath = resolvedPath.replace(`[${key}]`, encodeURIComponent(String(value)));
      });
    }

    if (args?.searchParams) {
      const search = new URLSearchParams();

      Object.entries(args.searchParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      });

      if (search.toString()) {
        resolvedPath += `?${search.toString()}`;
      }
    }

    if (args?.hash) {
      resolvedPath += `#${args.hash}`;
    }

    return resolvedPath as TAppHref;
  }) as TBuildPathFn<TPath, TSearchSchema>;

  return {
    path: def.path,
    access: def.access,
    buildPath,
  };
}

export function compileRouteMatchers(routes: readonly { path: string; access: TRouteAccess }[]) {
  const staticMap = new Map<string, { path: string; access: TRouteAccess }>();
  const dynamicRoutes: {
    route: { path: string; access: TRouteAccess };
    regex: RegExp;
    paramNames: string[];
    staticSegmentCount: number;
  }[] = [];

  for (const route of routes) {
    if (!route.path.includes("[")) {
      staticMap.set(route.path, route);
    } else {
      const paramNames: string[] = [];
      const segments = route.path.split("/").filter(Boolean);
      let staticSegmentCount = 0;

      const regexPattern = segments
        .map((segment) => {
          if (segment.startsWith("[") && segment.endsWith("]")) {
            paramNames.push(segment.slice(1, -1));
            return "([^/]+)";
          }
          staticSegmentCount++;
          return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("/");

      dynamicRoutes.push({
        route,
        regex: new RegExp(`^/${regexPattern}$`),
        paramNames,
        staticSegmentCount,
      });
    }
  }

  dynamicRoutes.sort((a, b) => {
    if (b.staticSegmentCount !== a.staticSegmentCount) {
      return b.staticSegmentCount - a.staticSegmentCount;
    }
    if (a.paramNames.length !== b.paramNames.length) {
      return a.paramNames.length - b.paramNames.length;
    }
    return b.route.path.length - a.route.path.length;
  });

  return {
    findMatchingRoute(pathname: string) {
      const staticRoute = staticMap.get(pathname);
      if (staticRoute) {
        return { ...staticRoute, params: {} };
      }

      for (const item of dynamicRoutes) {
        const match = item.regex.exec(pathname);
        if (match) {
          const params: Record<string, string> = {};
          item.paramNames.forEach((name, idx) => {
            params[name] = decodeURIComponent(match[idx + 1]);
          });
          return { ...item.route, params };
        }
      }

      return undefined;
    },
  };
}
