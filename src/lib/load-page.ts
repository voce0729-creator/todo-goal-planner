/** Navigates with a full page load, so nothing rendered for the previous user stays in the router cache. */
export function loadPage(path: string): void {
  window.location.href = path;
}
