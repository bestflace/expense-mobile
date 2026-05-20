import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigatorScreenParams } from "@react-navigation/native";

import HomeStack from "./HomeStack";
import CategoryStack from "./CategoryStack";
import ReportStack from "./ReportStack";
import SettingsStack, { SettingsStackParamList } from "./SettingsStack";
import ChatbotOverlay from "../components/chatbot/ChatbotOverlay";
import GroupStack from "./GroupStack";
import { useTheme } from "../theme/ThemeContext";

export type MainTabParamList = {
  HomeTab: undefined;
  CategoryTab: undefined;
  GroupTab: undefined;
  ReportTab: undefined;
  SettingsTab: NavigatorScreenParams<SettingsStackParamList> | undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

// ✅ Icon component dùng Ionicons
function TabIcon({
  focused,
  name,
  isDark,
}: {
  focused: boolean;
  name: React.ComponentProps<typeof Ionicons>["name"];
  isDark: boolean;
}) {
  const activeColor = isDark ? "#34D399" : "#16A34A"; // xanh chủ đạo
  const inactiveColor = isDark ? "#E5E7EB" : "#94A3B8";

  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: focused ? 1.08 : 1 }],
      }}
    >
      <Ionicons
        name={name}
        size={24}
        color={focused ? activeColor : inactiveColor}
      />
      {focused && (
        <View
          style={{
            marginTop: 3,
            width: 6,
            height: 3,
            borderRadius: 999,
            backgroundColor: activeColor,
          }}
        />
      )}
    </View>
  );
}

export default function MainTabs() {
  const { mode } = useTheme();
  const isDark = mode === "dark";

  return (
    <ChatbotOverlay>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: false,
          tabBarStyle: {
            height: 62,
            paddingTop: 10,
            paddingBottom: 12,
            backgroundColor: isDark ? "#020617" : "#FFFFFF",
            borderTopColor: isDark
              ? "rgba(148,163,184,0.35)"
              : "rgba(15,23,42,0.08)",
          },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStack}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon
                focused={focused}
                isDark={isDark}
                name={focused ? "home" : "home-outline"}
              />
            ),
          }}
        />

        <Tab.Screen
          name="CategoryTab"
          component={CategoryStack}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon
                focused={focused}
                isDark={isDark}
                name={focused ? "folder" : "folder-outline"}
              />
            ),
          }}
        />
        <Tab.Screen
          name="GroupTab"
          component={GroupStack}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon
                focused={focused}
                isDark={isDark}
                name={focused ? "people" : "people-outline"}
              />
            ),
          }}
        />
        <Tab.Screen
          name="ReportTab"
          component={ReportStack}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon
                focused={focused}
                isDark={isDark}
                name={focused ? "pie-chart" : "pie-chart-outline"}
              />
            ),
          }}
        />

        <Tab.Screen
          name="SettingsTab"
          component={SettingsStack}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon
                focused={focused}
                isDark={isDark}
                name={focused ? "settings" : "settings-outline"}
              />
            ),
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              navigation.navigate("SettingsTab", {
                screen: "Settings",
              });
            },
          })}
        />
      </Tab.Navigator>
    </ChatbotOverlay>
  );
}
