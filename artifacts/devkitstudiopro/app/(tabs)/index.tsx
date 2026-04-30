import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Banner } from "@/components/Banner";
import { CodeEditor } from "@/components/CodeEditor";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { LanguageBadge } from "@/components/LanguageBadge";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useFiles } from "@/contexts/FilesContext";
import { useColors } from "@/hooks/useColors";
import { LANGUAGES, LANGUAGE_LIST, type LanguageId } from "@/lib/languages";
import { isTermuxInstalled, runShell, writeAndRun, openTermux, TERMUX_BIN } from "@/lib/termux";

export default function CodeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { files, activeFile, activeFileId, setActiveFileId, createFile, updateFile, renameFile, deleteFile, loaded } =
    useFiles();
  const [picker, setPicker] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [busy, setBusy] = useState<"run" | "install" | null>(null);
  const [termuxAvailable, setTermuxAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    isTermuxInstalled().then(setTermuxAvailable);
  }, []);

  const headerPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  const handleNew = (lang: LanguageId) => {
    setPicker(false);
    createFile(lang);
  };

  const handleRunCurrent = async () => {
    if (!activeFile) return;
    setBusy("run");
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    const lang = LANGUAGES[activeFile.language];
    const homePath = `$HOME/dksp/${activeFile.name}`;
    const command = lang.runCmd(homePath);
    const result = await writeAndRun(homePath, activeFile.content, command);
    setBusy(null);
    if (!result.ok) {
      Alert.alert("Could not reach Termux", result.message);
    } else {
      // Bring Termux into the foreground so the user sees the output.
      await openTermux();
    }
  };

  const handleInstall = async () => {
    if (!activeFile) return;
    setBusy("install");
    const lang = LANGUAGES[activeFile.language];
    const result = await runShell(lang.installCmd);
    setBusy(null);
    if (!result.ok) {
      Alert.alert("Could not reach Termux", result.message);
    } else {
      await openTermux();
    }
  };

  const handleCopy = async () => {
    if (!activeFile) return;
    await Clipboard.setStringAsync(activeFile.content);
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleDelete = () => {
    if (!activeFile) return;
    Alert.alert("Delete file?", `“${activeFile.name}” will be removed from this device.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteFile(activeFile.id),
      },
    ]);
  };

  if (!loaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background, paddingTop: headerPad }]}>
        <Text style={{ color: colors.mutedForeground }}>Loading workspace…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: headerPad }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.foreground }]}>DevKitStudioPro</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {files.length} file{files.length === 1 ? "" : "s"}
          </Text>
        </View>
        <Pressable
          onPress={() => setPicker(true)}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: colors.secondary,
              borderColor: colors.border,
              borderRadius: colors.radius,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Feather name="plus" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsBar}
      >
        {files.map((f) => {
          const isActive = f.id === activeFileId;
          return (
            <Pressable
              key={f.id}
              onPress={() => setActiveFileId(f.id)}
              onLongPress={() => {
                setDraftName(f.name);
                setActiveFileId(f.id);
                setRenaming(true);
              }}
              style={({ pressed }) => [
                styles.fileTab,
                {
                  backgroundColor: isActive ? colors.background : colors.card,
                  borderColor: isActive ? colors.primary : colors.border,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={styles.fileTabRow}>
                <LanguageBadge language={f.language} />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.fileTabText,
                    { color: isActive ? colors.foreground : colors.mutedForeground },
                  ]}
                >
                  {f.name}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {termuxAvailable === false && Platform.OS === "android" ? (
        <View style={styles.banner}>
          <Banner
            tone="warning"
            title="Termux not detected"
            message="Install Termux from F-Droid and finish the steps in the Setup tab to run real code."
          />
        </View>
      ) : null}
      {Platform.OS !== "android" ? (
        <View style={styles.banner}>
          <Banner
            tone="info"
            title="Preview mode"
            message="Termux execution only works on Android 7+. You can still write and manage files here."
          />
        </View>
      ) : null}

      <KeyboardAwareScrollViewCompat
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.editorScroll}
      >
        {activeFile ? (
          <View style={styles.editorWrap}>
            <CodeEditor
              value={activeFile.content}
              onChangeText={(t) => updateFile(activeFile.id, { content: t })}
            />
            <View style={styles.actions}>
              <PrimaryButton
                label="Run in Termux"
                icon="play"
                onPress={handleRunCurrent}
                loading={busy === "run"}
                disabled={Platform.OS !== "android"}
              />
              <PrimaryButton
                label="Install runtime"
                icon="download"
                variant="secondary"
                onPress={handleInstall}
                loading={busy === "install"}
                disabled={Platform.OS !== "android"}
              />
              <PrimaryButton label="Copy" icon="copy" variant="secondary" onPress={handleCopy} />
              <PrimaryButton label="Delete" icon="trash-2" variant="destructive" onPress={handleDelete} />
              <PrimaryButton
                label="Open Run tab"
                icon="terminal"
                variant="secondary"
                onPress={() => router.push("/(tabs)/run")}
              />
            </View>
            <Text style={[styles.cmdHint, { color: colors.mutedForeground }]}>
              Will execute: <Text style={{ color: colors.terminalText }}>{LANGUAGES[activeFile.language].runCmd(`${TERMUX_BIN.replace("/usr/bin", "/home")}/dksp/${activeFile.name}`)}</Text>
            </Text>
          </View>
        ) : (
          <View style={styles.empty}>
            <Feather name="file-plus" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No file open</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap + to start a new file in any language.
            </Text>
            <PrimaryButton label="New file" icon="plus" onPress={() => setPicker(true)} />
          </View>
        )}
      </KeyboardAwareScrollViewCompat>

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPicker(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => {}}
          >
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New file</Text>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Pick a language.
            </Text>
            <View style={styles.langGrid}>
              {LANGUAGE_LIST.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => handleNew(l.id)}
                  style={({ pressed }) => [
                    styles.langItem,
                    {
                      backgroundColor: colors.secondary,
                      borderColor: colors.border,
                      borderRadius: colors.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <LanguageBadge language={l.id} />
                  <Text style={[styles.langItemText, { color: colors.foreground }]}>{l.name}</Text>
                  <Text style={[styles.langItemSub, { color: colors.mutedForeground }]}>.{l.extension}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={renaming} transparent animationType="fade" onRequestClose={() => setRenaming(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setRenaming(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => {}}
          >
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Rename file</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              autoFocus
              style={[
                styles.input,
                { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input, borderRadius: colors.radius },
              ]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalActions}>
              <PrimaryButton label="Cancel" variant="secondary" onPress={() => setRenaming(false)} />
              <PrimaryButton
                label="Rename"
                icon="check"
                onPress={() => {
                  if (activeFile) renameFile(activeFile.id, draftName);
                  setRenaming(false);
                }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: { gap: 2 },
  title: { fontFamily: "Inter_700Bold", fontSize: 18 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 12 },
  iconBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsBar: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  fileTab: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    marginRight: 8,
    minWidth: 140,
  },
  fileTabRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  fileTabText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    flexShrink: 1,
  },
  banner: { paddingHorizontal: 16, paddingTop: 8 },
  editorScroll: { padding: 16, gap: 12, flexGrow: 1 },
  editorWrap: { gap: 12, flex: 1 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cmdHint: {
    fontFamily: "Menlo",
    fontSize: 11,
    lineHeight: 16,
  },
  empty: { alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 64 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 460,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  modalSub: { fontFamily: "Inter_400Regular", fontSize: 13 },
  langGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  langItem: {
    minWidth: 130,
    flexGrow: 1,
    padding: 12,
    gap: 6,
    borderWidth: 1,
  },
  langItemText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  langItemSub: { fontFamily: "Menlo", fontSize: 11 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: "Menlo",
    fontSize: 14,
  },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
});
