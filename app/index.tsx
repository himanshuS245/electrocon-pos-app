import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSelector } from "react-redux";
import { RootState } from "@store";
import { ROUTES } from "@constants/route-constants";

export default function Index() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (!isLoading) {
      if (isLoggedIn) {
        router.replace(ROUTES.MAIN.DASHBOARD as any);
      } else {
        router.replace(ROUTES.AUTH.LOGIN as any);
      }
    }
  }, [isLoggedIn, isLoading]);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#1ba09b" />
    </View>
  );
}
