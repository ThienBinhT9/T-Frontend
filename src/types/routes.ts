import { z } from "zod";

export type TAppHref = string & { readonly __brand: unique symbol };

export type TRouteAccess = "public" | "guest" | "private";

export type TExtractParams<TPath extends string> =
  TPath extends `${string}[${infer Param}]${infer Rest}`
    ? { [K in Param]: string | number } & TExtractParams<Rest>
    : // eslint-disable-next-line @typescript-eslint/no-empty-object-type
      {};

export interface IRouteDefinition<
  TPath extends string,
  TSearchSchema extends z.ZodType | undefined = undefined,
> {
  path: TPath;
  access: TRouteAccess;
  searchParams?: TSearchSchema;
}

export type TBuildPathFn<
  TPath extends string,
  TSearchSchema extends z.ZodType | undefined = undefined,
> = TPath extends `${string}[${string}]${string}`
  ? (args: {
      params: TExtractParams<TPath>;
      hash?: string;
      searchParams?: TSearchSchema extends z.ZodType ? z.input<TSearchSchema> : undefined;
    }) => TAppHref
  : (args?: {
      params?: never;
      hash?: string;
      searchParams?: TSearchSchema extends z.ZodType ? z.input<TSearchSchema> : undefined;
    }) => TAppHref;

export interface IRoute<
  TPath extends string,
  TSearchSchema extends z.ZodType | undefined = undefined,
> {
  path: TPath;
  access: TRouteAccess;
  buildPath: TBuildPathFn<TPath, TSearchSchema>;
}
