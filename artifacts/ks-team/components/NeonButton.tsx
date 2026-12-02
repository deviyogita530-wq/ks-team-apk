import React, { ReactNode } from "react";
import { Pressable, Text, StyleSheet, ViewStyle, ActivityIndicator } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import Colors from "@/constants/colors";

interface NeonButtonProps {
  onPress: () => void;
  children: string | ReactNode;
  color?: string;
  style?: ViewStyle;
  disabled?: boolean;
  loading?: boolean;
  variant?: "solid" | "outline" | "ghost";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function NeonButton({
  onPress,
  children,
  color = Colors.dark.neonCyan,
  style,
  disabled,
  loading,
  variant = "solid",
}: NeonButtonProps) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPressIn={() => { scale.value = withSpring(0.95); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        animStyle,
        styles.base,
        variant === "solid" && { backgroundColor: color + "20", borderColor: color },
        variant === "outline" && { backgroundColor: "transparent", borderColor: color },
        variant === "ghost" && { backgroundColor: "transparent", borderColor: "transparent" },
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : typeof children === "string" ? (
        <Text style={[styles.text, { color }]}>{children}</Text>
      ) : children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  text: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.4,
  },
});
