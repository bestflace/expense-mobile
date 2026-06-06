import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

export default function TypingDots({ color = "#94A3B8" }: { color?: string }) {
  const a = useRef(new Animated.Value(0.25)).current;
  const b = useRef(new Animated.Value(0.25)).current;
  const c = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const pulse = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, {
            toValue: 1,
            duration: 260,
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0.25,
            duration: 260,
            useNativeDriver: true,
          }),
        ]),
      );

    const A = pulse(a, 0);
    const B = pulse(b, 130);
    const C = pulse(c, 260);

    A.start();
    B.start();
    C.start();

    return () => {
      A.stop();
      B.stop();
      C.stop();
    };
  }, [a, b, c]);

  const dotStyle = (value: Animated.Value) => ({
    opacity: value,
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0.25, 1],
          outputRange: [0, -4],
        }),
      },
    ],
  });

  return (
    <View style={styles.row}>
      <Animated.View
        style={[styles.dot, { backgroundColor: color }, dotStyle(a)]}
      />
      <Animated.View
        style={[styles.dot, { backgroundColor: color }, dotStyle(b)]}
      />
      <Animated.View
        style={[styles.dot, { backgroundColor: color }, dotStyle(c)]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
});
