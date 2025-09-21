module.exports = [
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[project]/src/components/Terminal.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Terminal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
"use client";
;
;
const initialPrompt = "$ ";
// Helper to find a node by path
function findNodeByPath(root, path) {
    let node = root;
    for (const part of path){
        if (node.type !== "dir" || !node.children) return null;
        const found = node.children.find((c)=>c.name === part && c.type === "dir");
        if (!found) return null;
        node = found;
    }
    return node;
}
function Terminal() {
    // Virtual file system root
    const [fsRoot] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        name: "~",
        type: "dir",
        children: [
            {
                name: "documents",
                type: "dir",
                children: []
            },
            {
                name: "readme.txt",
                type: "file"
            }
        ],
        parent: null
    });
    const [cwd, setCwd] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]); // path as array
    const [lines, setLines] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([
        {
            type: "output",
            value: "Welcome to the Web Terminal! Type 'help' to get started."
        },
        {
            type: "input",
            value: initialPrompt
        }
    ]);
    const [currentInput, setCurrentInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const inputRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    // Get current directory node
    const getCwdNode = ()=>findNodeByPath(fsRoot, cwd) || fsRoot;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        inputRef.current?.focus();
    }, [
        lines
    ]);
    // Command handlers
    const handleCommand = (cmd)=>{
        const args = cmd.split(" ").filter(Boolean);
        const command = args[0];
        const rest = args.slice(1);
        const cwdNode = getCwdNode();
        switch(command){
            case "help":
                return "Available commands: help, echo, clear, ls, cd, mkdir, rm";
            case "echo":
                return rest.join(" ");
            case "clear":
                setLines([]);
                return null;
            case "ls":
                {
                    if (cwdNode.type !== "dir" || !cwdNode.children) return "Not a directory.";
                    if (cwdNode.children.length === 0) return "";
                    return cwdNode.children.map((c)=>c.name + (c.type === "dir" ? "/" : "")).join("  ");
                }
            case "cd":
                {
                    if (rest.length === 0 || rest[0] === "~") {
                        setCwd([]);
                        return null;
                    }
                    let targetPath = [
                        ...cwd
                    ];
                    const part = rest[0];
                    if (part === "..") {
                        if (targetPath.length > 0) targetPath.pop();
                    } else {
                        const node = findNodeByPath(fsRoot, [
                            ...cwd,
                            part
                        ]);
                        if (!node || node.type !== "dir") return `cd: no such directory: ${part}`;
                        targetPath.push(part);
                    }
                    setCwd(targetPath);
                    return null;
                }
            case "mkdir":
                {
                    if (rest.length === 0) return "mkdir: missing directory name";
                    const name = rest[0];
                    if (cwdNode.type !== "dir" || !cwdNode.children) return "Not a directory.";
                    if (cwdNode.children.find((c)=>c.name === name)) return `mkdir: cannot create directory '${name}': File exists`;
                    cwdNode.children.push({
                        name,
                        type: "dir",
                        children: [],
                        parent: cwdNode
                    });
                    return null;
                }
            case "rm":
                {
                    if (rest.length === 0) return "rm: missing file or directory name";
                    const name = rest[0];
                    if (cwdNode.type !== "dir" || !cwdNode.children) return "Not a directory.";
                    const idx = cwdNode.children.findIndex((c)=>c.name === name);
                    if (idx === -1) return `rm: cannot remove '${name}': No such file or directory`;
                    cwdNode.children.splice(idx, 1);
                    return null;
                }
            default:
                return `Command not found: ${cmd}`;
        }
    };
    const handleInput = (e)=>{
        e.preventDefault();
        const cmd = currentInput.trim();
        if (!cmd) return;
        setLines((prev)=>[
                ...prev,
                {
                    type: "input",
                    value: initialPrompt + cmd
                }
            ]);
        const output = handleCommand(cmd);
        if (output !== null) {
            setLines((prev)=>[
                    ...prev,
                    {
                        type: "output",
                        value: output
                    },
                    {
                        type: "input",
                        value: initialPrompt
                    }
                ]);
        } else {
            setLines((prev)=>[
                    ...prev,
                    {
                        type: "input",
                        value: initialPrompt
                    }
                ]);
        }
        setCurrentInput("");
    };
    // Show current path in prompt
    const prompt = ()=>`$ ${cwd.length === 0 ? "~" : "~" + "/" + cwd.join("/")}` + " $ ";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "bg-black text-green-400 rounded-lg p-4 w-full max-w-2xl min-h-[400px] font-mono shadow-lg overflow-y-auto border border-green-700 transition-all duration-200 sm:min-h-[500px]",
        children: lines.map((line, idx)=>line.type === "input" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "select-none",
                        children: prompt()
                    }, void 0, false, {
                        fileName: "[project]/src/components/Terminal.tsx",
                        lineNumber: 139,
                        columnNumber: 13
                    }, this),
                    idx === lines.length - 1 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                        onSubmit: handleInput,
                        className: "flex-1",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                            ref: inputRef,
                            className: "bg-transparent border-none outline-none text-green-400 w-full caret-green-400",
                            value: currentInput,
                            onChange: (e)=>setCurrentInput(e.target.value),
                            autoFocus: true,
                            spellCheck: false,
                            "aria-label": "Terminal input"
                        }, void 0, false, {
                            fileName: "[project]/src/components/Terminal.tsx",
                            lineNumber: 142,
                            columnNumber: 17
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/Terminal.tsx",
                        lineNumber: 141,
                        columnNumber: 15
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: line.value.replace(initialPrompt, "")
                    }, void 0, false, {
                        fileName: "[project]/src/components/Terminal.tsx",
                        lineNumber: 153,
                        columnNumber: 15
                    }, this)
                ]
            }, idx, true, {
                fileName: "[project]/src/components/Terminal.tsx",
                lineNumber: 138,
                columnNumber: 11
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "pl-4 text-green-300 whitespace-pre-wrap",
                children: line.value
            }, idx, false, {
                fileName: "[project]/src/components/Terminal.tsx",
                lineNumber: 157,
                columnNumber: 11
            }, this))
    }, void 0, false, {
        fileName: "[project]/src/components/Terminal.tsx",
        lineNumber: 135,
        columnNumber: 5
    }, this);
}
}),
"[project]/node_modules/next/dist/server/route-modules/app-page/module.compiled.js [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
;
else {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    else {
        if ("TURBOPACK compile-time truthy", 1) {
            if ("TURBOPACK compile-time truthy", 1) {
                module.exports = __turbopack_context__.r("[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)");
            } else //TURBOPACK unreachable
            ;
        } else //TURBOPACK unreachable
        ;
    }
} //# sourceMappingURL=module.compiled.js.map
}),
"[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/server/route-modules/app-page/module.compiled.js [app-ssr] (ecmascript)").vendored['react-ssr'].ReactJsxDevRuntime; //# sourceMappingURL=react-jsx-dev-runtime.js.map
}),
"[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/server/route-modules/app-page/module.compiled.js [app-ssr] (ecmascript)").vendored['react-ssr'].React; //# sourceMappingURL=react.js.map
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__a11f83b7._.js.map