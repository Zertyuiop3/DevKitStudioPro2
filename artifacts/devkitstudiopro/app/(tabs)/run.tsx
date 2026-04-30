import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useState } from "react";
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

import { Banner } from "@/components/Banner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useColors } from "@/hooks/useColors";
import { isTermuxInstalled, openTermux, runShell } from "@/lib/termux";

const HISTORY_KEY = "dksp.history.v1";
const PRESETS: { label: string; cmd: string; icon: keyof typeof Feather.glyphMap }[] = [
  { label: "Update packages", cmd: "pkg update -y && pkg upgrade -y", icon: "refresh-cw" },
  { label: "Install Python", cmd: "pkg install -y python", icon: "download" },
  { label: "Install Java 17", cmd: "pkg install -y openjdk-17", icon: "download" },
  { label: "Install Node.js", cmd: "pkg install -y nodejs-lts", icon: "download" },
  { label: "Install Clang", cmd: "pkg install -y clang", icon: "download" },
  { label: "Install Ruby", cmd: "pkg install -y ruby", icon: "download" },
  { label: "Install Git", cmd: "pkg install -y git", icon: "git-branch" },
  { label: "Install XFCE desktop", cmd: "pkg install -y x11-repo && pkg install -y xfce4 termux-x11-nightly", icon: "monitor" },
  { label: "Start XFCE (X11)", cmd: "termux-x11 :1 & sleep 2 && DISPLAY=:1 startxfce4", icon: "play" },
  { label: "Wake lock (prevent kill)", cmd: "termux-wake-lock && echo 'Wake lock acquired — Termux will stay alive'", icon: "shield" },
  { label: "Show storage", cmd: "df -h", icon: "hard-drive" },
  { label: "List dksp files", cmd: "ls -la $HOME/dksp 2>/dev/null || echo 'no files yet'", icon: "folder" },
];

export default function RunScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [cmd, setCmd] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const headerPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  useEffect(() => {
    isTermuxInstalled().then(setAvailable);
    AsyncStorage.getItem(HISTORY_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as string[];
          if (Array.isArray(parsed)) setHistory(parsed.slice(0, 25));
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const persistHistory = useCallback((next: string[]) => {
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const send = useCallback(
    async (snippet: string) => {
      const trimmed = snippet.trim();
      if (!trimmed) return;
      setBusy(true);
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }
      const result = await runShell(trimmed);
      setBusy(false);
      if (!result.ok) {
        Alert.alert("Could not reach Termux", result.message);
        return;
      }
      const next = [trimmed, ...history.filter((h) => h !== trimmed)].slice(0, 25);
      setHistory(next);
      persistHistory(next);
      await openTermux();
    },
    [history, persistHistory],
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: headerPad }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Run</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Send shell commands to your installed Termux
        </Text>
      </View>

      <FlatList
        data={history}
        keyExtractor={(h, i) => `${i}-${h.slice(0, 30)}`}
        scrollEnabled={history.length > 0}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerSection}>
            {available === false && Platform.OS === "android" ? (
              <Banner
                tone="warning"
                title="Termux not detected"
                message="Install Termux from F-Droid (the Play Store version is outdated)."
              />
            ) : null}
            {Platform.OS !== "android" ? (
              <Banner
                tone="info"
                title="Preview mode"
                message="Termux execution only works on Android. Open this app on your phone to send real commands."
              />
            ) : null}

            <View
              style={[
                styles.composer,
                {
                  backgroundColor: colors.terminal,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                },
              ]}
            >
              <Text style={[styles.prompt, { color: colors.terminalText }]}>$</Text>
              <TextInput
                value={cmd}
                onChangeText={setCmd}
                placeholder="pkg install python"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.cmdInput, { color: colors.foreground }]}
                autoCapitalize="none"
                autoCorrect={false}
                multiline
                onSubmitEditing={() => {
                  send(cmd);
                  setCmd("");
                }}
              />
            </View>
            <PrimaryButton
              label="Send to Termux"
              icon="terminal"
              fullWidth
              loading={busy}
              disabled={!cmd.trim() || Platform.OS !== "android"}
              onPress={() => {
                send(cmd);
                setCmd("");
              }}
            />
            <PrimaryButton
              label="Open Termux"
              icon="external-link"
              variant="secondary"
              fullWidth
              onPress={async () => {
                await openTermux();
              }}
              disabled={Platform.OS !== "android"}
            />

            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick actions</Text>
            <View style={styles.presets}>
              {PRESETS.map((p) => (
                <Pressable
                  key={p.label}
                  onPress={() => send(p.cmd)}
                  disabled={Platform.OS !== "android" || busy}
                  style={({ pressed }) => [
                    styles.preset,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderRadius: colors.radius,
                      opacity: Platform.OS !== "android" ? 0.5 : pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Feather name={p.icon} size={14} color={colors.primary} />
                  <Text style={[styles.presetLabel, { color: colors.foreground }]}>{p.label}</Text>
                  <Text style={[styles.presetCmd, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {p.cmd}
                  </Text>
                </Pressable>
              ))}
            </View>
            {history.length > 0 ? (
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 18 }]}>
                History
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={null}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => send(item)}
            style={({ pressed }) => [
              styles.historyRow,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="rotate-ccw" size={14} color={colors.mutedForeground} />
            <Text style={[styles.historyCmd, { color: colors.foreground }]} numberOfLines={2}>
              {item}
            </Text>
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
  list: { padding: 16, paddingBottom: 120, gap: 10 },
  headerSection: { gap: 12, marginBottom: 12 },
  composer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    minHeight: 80,
  },
  prompt: { fontFamily: "Menlo", fontSize: 14, lineHeight: 20 },
  cmdInput: {
    flex: 1,
    fontFamily: "Menlo",
    fontSize: 14,
    lineHeight: 20,
    minHeight: 60,
  },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  presets: { gap: 8 },
  preset: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  presetLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  presetCmd: { fontFamily: "Menlo", fontSize: 11, flex: 1 },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  historyCmd: { fontFamily: "Menlo", fontSize: 12, flex: 1, lineHeight: 17 },
});
