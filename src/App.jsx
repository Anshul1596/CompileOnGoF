import { useState, useEffect, useRef } from "react";
import axios from "axios";
import CodeMirror from "@uiw/react-codemirror";
import { langs } from "@uiw/codemirror-extensions-langs";
import { EditorView } from "@codemirror/view";

const API_BASE = import.meta.env.VITE_API_URL || "";

const LANG_EXTENSIONS = {
  python: langs.python, javascript: langs.javascript, typescript: langs.typescript,
  java: langs.java, c: langs.c, cpp: langs.cpp, go: langs.go, rust: langs.rust,
  ruby: langs.ruby, php: langs.php, bash: langs.shell, kotlin: langs.kotlin,
  swift: langs.swift, lua: langs.lua,
};

const makeTheme = (dark) => EditorView.theme({
  "&": { backgroundColor: "transparent", color: dark ? "#e2e8f0" : "#0f172a", fontSize: "0.88rem", height: "100%" },
  ".cm-content": { fontFamily: "'JetBrains Mono', monospace", caretColor: "#f59e0b" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#f59e0b" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "rgba(245,158,11,0.2)" },
  ".cm-gutters": { backgroundColor: dark ? "#0d1117" : "#eef1f6", color: dark ? "#334155" : "#94a3b8", border: "none", borderRight: `1px solid ${dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)"}` },
  ".cm-activeLineGutter, .cm-activeLine": { backgroundColor: "rgba(245,158,11,0.06)" },
  ".cm-tooltip-autocomplete": { backgroundColor: dark ? "#111827" : "#fff", border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}` },
  ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "rgba(245,158,11,0.18)", color: "#f59e0b" },
}, { dark });

const DEFAULT_SNIPPETS = {
  python: 'print("Hello from Compile on the Go!")',
  javascript: 'console.log("Hello from Compile on the Go!");',
  typescript: 'const msg: string = "Hello!";\nconsole.log(msg);',
  java: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello!");\n  }\n}',
  c: '#include <stdio.h>\nint main() {\n  printf("Hello!\\n");\n  return 0;\n}',
  cpp: '#include <iostream>\nint main() {\n  std::cout << "Hello!" << std::endl;\n  return 0;\n}',
  go: 'package main\nimport "fmt"\nfunc main() {\n  fmt.Println("Hello!")\n}',
  rust: 'fn main() {\n  println!("Hello!");\n}',
  ruby: 'puts "Hello from Compile on the Go!"',
  php: '<?php\necho "Hello!";',
  bash: 'echo "Hello!"',
  kotlin: 'fun main() {\n  println("Hello!")\n}',
  swift: 'print("Hello!")',
  lua: 'print("Hello from Compile on the Go!")',
};

const HOSTING_PLANS = [
  {
    name: "Heroku Eco Dyno",
    price: "$5 / mo",
    desc: "Great for small Node/Python backends. Sleeps after inactivity but wakes on request. Easy GitHub deploys.",
    tags: ["popular"],
  },
  {
    name: "Heroku Basic Dyno",
    price: "$7 / mo",
    desc: "Always-on (no sleeping), custom domains, free SSL. Perfect for production backends with steady traffic.",
    tags: ["best"],
  },
  {
    name: "Azure VM B1s (Ubuntu)",
    price: "~$8–10 / mo",
    desc: "1 vCPU, 1GB RAM. Great for self-hosting Piston (code runner). Full root access, runs Docker.",
    tags: ["vm"],
  },
  {
    name: "Azure VM B2s (Ubuntu)",
    price: "~$18–22 / mo",
    desc: "2 vCPU, 4GB RAM. Recommended for running Piston with many languages simultaneously.",
    tags: ["vm", "popular"],
  },
  {
    name: "Vercel Frontend (Hobby)",
    price: "Free",
    desc: "Deploy your React frontend — global CDN, auto HTTPS, GitHub integration. Zero config.",
    tags: ["free"],
  },
  {
    name: "Railway Starter",
    price: "$5 / mo credit",
    desc: "Simpler alternative to Heroku. Docker support, no sleep, easy env vars. Good for Node backends.",
    tags: ["best"],
  },
  {
    name: "Render Free",
    price: "Free (spins down)",
    desc: "Free tier spins down after 15 min inactivity. Upgrade to $7/mo for always-on. Docker supported.",
    tags: ["free"],
  },
];

export default function App() {
  const [languages, setLanguages] = useState([]);
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(DEFAULT_SNIPPETS.python);
  const [stdin, setStdin] = useState("");
  const [showStdin, setShowStdin] = useState(false);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [broMode, setBroMode] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState("");
  const [execTime, setExecTime] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showHosting, setShowHosting] = useState(false);
  const outputRef = useRef(null);

  useEffect(() => {
    document.body.setAttribute("data-theme", darkMode ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    axios.get(`${API_BASE}/api/languages`)
      .then((res) => setLanguages(res.data))
      .catch(() => setLanguages(Object.keys(DEFAULT_SNIPPETS)));
  }, []);

  const handleLangChange = (e) => {
    const lang = e.target.value;
    setLanguage(lang);
    setCode(DEFAULT_SNIPPETS[lang] || "");
    setOutput(""); setError(""); setAiResponse(""); setExecTime(null);
  };

  const runCode = async () => {
    setRunning(true); setOutput(""); setError(""); setAiResponse(""); setExecTime(null);
    const t0 = Date.now();
    try {
      const res = await axios.post(`${API_BASE}/api/run`, { language, code, stdin });
      setOutput(res.data.stdout || "");
      setError(res.data.stderr || "");
      setExecTime(((Date.now() - t0) / 1000).toFixed(2));
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong running your code.");
    } finally {
      setRunning(false);
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  };

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runCode(); }
      if (e.key === "Escape") setShowHosting(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [code, language, stdin]);

  const copyOutput = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const clearAll = () => {
    setOutput(""); setError(""); setAiResponse(""); setExecTime(null); setStdin("");
  };

  const askAI = async (mode) => {
    setAiLoading(true); setAiResponse("");
    try {
      const res = await axios.post(`${API_BASE}/api/ai`, { language, code, stdout: output, stderr: error, mode });
      if (mode === "fix") {
        setCode(res.data.result);
        setAiResponse("✅ Code patched by AI. Hit Run to test it!");
      } else {
        setAiResponse(res.data.result);
      }
    } catch (err) {
      setAiResponse(err.response?.data?.error || "AI couldn't respond. Try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const stdinLineCount = stdin.trim() ? stdin.trim().split("\n").length : 0;

  return (
    <div className="app">
      {/* ── HEADER ── */}
      <header className="header">
        <div className="logo">
          <div className="logo-dots">
            <span className="logo-dot logo-dot-r" />
            <span className="logo-dot logo-dot-y" />
            <span className="logo-dot logo-dot-g" />
          </div>
          <span className="logo-text">compile<span className="logo-accent">-on-the-go</span><span className="cursor-blink">_</span></span>
        </div>

        <div className="header-controls">
          <button className="theme-btn" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "☀️ light" : "🌙 dark"}
          </button>
          <div className="bro-toggle">
            <span>bro mode</span>
            <label className="switch">
              <input type="checkbox" checked={broMode} onChange={() => setBroMode(!broMode)} />
              <span className="slider" />
            </label>
            <span className="bro-emoji">{broMode ? "😎" : "🧑‍💻"}</span>
          </div>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main className="main">
        {/* LEFT — Code Editor */}
        <section className="editor-panel">
          <div className="toolbar">
            <select value={language} onChange={handleLangChange}>
              {(languages.length ? languages : Object.keys(DEFAULT_SNIPPETS)).map((lang) => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
            <div className="toolbar-right">
              <button className="clear-btn" onClick={clearAll}>✕ clear</button>
              <button className="run-btn" onClick={runCode} disabled={running} title="Ctrl+Enter">
                {running ? <><span className="spinner" /> running…</> : <>▶ run</>}
              </button>
            </div>
          </div>
          <div className="run-hint">ctrl / cmd + enter to run</div>

          <div className="editor-wrap">
            <CodeMirror
              value={code}
              height="100%"
              theme={makeTheme(darkMode)}
              extensions={[LANG_EXTENSIONS[language]?.() ?? []]}
              onChange={(value) => setCode(value)}
              basicSetup={{ lineNumbers: true, foldGutter: true, autocompletion: true, bracketMatching: true, closeBrackets: true, highlightActiveLine: true }}
            />
          </div>
        </section>

        {/* RIGHT — Terminal Output + stdin + AI */}
        <section className="output-panel" ref={outputRef}>
          {/* Terminal window */}
          <div className="terminal-window">
            <div className="terminal-titlebar">
              <span className="t-dot t-dot-r" /><span className="t-dot t-dot-y" /><span className="t-dot t-dot-g" />
              <span className="terminal-title">output</span>
              <div className="terminal-actions">
                {execTime && <span className="exec-time">⏱ {execTime}s</span>}
                {output && <button className="copy-btn" onClick={copyOutput}>{copied ? "✓ copied" : "copy"}</button>}
              </div>
            </div>
            <pre className="stdout">
              {running
                ? <span className="running-pulse">● running…</span>
                : output
                  ? output
                  : <span className="placeholder-text">// run your code — output appears here</span>
              }
            </pre>
            {error && (
              <>
                <div className="error-divider"><span>! error</span></div>
                <pre className="stderr">{error}</pre>
              </>
            )}
          </div>

          {/* Stdin — integrated, collapsible */}
          <div className="stdin-integrated">
            <button className={`stdin-toggle ${showStdin ? "open" : ""}`} onClick={() => setShowStdin(!showStdin)}>
              <span className="prompt-chevron">&gt;_</span>
              program input (stdin)
              {stdinLineCount > 0 && (
                <span className="stdin-badge">{stdinLineCount} line{stdinLineCount !== 1 ? "s" : ""}</span>
              )}
              <span className="stdin-arrow">{showStdin ? "▲" : "▼"}</span>
            </button>
            {showStdin && (
              <div className="stdin-body">
                <p className="stdin-hint">
                  Does your code call <code>input()</code>, <code>Scanner</code>, or <code>scanf</code>?
                  Type each expected value on its own line, in order.
                </p>
                <textarea
                  className="stdin-input"
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder={"e.g.\nAlice\n25"}
                />
              </div>
            )}
          </div>

          {/* AI buttons */}
          {(error || output) && (
            <div className="ai-buttons">
              <button className="ai-btn" disabled={aiLoading} onClick={() => askAI(broMode ? "bro" : "normal")}>
                {aiLoading ? "thinking…" : broMode ? "🤙 ask bro ai" : "🤖 debug with ai"}
              </button>
              {error && (
                <button className="ai-btn fix-btn" disabled={aiLoading} onClick={() => askAI("fix")}>
                  {aiLoading ? "fixing…" : "🛠️ auto-fix"}
                </button>
              )}
            </div>
          )}

          {aiResponse && (
            <div className={`ai-response ${broMode ? "bro" : ""}`}>
              <div className="ai-label">{broMode ? "bro ai 🤙" : "ai assistant"}</div>
              <div className="ai-text">{aiResponse}</div>
            </div>
          )}
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="footer">
        react + node · piston · groq · press <span className="footer-key">ctrl+enter</span> to run
      </footer>

      {/* ── HOSTING FAB (bottom-right) ── */}
      <button className="hosting-fab" onClick={() => setShowHosting(true)}>
        <span className="hosting-fab-dot" />
        💡 Want cheap hosting?
      </button>

      {/* ── HOSTING MODAL ── */}
      {showHosting && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowHosting(false)}>
          <div className="modal">
            <div className="modal-header">
              <div>
                <div className="modal-title">🚀 Hosting & Server Pricing</div>
                <div className="modal-sub">Cheapest options to host your own compiler, frontend, or backend</div>
              </div>
              <button className="modal-close" onClick={() => setShowHosting(false)}>✕</button>
            </div>
            <div className="modal-body">
              {HOSTING_PLANS.map((plan, i) => (
                <div className="hosting-card" key={i}>
                  <div className="hosting-card-top">
                    <span className="hosting-card-name">{plan.name}</span>
                    <span className="hosting-card-price">{plan.price}</span>
                  </div>
                  <div className="hosting-card-desc">{plan.desc}</div>
                  <div>
                    {plan.tags.map((t) => (
                      <span key={t} className={`hosting-tag tag-${t}`}>{t}</span>
                    ))}
                  </div>
                </div>
              ))}

              <div className="modal-divider" />

              <div className="dev-card">
                <div className="dev-card-info">
                  <div className="dev-card-title">Need help setting this up?</div>
                  <div className="dev-card-sub">DM the developer — hosting setup, deployment help, custom pricing</div>
                </div>
                <a
                  className="dev-insta-btn"
                  href="https://instagram.com/anshullsajwan"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  📸 @anshullsajwan
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
