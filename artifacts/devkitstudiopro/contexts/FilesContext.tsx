import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { LANGUAGES, type LanguageId } from "@/lib/languages";

export interface CodeFile {
  id: string;
  name: string;
  language: LanguageId;
  content: string;
  updatedAt: number;
}

interface FilesContextValue {
  files: CodeFile[];
  activeFileId: string | null;
  activeFile: CodeFile | null;
  setActiveFileId: (id: string | null) => void;
  createFile: (language: LanguageId, name?: string) => CodeFile;
  updateFile: (id: string, patch: Partial<Omit<CodeFile, "id">>) => void;
  deleteFile: (id: string) => void;
  renameFile: (id: string, name: string) => void;
  loaded: boolean;
}

const FilesContext = createContext<FilesContextValue | null>(null);
const STORAGE_KEY = "dksp.files.v1";
const ACTIVE_KEY = "dksp.activeFile.v1";

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function defaultName(lang: LanguageId, existing: CodeFile[]) {
  const base = lang === "java" ? "Main" : "main";
  const ext = LANGUAGES[lang].extension;
  let n = 1;
  let candidate = `${base}.${ext}`;
  const taken = new Set(existing.map((f) => f.name));
  while (taken.has(candidate)) {
    n += 1;
    candidate = `${base}${n}.${ext}`;
  }
  return candidate;
}

export function FilesProvider({ children }: { children: React.ReactNode }) {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [activeFileId, setActiveFileIdState] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [rawFiles, rawActive] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(ACTIVE_KEY),
        ]);
        if (cancelled) return;
        if (rawFiles) {
          const parsed = JSON.parse(rawFiles) as CodeFile[];
          setFiles(parsed);
          if (rawActive && parsed.some((f) => f.id === rawActive)) {
            setActiveFileIdState(rawActive);
          } else if (parsed[0]) {
            setActiveFileIdState(parsed[0].id);
          }
        } else {
          // Seed with one starter file per common language so the user has
          // something to run immediately.
          const seed: CodeFile[] = [
            {
              id: makeId(),
              name: "main.py",
              language: "python",
              content: LANGUAGES.python.starter,
              updatedAt: Date.now(),
            },
            {
              id: makeId(),
              name: "Main.java",
              language: "java",
              content: LANGUAGES.java.starter,
              updatedAt: Date.now(),
            },
            {
              id: makeId(),
              name: "main.sh",
              language: "shell",
              content: LANGUAGES.shell.starter,
              updatedAt: Date.now(),
            },
          ];
          setFiles(seed);
          setActiveFileIdState(seed[0]?.id ?? null);
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(files)).catch(() => {});
  }, [files, loaded]);

  useEffect(() => {
    if (!loaded) return;
    if (activeFileId) {
      AsyncStorage.setItem(ACTIVE_KEY, activeFileId).catch(() => {});
    } else {
      AsyncStorage.removeItem(ACTIVE_KEY).catch(() => {});
    }
  }, [activeFileId, loaded]);

  const setActiveFileId = useCallback((id: string | null) => {
    setActiveFileIdState(id);
  }, []);

  const createFile = useCallback(
    (language: LanguageId, name?: string): CodeFile => {
      const file: CodeFile = {
        id: makeId(),
        name: name ?? defaultName(language, files),
        language,
        content: LANGUAGES[language].starter,
        updatedAt: Date.now(),
      };
      setFiles((prev) => [file, ...prev]);
      setActiveFileIdState(file.id);
      return file;
    },
    [files],
  );

  const updateFile = useCallback(
    (id: string, patch: Partial<Omit<CodeFile, "id">>) => {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, ...patch, updatedAt: Date.now() } : f,
        ),
      );
    },
    [],
  );

  const renameFile = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, name: trimmed, updatedAt: Date.now() } : f)),
      );
    },
    [],
  );

  const deleteFile = useCallback(
    (id: string) => {
      setFiles((prev) => {
        const next = prev.filter((f) => f.id !== id);
        if (activeFileId === id) {
          setActiveFileIdState(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeFileId],
  );

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? null,
    [files, activeFileId],
  );

  const value = useMemo<FilesContextValue>(
    () => ({
      files,
      activeFileId,
      activeFile,
      setActiveFileId,
      createFile,
      updateFile,
      deleteFile,
      renameFile,
      loaded,
    }),
    [
      files,
      activeFileId,
      activeFile,
      setActiveFileId,
      createFile,
      updateFile,
      deleteFile,
      renameFile,
      loaded,
    ],
  );

  return <FilesContext.Provider value={value}>{children}</FilesContext.Provider>;
}

export function useFiles() {
  const ctx = useContext(FilesContext);
  if (!ctx) throw new Error("useFiles must be used inside FilesProvider");
  return ctx;
}
