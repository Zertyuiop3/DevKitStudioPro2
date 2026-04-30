import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import React, { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Banner } from "@/components/Banner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useColors } from "@/hooks/useColors";
import { isTermuxInstalled, openTermux, runShell } from "@/lib/termux";

interface Step {
  title: string;
  body: string;
  cmd?: string;
  action?: { label: string; run: () => Promise<void> | void; icon: keyof typeof Feather.glyphMap };
}

export default function SetupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [installed, setInstalled] = useState<boolean | null>(null);
  const headerPad = Platform.OS === "web" ? Math.max(insets.top, 67) : insets.top;

  useEffect(() => {
    isTermuxInstalled().then(setInstalled);
  }, []);

  const refresh = async () => {
    const v = await isTermuxInstalled();
    setInstalled(v);
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const copy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const steps: Step[] = [
    {
      title: "1. Install Termux from F-Droid",
      body:
        "The Play Store version is outdated and does NOT support external commands. You MUST use the F-Droid build. Tap the button below to open the F-Droid page.",
      action: {
        label: "Open F-Droid Termux page",
        icon: "external-link",
        run: async () => {
          await Linking.openURL("https://f-droid.org/en/packages/com.termux/");
        },
      },
    },
    {
      title: "2. Open Termux once",
      body:
        "Launch Termux at least once so it can finish initial setup and create your home directory.",
      action: {
        label: "Open Termux",
        icon: "terminal",
        run: async () => {
          const r = await openTermux();
          if (!r.ok) Alert.alert("Could not open Termux", r.message);
        },
      },
    },
    {
      title: "3. Allow external apps",
      body:
        "Inside Termux, run the command below. This is what lets DevKitStudioPro send code and commands to Termux.",
      cmd:
        'mkdir -p ~/.termux && echo "allow-external-apps=true" >> ~/.termux/termux.properties && termux-reload-settings',
    },
    {
      title: "4. Grant the RUN_COMMAND permission",
      body:
        "The first time DevKitStudioPro runs a command, Android may show a permission prompt. Tap Allow. If you accidentally deny it, open Android Settings → Apps → DevKitStudioPro → Permissions and re-enable Termux RunCommand.",
    },
    {
      title: "5. Optional — keep Termux alive",
      body:
        "Android aggressively kills background apps. Acquire a Termux wake lock to keep your interpreters and X11 sessions running. You can also disable battery optimization for Termux in your phone's settings.",
      cmd: "termux-wake-lock",
      action: {
        label: "Send wake-lock now",
        icon: "shield",
        run: async () => {
          const r = await runShell("termux-wake-lock && echo 'Wake lock acquired'");
          if (!r.ok) Alert.alert("Could not reach Termux", r.message);
          else await openTermux();
        },
      },
    },
    {
      title: "6. Optional — XFCE desktop on your phone",
      body:
        "Install Termux:X11 from F-Droid, then run the commands below to install and start a real XFCE desktop session inside Termux.",
      cmd:
        "pkg install -y x11-repo && pkg install -y xfce4 termux-x11-nightly && termux-x11 :1 & sleep 2 && DISPLAY=:1 startxfce4",
      action: {
        label: "Open Termux:X11 page",
        icon: "monitor",
        run: async () => {
          await Linking.openURL("https://f-droid.org/en/packages/com.termux.x11/");
        },
      },
    },
  ];

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: headerPad + 12, paddingBottom: 120 }]}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>Setup</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Five-minute checklist to wire DevKitStudioPro to Termux on Android 7+.
      </Text>

      {Platform.OS !== "android" ? (
        <Banner
          tone="info"
          title="You are previewing on the web"
          message="Termux integration only works on Android. Open this app on your Android device to complete setup."
        />
      ) : installed === false ? (
        <Banner
          tone="warning"
          title="Termux not detected"
          message="Once you install Termux from F-Droid, come back and tap Re-check below."
        />
      ) : installed === true ? (
        <Banner tone="success" title="Termux is installed" message="You're ready to send commands." />
      ) : null}

      <PrimaryButton
        label="Re-check Termux"
        icon="refresh-cw"
        variant="secondary"
        fullWidth
        onPress={refresh}
      />

      {steps.map((s, i) => (
        <View
          key={s.title}
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{s.title}</Text>
          <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>{s.body}</Text>
          {s.cmd ? (
            <Pressable
              onPress={() => copy(s.cmd!)}
              style={({ pressed }) => [
                styles.cmdBox,
                {
                  backgroundColor: colors.terminal,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[styles.cmd, { color: colors.terminalText }]} selectable>
                $ {s.cmd}
              </Text>
              <View style={styles.copyHint}>
                <Feather name="copy" size={12} color={colors.mutedForeground} />
                <Text style={[styles.copyHintText, { color: colors.mutedForeground }]}>
                  tap to copy
                </Text>
              </View>
            </Pressable>
          ) : null}
          {s.action ? (
            <PrimaryButton
              label={s.action.label}
              icon={s.action.icon}
              variant="secondary"
              onPress={s.action.run}
            />
          ) : null}
          <Text style={[styles.stepIndex, { color: colors.mutedForeground }]}>
            Step {i + 1} of {steps.length}
          </Text>
        </View>
      ))}

      <View
        style={[
          styles.about,
          { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
        ]}
      >
        <Text style={[styles.aboutTitle, { color: colors.foreground }]}>How DevKitStudioPro works</Text>
        <Text style={[styles.aboutBody, { color: colors.mutedForeground }]}>
          DevKitStudioPro doesn't bundle interpreters — instead it bridges to Termux,
          a battle-tested Linux environment for Android. Code you write here is
          piped into Termux's filesystem and executed by the real toolchains
          (CPython, OpenJDK, Node, Clang, Ruby). The output appears in the Termux
          window. Embedding another app's terminal screen inside DKSP is not
          possible on stock Android — that's an OS limitation, not a DKSP one.
        </Text>
        <Text style={[styles.aboutBody, { color: colors.mutedForeground }]}>
          Minimum Android version: 7.0 (API 24).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 12 },
  title: { fontFamily: "Inter_700Bold", fontSize: 24 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 4 },
  card: { borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  cardBody: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  cmdBox: { padding: 10, borderWidth: 1, gap: 6 },
  cmd: { fontFamily: "Menlo", fontSize: 12, lineHeight: 17 },
  copyHint: { flexDirection: "row", alignItems: "center", gap: 4 },
  copyHintText: { fontFamily: "Inter_400Regular", fontSize: 11 },
  stepIndex: { fontFamily: "Inter_400Regular", fontSize: 11, alignSelf: "flex-end" },
  about: { padding: 14, borderWidth: 1, gap: 8, marginTop: 6 },
  aboutTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  aboutBody: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17 },
});
