import * as IntentLauncher from "expo-intent-launcher";
import { Linking, Platform } from "react-native";

/**
 * Termux is an open-source Android terminal emulator. DevKitStudioPro talks
 * to a separately installed Termux app via Android intents.
 *
 * For RUN_COMMAND to work, the user must enable it in Termux:
 *   1. Install Termux from F-Droid (the Play Store version is outdated and
 *      does not support RUN_COMMAND).
 *   2. Edit ~/.termux/termux.properties and add: allow-external-apps=true
 *   3. Run `termux-reload-settings` from inside Termux.
 *   4. Grant DevKitStudioPro the Termux RUN_COMMAND permission when prompted
 *      (Android may ask the first time we send a command).
 */

export const TERMUX_PACKAGE = "com.termux";
export const TERMUX_RUN_COMMAND_ACTION = "com.termux.RUN_COMMAND";
export const TERMUX_SERVICE = "com.termux/com.termux.app.RunCommandService";
export const TERMUX_BIN = "/data/data/com.termux/files/usr/bin";

export type TermuxResult =
  | { ok: true }
  | { ok: false; reason: "not-android" | "not-installed" | "permission" | "error"; message: string };

/**
 * Send a shell command to Termux for execution. Returns a result describing
 * what actually happened — the caller decides how to surface errors.
 */
export async function runInTermux(
  command: string,
  args: string[] = [],
  opts: { background?: boolean; workdir?: string } = {},
): Promise<TermuxResult> {
  if (Platform.OS !== "android") {
    return {
      ok: false,
      reason: "not-android",
      message:
        "Termux integration only works on Android. This app must run on an Android 7+ device with Termux installed.",
    };
  }

  const installed = await isTermuxInstalled();
  if (!installed) {
    return {
      ok: false,
      reason: "not-installed",
      message:
        "Termux is not installed. Install Termux from F-Droid (NOT the Play Store version) and enable allow-external-apps.",
    };
  }

  const extra: Record<string, unknown> = {
    "com.termux.RUN_COMMAND_PATH": command,
    "com.termux.RUN_COMMAND_ARGUMENTS": args,
    "com.termux.RUN_COMMAND_BACKGROUND": Boolean(opts.background),
  };
  if (opts.workdir) {
    extra["com.termux.RUN_COMMAND_WORKDIR"] = opts.workdir;
  }

  try {
    await IntentLauncher.startActivityAsync(TERMUX_RUN_COMMAND_ACTION, {
      packageName: TERMUX_PACKAGE,
      className: "com.termux.app.RunCommandService",
      extra,
    } as IntentLauncher.IntentLauncherParams);
    return { ok: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (/permission/i.test(message)) {
      return {
        ok: false,
        reason: "permission",
        message:
          "Termux denied the command. Open Termux, edit ~/.termux/termux.properties, set allow-external-apps=true, then run termux-reload-settings.",
      };
    }
    return { ok: false, reason: "error", message };
  }
}

/**
 * Open the Termux app itself in the foreground so the user can see output.
 */
export async function openTermux(): Promise<TermuxResult> {
  if (Platform.OS !== "android") {
    return {
      ok: false,
      reason: "not-android",
      message: "Only available on Android.",
    };
  }
  try {
    const url = `intent://#Intent;package=${TERMUX_PACKAGE};end`;
    const can = await Linking.canOpenURL(url);
    if (!can) {
      return {
        ok: false,
        reason: "not-installed",
        message: "Termux is not installed.",
      };
    }
    await Linking.openURL(url);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: "error", message };
  }
}

export async function isTermuxInstalled(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    return await Linking.canOpenURL(`intent://#Intent;package=${TERMUX_PACKAGE};end`);
  } catch {
    return false;
  }
}

/**
 * Run a raw shell snippet via bash -c. Useful for chained commands.
 */
export function runShell(snippet: string, opts?: { background?: boolean; workdir?: string }) {
  return runInTermux(`${TERMUX_BIN}/bash`, ["-c", snippet], opts);
}

/**
 * Write a file inside Termux's filesystem and run a command on it. We avoid
 * touching Termux's storage directly (we have no permission to) — instead we
 * pipe the source through a heredoc inside Termux itself.
 */
export function writeAndRun(
  path: string,
  contents: string,
  runCmd: string,
  opts?: { background?: boolean },
) {
  const safeContents = contents.replace(/'/g, `'\\''`);
  const snippet = [
    `mkdir -p "$(dirname '${path}')"`,
    `cat > '${path}' <<'DKSP_EOF'\n${contents}\nDKSP_EOF`,
    runCmd,
  ].join(" && ");
  // safeContents is unused here because the heredoc handles quoting; we keep
  // the variable to make intent obvious if we later switch escape strategies.
  void safeContents;
  return runShell(snippet, opts);
}
