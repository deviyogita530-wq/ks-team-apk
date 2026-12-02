import React, { useState } from "react";
import { TextInput, View, Text, StyleSheet, TextInputProps } from "react-native";
import Colors from "@/constants/colors";

interface NeonInputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

import { ReactNode } from "react";

export function NeonInput({ label, error, icon, style, ...props }: NeonInputProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? Colors.dark.error
    : focused
    ? Colors.dark.neonCyan
    : Colors.dark.border;

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrapper, { borderColor }]}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <TextInput
          style={[styles.input, icon ? styles.inputWithIcon : undefined, style]}
          placeholderTextColor={Colors.dark.textMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: {
    color: Colors.dark.textSecondary,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    height: 52,
  },
  icon: { marginRight: 10 },
  input: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  inputWithIcon: { paddingLeft: 0 },
  error: {
    color: Colors.dark.error,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
