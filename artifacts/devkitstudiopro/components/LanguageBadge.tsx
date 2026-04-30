import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { LANGUAGES, type LanguageId } from "@/lib/languages";

const ACCENTS: Record<LanguageId, string> = {
  python: "#3572A5",
  java: "#b07219",
  javascript: "#f1e05a",
  css: "#563d7c",
  shell: "#89e051",
  j2me: "#cc8400",
  c: "#555555",
  ruby: "#701516",
};

export function LanguageBadge({ language }: { language: LanguageId }) {
  const colors = useColors();
  const accent = ACCENTS[language];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.secondary, borderColor: colors.border },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: accent }]} />
      <Text style={[styles.label, { color: colors.foreground }]}>
        {LANGUAGES[language].name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
});
