import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface CodeEditorProps {
  value: string;
  onChangeText: (next: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export function CodeEditor({
  value,
  onChangeText,
  placeholder,
  editable = true,
}: CodeEditorProps) {
  const colors = useColors();
  const lineCount = useMemo(() => Math.max(value.split("\n").length, 1), [value]);
  const lineNumbers = useMemo(
    () =>
      Array.from({ length: lineCount }, (_, i) => (i + 1).toString()).join("\n"),
    [lineCount],
  );

  return (
    <View style={[styles.wrap, { backgroundColor: colors.terminal, borderColor: colors.border }]}>
      <ScrollView
        horizontal
        contentContainerStyle={styles.hScrollContent}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.row}>
          <View
            style={[
              styles.gutter,
              { borderRightColor: colors.border, backgroundColor: colors.card },
            ]}
          >
            <Text
              style={[styles.gutterText, { color: colors.mutedForeground }]}
              selectable={false}
            >
              {lineNumbers}
            </Text>
          </View>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            multiline
            scrollEnabled={false}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            editable={editable}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  hScrollContent: {
    flexGrow: 1,
    minWidth: "100%",
  },
  row: {
    flexDirection: "row",
    minWidth: "100%",
    flexGrow: 1,
  },
  gutter: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRightWidth: 1,
    minWidth: 44,
    alignItems: "flex-end",
  },
  gutterText: {
    fontFamily: "Menlo",
    fontSize: 13,
    lineHeight: 20,
  },
  input: {
    flex: 1,
    minHeight: 400,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontFamily: "Menlo",
    fontSize: 14,
    lineHeight: 20,
  },
});
