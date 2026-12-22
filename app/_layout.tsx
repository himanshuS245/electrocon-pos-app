import "@i18n"; // Initialize i18n
import { persistor, store, RootState } from "@store";
import { createAppTheme } from "@theme/theme";
import { Stack } from "expo-router";
import { useMemo } from "react";
import { PaperProvider } from "react-native-paper";
import { Provider as ReduxProvider, useSelector } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import Toast from 'react-native-toast-message';
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Loader from "@/src/components/Loader";

function AppShell() {
  const selectedTheme = useSelector((state: RootState) => state.themeConfig.selectedTheme);
  const fontSize = useSelector((state: RootState) => state.themeConfig.fontSize);
  const paperTheme = useMemo(() => createAppTheme(selectedTheme, fontSize), [selectedTheme, fontSize]);

  return (
    <PaperProvider theme={paperTheme}>
      <Stack screenOptions={{ headerShown: false }} />
      <Toast position="bottom" bottomOffset={50} />
      <Loader />
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ReduxProvider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <AppShell />
        </PersistGate>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}
