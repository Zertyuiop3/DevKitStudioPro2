import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageBadge } from "@/components/LanguageBadge";
import { useFiles, type CodeFile } from "@/contexts/FilesContext";
import { useColors } from "@/hooks/useColors";
import { LANGUAGES } from "@/lib/languages";

function formatTime(ts: number) {
  const d = new Date(ts);
  return d.toLocaleString();
}

export default function FilesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { files, setActiveFileId, deleteFile } = useFiles();
  const [filter, setFilter] = useState("");
  const headerPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.name.toLowerCase().includes(q) || LANGUAGES[f.language].name.toLowerCase().includes(q),
    );
  }, [files, filter]);

  const open = (f: CodeFile) => {
    setActiveFileId(f.id);
    router.push("/(tabs)");
  };

  const remove = (f: CodeFile) => {
    Alert.alert("Delete file?", `“${f.name}” will be removed.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteFile(f.id) },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: headerPad }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Files</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Stored locally on this device
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.search,
            {
              backgroundColor: colors.input,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Search files…"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(f) => f.id}
        scrollEnabled={filtered.length > 0}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="folder" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No files yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Open the Code tab and tap + to create your first one.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => open(item)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={styles.rowMain}>
              <View style={styles.rowTop}>
                <LanguageBadge language={item.language} />
                <Text style={[styles.fileName, { color: colors.foreground }]}>{item.name}</Text>
              </View>
              <Text style={[styles.preview, { color: colors.mutedForeground }]} numberOfLines={2}>
                {item.content.split("\n").slice(0, 2).join("  •  ") || "Empty file"}
              </Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                Updated {formatTime(item.updatedAt)}
              </Text>
            </View>
            <Pressable
              onPress={() => remove(item)}
              hitSlop={10}
              style={({ pressed }) => [styles.trash, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Feather name="trash-2" size={18} color={colors.destructive} />
            </Pressable>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 22 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 12 },
  searchWrap: { padding: 16 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    paddingVertical: 0,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 120, gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  rowMain: { flex: 1, gap: 6 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  fileName: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  preview: {
    fontFamily: "Menlo",
    fontSize: 11,
    lineHeight: 15,
  },
  meta: { fontFamily: "Inter_400Regular", fontSize: 11 },
  trash: { padding: 8 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 60 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" },
});
