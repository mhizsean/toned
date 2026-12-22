import { router } from "expo-router";
import GetStartedTour from "../components/GetStartedTour";
import type { GetStartedTourRoute } from "../content/getStartedTour";
import { markGetStartedTourSeen } from "../utils/getStartedTour";

export default function GetStartedScreen() {
  const finish = (route?: GetStartedTourRoute) => {
    void markGetStartedTourSeen();
    if (route) {
      router.replace(route);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/settings");
  };

  return <GetStartedTour finishLabel="DONE" onFinish={finish} />;
}
