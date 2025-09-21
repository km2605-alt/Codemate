"use client";
import { useCallback } from "react";
// Debounce helper
function debounce(fn: (...args: any[]) => void, delay: number) {
  let timer: any;
  return (...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
import React, { useState, useRef, useEffect } from "react";

interface TerminalLine {
  type: "input" | "output";
  value: string;
}

type FileSystemNode = {
  name: string;
  type: "dir" | "file";
  children?: FileSystemNode[];
  parent?: FileSystemNode | null;
};

const initialPrompt = "$ ";

// Helper to find a node by path
function findNodeByPath(root: FileSystemNode, path: string[]): FileSystemNode | null {
  let node: FileSystemNode = root;
  for (const part of path) {
    if (node.type !== "dir" || !node.children) return null;
    const found = node.children.find((c) => c.name === part && c.type === "dir");
    if (!found) return null;
    node = found;
  }
  return node;
}

export default function Terminal() {
  // Session and state
  const [session, setSession] = useState<string>("");
  const [cwd, setCwd] = useState<string>("");
  const [lines, setLines] = useState<TerminalLine[]>([
    { type: "output", value: "Welcome to the Web Terminal! Type 'help' to get started." },
    { type: "input", value: "" },
  ]);
  const [currentInput, setCurrentInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [completions, setCompletions] = useState<string[]>([]);
  const [inlineCompletion, setInlineCompletion] = useState<string>("");
  // Sidebar state for tree and expanded folders
  const [sidebarTree, setSidebarTree] = useState<any[]>([]); // [{ name, type, children? }]
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  // Fetch session on mount
  // Fetches and parses directory listing as tree using shell commands
  const fetchSidebarTree = async (path = ".", sess?: string) => {
    try {
      const res = await fetch("http://localhost:8000/api/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: `ls ${path}`, session: sess || session }),
      });
      const data = await res.json();
      if (data.output) {
        const names = data.output.split("\n").filter(Boolean);
        // For each entry, check if it's a directory
        const checks = await Promise.all(names.map(async (name: string) => {
          const checkRes = await fetch("http://localhost:8000/api/terminal", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ command: `test -d '${path === '.' ? name : path + '/' + name}' && echo dir || echo file`, session: sess || session }),
          });
          const checkData = await checkRes.json();
          return { name, type: checkData.output.trim() === 'dir' ? 'dir' : 'file' };
        }));
        return checks;
      }
      return [];
    } catch { return []; }
  };

  // Load root tree on mount and whenever cwd changes
  useEffect(() => {
    const load = async () => {
      // Show the actual contents of the sandbox directory as the root
      const items = await fetchSidebarTree(".", session);
      setSidebarTree(items);
    };
    load();
    // eslint-disable-next-line
  }, [cwd, session, lines]);

  useEffect(() => {
    fetch("http://localhost:8000/api/session")
      .then((res) => res.json())
      .then((data) => {
        setSession(data.session);
        setCwd(data.cwd);
      });
    // eslint-disable-next-line
  }, []);
  // Expand/collapse folder in sidebar
  const toggleFolder = async (path: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  // Fetch children for expanded folder
  const getFolderChildren = async (parentPath: string) => {
    return await fetchSidebarTree(parentPath);
  };

  // Render sidebar tree recursively
  const renderSidebarTree = (nodes: any[], parentPath = "") => (
    <ul className="text-xl">{/* increased font size */}
      {nodes.length === 0 ? (
        <li className="italic text-green-600">(empty)</li>
      ) : (
        nodes.map((node) => {
          const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;
          if (node.type === "dir") {
            const isOpen = expandedFolders.has(fullPath);
            return (
              <li key={fullPath}>
                <span
                  className="cursor-pointer select-none text-green-400"
                  style={{ display: "flex", alignItems: "center" }}
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (!isOpen) {
                      // Fetch children on expand
                      const children = await getFolderChildren(fullPath);
                      setSidebarTree((tree) => {
                        // Recursively update tree with children
                        const update = (nodes: any[], path: string[]): any[] => {
                          return nodes.map((n) => {
                            if (n.type === "dir" && [...path, n.name].join("/") === fullPath) {
                              return { ...n, children };
                            } else if (n.type === "dir" && n.children) {
                              return { ...n, children: update(n.children, [...path, n.name]) };
                            }
                            return n;
                          });
                        };
                        return update(tree, []);
                      });
                    }
                    toggleFolder(fullPath);
                  }}
                >
                  <span style={{ width: 18, display: "inline-block" }}>{isOpen ? "▼" : "▶"}</span>
                  <span role="img" aria-label="folder">📁</span> {node.name}
                </span>
                {isOpen && (!node.children || node.children.length === 0) && (
                  <span className="italic text-green-600" style={{ marginLeft: 18 }}>(empty)</span>
                )}
                {isOpen && node.children && renderSidebarTree(node.children, fullPath)}
              </li>
            );
          }
          // For files: no arrow, no gap, show file icon
          return (
            <li key={fullPath}>
              <span style={{ marginLeft: 18 }}><span role="img" aria-label="file">📄</span> {node.name}</span>
            </li>
          );
        })
      )}
    </ul>
  );

  // Fetch completions for files/dirs in cwd
  const fetchCompletions = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: "ls", session }),
      });
      const data = await res.json();
      if (data.output) {
        setCompletions(data.output.split("\n"));
      }
    } catch {}
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, [lines]);

  const shellCommands = [
    "ls", "cd", "pwd", "mkdir", "rm", "touch", "cat", "echo", "clear", "monitor",
    "cp", "mv", "head", "tail", "grep", "wc", "whoami", "date", "chmod", "du"
  ];


  const handleInput = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = currentInput.trim();
    if (!cmd) return;
    setHistory((prev) => [...prev, cmd]);
    setHistoryIndex(null);
    // Store the prompt string (with cwd) for this command
    const promptForThisCmd = (() => {
      const user = "user";
      const host = "codemate";
      let dir = "~";
      if (cwd) {
        const match = cwd.replace(/\\/g, "/").match(/\/sandbox(.*)$/);
        if (match) {
          dir = "~" + match[1];
        }
      }
      return `${user}@${host}:${dir}$ `;
    })();
    setLines((prev) => {
      const newLines = [...prev];
      if (newLines.length && newLines[newLines.length - 1].type === "input") {
        newLines[newLines.length - 1] = { type: "input", value: `${promptForThisCmd}${cmd}` };
      } else {
        newLines.push({ type: "input", value: `${promptForThisCmd}${cmd}` });
      }
      return newLines;
    });

    const cmdName = cmd.split(" ")[0];
    if (!shellCommands.includes(cmdName)) {
      // Treat as natural language query
      setLines((prev) => [...prev, { type: "output", value: "Interpreting: " + cmd }, { type: "input", value: "" }]);
      try {
        const nlpRes = await fetch("http://localhost:8000/api/nlp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: cmd }),
        });
        const nlpData = await nlpRes.json();
        if (nlpData.error) {
          setLines((prev) => [...prev, { type: "output", value: "NLP error: " + nlpData.error }, { type: "input", value: "" }]);
        } else if (nlpData.commands && nlpData.commands.length > 0) {
          const interpreted = nlpData.commands[0];
          setLines((prev) => [...prev, { type: "output", value: `→ ${interpreted}` }, { type: "input", value: "" }]);
          // If Gemini returns 'clear', handle it as a special case
          if (/^clear(\s|$)/i.test(interpreted) || /clear.*(terminal|screen)/i.test(interpreted)) {
            setLines([
              { type: "output", value: "Welcome to the Web Terminal! Type 'help' to get started." },
              { type: "input", value: "" },
            ]);
            setCurrentInput("");
            // Reset sidebar tree and collapse all
            const items = await fetchSidebarTree(".");
            setSidebarTree(items);
            setExpandedFolders(new Set());
            return;
          }
          // Now execute the interpreted command
          try {
            const res = await fetch("http://localhost:8000/api/terminal", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ command: interpreted, session }),
            });
            const data = await res.json();
            if (data.error) {
              setLines((prev) => [...prev, { type: "output", value: data.error }, { type: "input", value: "" }]);
            } else {
              setLines((prev) => [...prev, { type: "output", value: data.output }, { type: "input", value: "" }]);
              setCwd(data.cwd);
            }
          } catch (err) {
            setLines((prev) => [...prev, { type: "output", value: "Network error" }, { type: "input", value: "" }]);
          }
        } else {
          setLines((prev) => [...prev, { type: "output", value: "NLP: No command generated." }, { type: "input", value: "" }]);
        }
      } catch (err) {
        setLines((prev) => [...prev, { type: "output", value: "NLP network error" }, { type: "input", value: "" }]);
      }
      setCurrentInput("");
      return;
    }

    // Accept 'clear', 'clear the terminal', 'clear screen', etc.
    if (/^clear(\s|$)/i.test(cmd) || /clear.*(terminal|screen)/i.test(cmd)) {
      setLines([
        { type: "output", value: "Welcome to the Web Terminal! Type 'help' to get started." },
        { type: "input", value: "" },
      ]);
      setCurrentInput("");
      // Reset sidebar tree and collapse all
      const items = await fetchSidebarTree(".");
      setSidebarTree(items);
      setExpandedFolders(new Set());
      return;
    }
    if (cmd === "monitor") {
      // System monitoring command
      try {
        const res = await fetch("http://localhost:8000/api/monitor");
        const data = await res.json();
        const output = `CPU: ${data.cpu}%\nMemory: ${data.memory}%\nProcesses: ${data.processes}`;
        setLines((prev) => [...prev, { type: "output", value: output }, { type: "input", value: "" }]);
      } catch (err) {
        setLines((prev) => [...prev, { type: "output", value: "Monitor error" }, { type: "input", value: "" }]);
      }
      setCurrentInput("");
      return;
    }
    try {
      const res = await fetch("http://localhost:8000/api/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd, session }),
      });
      const data = await res.json();
      if (data.error) {
        setLines((prev) => [...prev, { type: "output", value: data.error }, { type: "input", value: "" }]);
      } else {
        setLines((prev) => [...prev, { type: "output", value: data.output }, { type: "input", value: "" }]);
        setCwd(data.cwd);
      }
    } catch (err) {
      setLines((prev) => [...prev, { type: "output", value: "Network error" }, { type: "input", value: "" }]);
      // Refresh sidebar tree
      const items = await fetchSidebarTree(".");
      setSidebarTree(items);
      setExpandedFolders(new Set());
    }
    setCurrentInput("");
  };

  // Show current path in prompt
  const prompt = () => {
    const user = "user";
    const host = "codemate";
    let dir = "~";
    if (cwd) {
      const sandboxRoot = "/sandbox";
      const match = cwd.replace(/\\/g, "/").match(/\/sandbox(.*)$/);
      if (match) {
        dir = "~" + match[1];
          // fetchCompletions(true); // removed invalid call
      }
    }
    return `${user}@${host}:${dir}$ `;
  };

  // Keyboard navigation for history
  const commands = [
    "ls", "cd", "pwd", "mkdir", "rm", "touch", "cat", "echo", "clear", "monitor"
  ];
  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHistoryIndex((prev) => {
        const idx = prev === null ? history.length - 1 : Math.max(0, prev - 1);
        setCurrentInput(history[idx] || "");
        return idx;
      });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHistoryIndex((prev) => {
        if (prev === null) return null;
        const idx = Math.min(history.length - 1, prev + 1);
        setCurrentInput(history[idx] || "");
        return idx === history.length ? null : idx;
      });
    } else if (e.key === "Tab") {
      e.preventDefault();
      // Only use inline shell/file completion
      if (inlineCompletion && inlineCompletion.startsWith(currentInput)) {
        setCurrentInput(inlineCompletion + (inlineCompletion.endsWith(" ") ? "" : " "));
        setInlineCompletion("");
      }
    }
  };

  return (
<div className="flex flex-row items-stretch justify-center w-full max-w-6xl gap-8">
  {/* Sidebar */}
  <aside className="bg-gray-900 border border-green-700 rounded-lg p-6 min-w-[260px] max-w-[320px] min-h-[600px] sm:min-h-[700px] shadow-2xl flex flex-col">
    <h2 className="text-green-300 text-lg font-bold mb-4">Workspace</h2>
    <div className="flex-1 overflow-y-auto pr-2 text-base">
      {renderSidebarTree(sidebarTree)}
    </div>
  </aside>

  {/* Terminal */}
  <div className="bg-black text-green-400 rounded-lg p-8 w-full max-w-4xl min-h-[600px] max-h-[700px] font-mono shadow-2xl overflow-y-auto border border-green-700 transition-all duration-200 sm:min-h-[700px] text-[1.25rem]">
    {lines.map((line, idx) =>
      line.type === "input" ? (
        <div key={idx} className="flex items-center">
          {idx === lines.length - 1 ? (
            <>
              <span className="select-none">{prompt()}</span>
              <form onSubmit={handleInput} className="flex-1" style={{ position: "relative" }}>
                <input
                  ref={inputRef}
                  className="bg-transparent border-none outline-none text-green-400 w-full caret-green-400"
                  value={currentInput}
                  onChange={(e) => {
                    setCurrentInput(e.target.value);
                    // Autocomplete as you type
                    const input = e.target.value.trim();
                    if (!input) {
                      setInlineCompletion("");
                      return;
                    }
                    let matches: string[] = [];
                    const parts = input.split(/\s+/);
                    if (parts.length === 1) {
                      matches = commands.filter((c) => c.startsWith(parts[0]));
                    } else if (parts.length > 1) {
                      const last = parts[parts.length - 1];
                      matches = completions.filter((c) => c.startsWith(last));
                      matches = matches.map((m) => parts.slice(0, -1).join(" ") + " " + m);
                    }
                    if (matches.length >= 1 && matches[0] !== input) {
                      setInlineCompletion(matches[0]);
                    } else {
                      setInlineCompletion("");
                    }
                  }}
                  onKeyDown={handleKeyDown}
                  autoFocus
                  spellCheck={false}
                  aria-label="Terminal input"
                  style={{ position: "relative", background: "transparent" }}
                />
                {/* Inline completion as ghost text */}
                {inlineCompletion && currentInput && inlineCompletion.startsWith(currentInput) && (
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      pointerEvents: "none",
                      color: "#a7f3d0",
                      opacity: 0.5,
                      fontFamily: "inherit",
                      fontSize: "inherit",
                      paddingLeft: `${currentInput.length}ch`,
                      whiteSpace: "pre"
                    }}
                  >
                    {inlineCompletion.slice(currentInput.length)}
                  </span>
                )}
              </form>
            </>
          ) : (
            <span>{line.value}</span>
          )}
        </div>
      ) : (
        <div key={idx} className="pl-4 text-green-300 whitespace-pre-wrap">{line.value}</div>
      )
    )}
  </div>
</div>

  );
}
