import { Href, router } from "expo-router";

/** Pop to the previous screen, or replace if this is the first route. */
export function goBack(fallback: Href = "/") {
  if (router.canGoBack?.()) {
    router.back();
    return;
  }
  router.replace(fallback);
}

export function sessionsHref(tab?: string): Href {
  if (tab) {
    return { pathname: "/sessions", params: { tab } };
  }
  return "/sessions";
}
