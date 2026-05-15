import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Tabs } from "expo-router";
import {
  BarChart2,
  Home,
  MessageCircle,
  User,
  Sparkles, // Using Sparkles for Instant Calm
} from "lucide-react-native";

const ACTIVE_COLOR = "#7B9AE8";
const INACTIVE_COLOR = "#94A3B8";
const INDICATOR_COLOR = "#7B9AE8";

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const color = focused ? ACTIVE_COLOR : INACTIVE_COLOR;
  const size = 22;

  switch (name) {
    case "home":
      return <Home color={color} size={size} />;
    case "insights":
      return <BarChart2 color={color} size={size} />;
    case "instantcalm":
      return <Sparkles color={color} size={size} />;
    case "chatbot":
      return <MessageCircle color={color} size={size} />;
    case "profile":
      return <User color={color} size={size} />;
    default:
      return <Home color={color} size={size} />;
  }
}

function AnimatedTabBar(props: any) {
  const { state, descriptors, navigation } = props;
  const { index, routes } = state;
  const tabCount = routes.length;

  const [barWidth, setBarWidth] = useState(0);
  const translateX = useSharedValue(0);

  const indicatorWidth = useMemo(() => {
    if (!barWidth || tabCount === 0) return 0;
    return barWidth / tabCount;
  }, [barWidth, tabCount]);

  useEffect(() => {
    if (!indicatorWidth) return;
    translateX.value = withTiming(index * indicatorWidth, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [index, indicatorWidth, translateX]);

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    width: indicatorWidth,
  }));

  const onPress = useCallback(
    (routeName: string, routeKey: string, routeIndex: number) => {
      const isFocused = routeIndex === index;
      const event = navigation.emit({
        type: "tabPress",
        target: routeKey,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(routeName);
      }
    },
    [index, navigation]
  );

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 85,
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        flexDirection: "row",
        alignItems: "flex-start",
        paddingHorizontal: 8,
      }}
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            height: 3,
            backgroundColor: INDICATOR_COLOR,
          },
          animatedIndicatorStyle,
        ]}
      />

      {routes.map((route: any, routeIndex: number) => {
        const focused = routeIndex === index;
        const title = descriptors[route.key]?.options?.title ?? route.name;

        return (
          <TouchableOpacity
            key={route.key}
            style={{ flex: 1, alignItems: "center" }}
            onPress={() => onPress(route.name, route.key, routeIndex)}
          >
            <View style={{ marginTop: 14 }}>
              <TabIcon name={route.name} focused={focused} />
            </View>
            <Text
              style={{
                marginTop: 6,
                fontSize: 11,
                fontWeight: focused ? "700" : "600",
                color: focused ? ACTIVE_COLOR : INACTIVE_COLOR,
              }}
            >
              {title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <AnimatedTabBar {...props} />}
    >
      <Tabs.Screen
        name="home"
        options={{ title: "Home" }}
      />
      <Tabs.Screen
        name="insights"
        options={{ title: "Insights" }}
      />
      <Tabs.Screen
        name="instantcalm"
        options={{ title: "Instant Calm" }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{ title: "Chatbot" }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Account" }}
      />
    </Tabs>
  );
}