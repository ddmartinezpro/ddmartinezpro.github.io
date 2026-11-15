/**
 * Production settings. The Ventas demo has no public backend yet (plan F7), so `ventasApiUrl` is null and the
 * demo runs in its in-browser demo mode. Set it to the deployed ASP.NET Core API (e.g. https://…/api) in F7.8.
 */
export const environment = {
  ventasApiUrl: null as string | null,
};
