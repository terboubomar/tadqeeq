const PERIOD_ROUTES = new Set(["/dashboard", "/invoice-check", "/charges", "/promotions", "/exceptions", "/branches", "/journal", "/daily", "/breakdown", "/history", "/trends", "/ai", "/ask"]);

/** Recovery must not prevent clients from uploading files or opening settings. */
export function periodErrorBlocksRoute(pathname: string): boolean {
  return PERIOD_ROUTES.has(pathname);
}

/** Keep an unavailable request distinct from a successfully loaded empty workspace. */
export function periodViewState({
  hasSelected,
  isLoading,
  hasError,
}: {
  hasSelected: boolean;
  isLoading: boolean;
  hasError: boolean;
}): "ready" | "loading" | "error" | "empty" {
  if (hasSelected) return "ready";
  if (isLoading) return "loading";
  if (hasError) return "error";
  return "empty";
}