import "react-native-gesture-handler";
import React, { useEffect, useMemo, useState } from "react";
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Text, View, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import SetupProfileScreen from "./src/screens/SetupProfileScreen";
import SetupBudgetScreen from "./src/screens/SetupBudgetScreen";
import MainTabs from "./src/app/MainTabs";
import Toast from "react-native-toast-message";
import { toastConfig } from "./src/components/toastConfig";
import { TOKEN_KEY } from "./src/services/api";
import {
  useFonts,
  Faustina_400Regular,
  Faustina_500Medium,
  Faustina_600SemiBold,
  Faustina_700Bold,
} from "@expo-google-fonts/faustina";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import AuthNavigator from "./src/app/AuthNavigator";
import { STORAGE_KEYS } from "./src/constants/storage";
import AddTransactionScreen from "./src/screens/transactions/AddTransactionScreen";
import EditTransactionScreen from "./src/screens/transactions/EditTransactionScreen";
import AddCategoryScreen from "./src/screens/categories/AddCategoryScreen";
import EditCategoryScreen from "./src/screens/categories/EditCategoryScreen";
import AddSubCategoryScreen from "./src/screens/categories/AddSubCategoryScreen";
import * as Notifications from "expo-notifications";
import { ThemeProvider } from "./src/theme/ThemeContext";
type RootStackParamList = {
  Onboarding: undefined;
  Auth: undefined;
  SetupProfile: { fullName?: string; email?: string } | undefined;
  SetupBudget: undefined;
  Main: undefined;
  AddTransaction: undefined;
  EditTransaction: { tx: any };
  AddCategory:
    | {
        mode?: "parent" | "child";
        type?: "income" | "expense";
        parentId?: number | string | null;
        parentName?: string;
      }
    | undefined;
  EditCategory: { category: any };
  AddSubCategory: {
    parentId: any;
    parentName: string;
    type: "income" | "expense";
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // cái này extra cũng không sao
    shouldShowAlert: true,

    shouldPlaySound: true,
    shouldSetBadge: false,

    // 2 field mà TS đang đòi
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function App() {
  const scheme = useColorScheme();

  const [fontsLoaded] = useFonts({
    Faustina_400Regular,
    Faustina_500Medium,
    Faustina_600SemiBold,
    Faustina_700Bold,
  });

  // app đang boot & route đầu tiên
  const [booting, setBooting] = useState(true);
  const [initialRoute, setInitialRoute] =
    useState<keyof RootStackParamList>("Onboarding");

  useEffect(() => {
    (async () => {
      try {
        const [onboardingFlag, token] = await Promise.all([
          SecureStore.getItemAsync(STORAGE_KEYS.onboardingDone),
          SecureStore.getItemAsync(TOKEN_KEY),
        ]);

        const hasOnboarded = onboardingFlag === "1";

        if (!hasOnboarded) {
          setInitialRoute("Onboarding");
        } else if (token) {
          setInitialRoute("Main");
        } else {
          setInitialRoute("Auth");
        }
      } catch (e) {
        setInitialRoute("Auth");
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== "granted") {
          console.log("Không được cấp quyền notification");
        }
      } catch (e) {
        console.log("Notification permission error:", e);
      }
    })();
  }, []);
  const navTheme = useMemo(
    () => (scheme === "dark" ? DarkTheme : DefaultTheme),
    [scheme]
  );

  if (!fontsLoaded || booting) return null;

  return (
    <>
      <ThemeProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style={scheme === "dark" ? "light" : "dark"} />
          <Stack.Navigator
            screenOptions={{ headerShown: false }}
            initialRouteName={initialRoute}
          >
            {/* Luôn đăng ký Onboarding */}
            <Stack.Screen
              name="Onboarding"
              component={OnboardingScreen}
              options={{ animation: "fade" }}
            />
            {/* Luôn đăng ký Auth */}
            <Stack.Screen
              name="Auth"
              component={AuthNavigator}
              options={{ animation: "fade" }}
            />
            <Stack.Screen name="SetupProfile" component={SetupProfileScreen} />
            <Stack.Screen name="SetupBudget" component={SetupBudgetScreen} />
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="AddTransaction"
              component={AddTransactionScreen}
            />
            <Stack.Screen
              name="EditTransaction"
              component={EditTransactionScreen}
            />
            <Stack.Screen name="AddCategory" component={AddCategoryScreen} />
            <Stack.Screen name="EditCategory" component={EditCategoryScreen} />
            <Stack.Screen
              name="AddSubCategory"
              component={AddSubCategoryScreen}
            />
          </Stack.Navigator>
        </NavigationContainer>
        <Toast
          config={toastConfig}
          position="top"
          topOffset={50}
          visibilityTime={1600}
        />
      </ThemeProvider>
    </>
  );
}

export { STORAGE_KEYS };
