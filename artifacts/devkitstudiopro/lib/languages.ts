export type LanguageId =
  | "python"
  | "java"
  | "javascript"
  | "css"
  | "shell"
  | "j2me"
  | "c"
  | "ruby";

export interface LanguageDef {
  id: LanguageId;
  name: string;
  extension: string;
  pkgName: string;
  installCmd: string;
  runCmd: (file: string) => string;
  starter: string;
  keywords: string[];
}

export const LANGUAGES: Record<LanguageId, LanguageDef> = {
  python: {
    id: "python",
    name: "Python",
    extension: "py",
    pkgName: "python",
    installCmd: "pkg install -y python",
    runCmd: (f) => `python ${f}`,
    starter: `def main():\n    print("Hello from DevKitStudioPro")\n\nif __name__ == "__main__":\n    main()\n`,
    keywords: [
      "def","return","import","from","as","if","elif","else","for","while",
      "in","not","and","or","class","try","except","finally","with","lambda",
      "True","False","None","pass","break","continue","yield","raise",
    ],
  },
  java: {
    id: "java",
    name: "Java",
    extension: "java",
    pkgName: "openjdk-17",
    installCmd: "pkg install -y openjdk-17",
    runCmd: (f) =>
      `javac ${f} && java -cp $(dirname ${f}) $(basename ${f} .java)`,
    starter: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from DevKitStudioPro");\n    }\n}\n`,
    keywords: [
      "public","private","protected","class","interface","extends","implements",
      "static","final","void","int","long","double","float","boolean","String",
      "if","else","for","while","do","switch","case","break","continue","return",
      "new","this","super","try","catch","finally","throw","throws","import","package",
    ],
  },
  javascript: {
    id: "javascript",
    name: "JavaScript",
    extension: "js",
    pkgName: "nodejs-lts",
    installCmd: "pkg install -y nodejs-lts",
    runCmd: (f) => `node ${f}`,
    starter: `function main() {\n  console.log("Hello from DevKitStudioPro");\n}\n\nmain();\n`,
    keywords: [
      "function","return","const","let","var","if","else","for","while","do",
      "switch","case","break","continue","class","extends","new","this","super",
      "import","export","from","default","try","catch","finally","throw","async","await",
      "true","false","null","undefined",
    ],
  },
  css: {
    id: "css",
    name: "CSS",
    extension: "css",
    pkgName: "nodejs-lts",
    installCmd: "pkg install -y nodejs-lts && npm i -g lightningcss-cli",
    runCmd: (f) => `lightningcss ${f}`,
    starter: `body {\n  background: #0d1117;\n  color: #e6edf3;\n  font-family: monospace;\n}\n`,
    keywords: [
      "body","html","div","span","color","background","margin","padding","border",
      "font","display","flex","grid","position","absolute","relative","fixed",
      "width","height","top","left","right","bottom","important",
    ],
  },
  shell: {
    id: "shell",
    name: "Shell",
    extension: "sh",
    pkgName: "bash",
    installCmd: "pkg install -y bash",
    runCmd: (f) => `bash ${f}`,
    starter: `#!/data/data/com.termux/files/usr/bin/bash\necho "Hello from DevKitStudioPro"\nuname -a\n`,
    keywords: [
      "if","then","fi","else","elif","for","while","do","done","case","esac",
      "function","return","echo","cd","ls","pwd","export","local","read","exit",
    ],
  },
  j2me: {
    id: "j2me",
    name: "J2ME",
    extension: "java",
    pkgName: "openjdk-17",
    installCmd:
      "pkg install -y openjdk-17 wget && mkdir -p $HOME/j2me && cd $HOME/j2me && wget -qO wtk.zip https://github.com/barteksc/j2me-wtk/releases/download/v2.5.2/wtk-2.5.2.zip || true",
    runCmd: (f) =>
      `javac -bootclasspath $HOME/j2me/wtk/lib/cldcapi11.jar:$HOME/j2me/wtk/lib/midpapi20.jar ${f}`,
    starter: `import javax.microedition.midlet.*;\nimport javax.microedition.lcdui.*;\n\npublic class HelloMIDlet extends MIDlet {\n    public void startApp() {\n        Form form = new Form("DevKitStudioPro");\n        form.append("Hello J2ME from DKSP");\n        Display.getDisplay(this).setCurrent(form);\n    }\n    public void pauseApp() {}\n    public void destroyApp(boolean unconditional) {}\n}\n`,
    keywords: [
      "public","private","class","extends","implements","void","static","final",
      "import","package","new","this","super","if","else","for","while","return",
    ],
  },
  c: {
    id: "c",
    name: "C",
    extension: "c",
    pkgName: "clang",
    installCmd: "pkg install -y clang",
    runCmd: (f) => `clang ${f} -o /tmp/dksp_out && /tmp/dksp_out`,
    starter: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello from DevKitStudioPro\\n");\n    return 0;\n}\n`,
    keywords: [
      "int","char","float","double","void","short","long","unsigned","signed",
      "if","else","for","while","do","switch","case","break","continue","return",
      "struct","union","enum","typedef","static","const","sizeof","include",
    ],
  },
  ruby: {
    id: "ruby",
    name: "Ruby",
    extension: "rb",
    pkgName: "ruby",
    installCmd: "pkg install -y ruby",
    runCmd: (f) => `ruby ${f}`,
    starter: `def main\n  puts "Hello from DevKitStudioPro"\nend\n\nmain\n`,
    keywords: [
      "def","end","if","elsif","else","unless","while","until","for","in","do",
      "class","module","begin","rescue","ensure","return","yield","require","puts",
      "true","false","nil","self",
    ],
  },
};

export const LANGUAGE_LIST: LanguageDef[] = Object.values(LANGUAGES);

export function detectLanguage(filename: string): LanguageId {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "py") return "python";
  if (ext === "java") return "java";
  if (ext === "js" || ext === "mjs") return "javascript";
  if (ext === "css") return "css";
  if (ext === "sh" || ext === "bash") return "shell";
  if (ext === "c" || ext === "h") return "c";
  if (ext === "rb") return "ruby";
  return "shell";
}
