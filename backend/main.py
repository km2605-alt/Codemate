# ...existing code...

import requests
import os
from dotenv import load_dotenv
load_dotenv()
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
import shlex
import subprocess
import uuid
import psutil
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict

app = FastAPI()
"""
This FastAPI app exposes OpenAPI (Swagger UI) documentation at /docs and the OpenAPI schema at /openapi.json by default.
No changes are needed to enable OpenAPI; FastAPI provides it automatically unless explicitly disabled.
"""
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Session state: maps session_id to cwd
sessions: Dict[str, str] = {}
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
SANDBOX_DIR = os.path.join(PROJECT_ROOT, "sandbox")
os.makedirs(SANDBOX_DIR, exist_ok=True)

OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "AIzaSyDW5Qh34wMf4AzEPghNvbcH9wEiejxG6nk")


class NLPRequest(BaseModel):
    query: str


from typing import List

class NLPResponse(BaseModel):
    commands: List[str] = []
    error: str = ""


@app.post("/api/nlp", response_model=NLPResponse)
def nlp_to_command(req: NLPRequest):
    """
    Takes a natural language query and returns a list of shell command suggestions using Gemini API.
    """
    if not GEMINI_API_KEY:
        return NLPResponse(commands=[], error="Gemini API key not set.")
    prompt = f"Convert this natural language instruction to a Linux shell command. Only output the command, nothing else.\nInstruction: {req.query}\nCommand:"
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
    headers = {
        "Content-Type": "application/json",
        "X-goog-api-key": GEMINI_API_KEY
    }
    data = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ]
    }
    try:
        response = requests.post(url, headers=headers, json=data, timeout=10)
        result = response.json()
        print("[Gemini API raw response]", result)
        # Collect all candidate suggestions
        commands = []
        if "candidates" in result and result["candidates"]:
            for cand in result["candidates"]:
                if (
                    "content" in cand and
                    "parts" in cand["content"] and
                    cand["content"]["parts"] and
                    "text" in cand["content"]["parts"][0]
                ):
                    cmd = cand["content"]["parts"][0]["text"].strip().split("\n")[0].strip()
                    if cmd and cmd not in commands:
                        commands.append(cmd)
        if commands:
            return NLPResponse(commands=commands)
        else:
            return NLPResponse(commands=[], error="No command generated.")
    except Exception as e:
        print("[Gemini API error]", str(e))
        return NLPResponse(commands=[], error=str(e))


class CommandRequest(BaseModel):
    command: str
    session: str


class CommandResponse(BaseModel):
    output: str
    cwd: str
    error: str = ""


@app.post("/api/terminal", response_model=CommandResponse)
def run_command(req: CommandRequest):
    # Always initialize these to safe defaults
    session_id = getattr(req, 'session', None)
    command = getattr(req, 'command', None)
    cwd = SANDBOX_DIR
    if session_id and session_id in sessions:
        cwd = sessions.get(session_id, SANDBOX_DIR)
    # Only allow commands in sandbox
    if not cwd.startswith(SANDBOX_DIR):
        cwd = SANDBOX_DIR
    # Defensive: if command is None or empty, return error early
    if not command:
        return CommandResponse(output="", cwd=cwd, error="No command provided.")
    try:
        args = shlex.split(command)
        # Block dangerous commands
        forbidden = ["shutdown", "reboot", "sudo", "poweroff"]
        if args and args[0] in forbidden:
            return CommandResponse(output="", cwd=cwd, error="Command not allowed.")
        # Handle cd specially
        if args and args[0] == "cd":
            target = args[1] if len(args) > 1 else SANDBOX_DIR
            if target == "~":
                cwd = SANDBOX_DIR
            else:
                new_path = os.path.abspath(os.path.join(cwd, target))
                if os.path.isdir(new_path) and new_path.startswith(SANDBOX_DIR):
                    cwd = new_path
                else:
                    return CommandResponse(output="", cwd=cwd, error=f"cd: no such directory: {target}")
            sessions[session_id] = cwd
            return CommandResponse(output="", cwd=cwd)
        # Native support for common commands (cross-platform)
        if args and args[0] == "ls":
            try:
                files = os.listdir(cwd)
                output = "\n".join(files)
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"ls error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "pwd":
            output = cwd
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "echo":
            output = " ".join(args[1:])
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "mkdir":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="mkdir: missing operand")
            try:
                os.makedirs(os.path.join(cwd, args[1]), exist_ok=True)
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"mkdir error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "rm":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="rm: missing operand")
            target = os.path.join(cwd, args[1])
            try:
                if os.path.isdir(target):
                    import shutil
                    shutil.rmtree(target)
                elif os.path.isfile(target):
                    os.remove(target)
                else:
                    return CommandResponse(output="", cwd=cwd, error=f"rm: cannot remove '{args[1]}': No such file or directory")
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"rm error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "touch":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="touch: missing file operand")
            target = os.path.join(cwd, args[1])
            try:
                with open(target, "a"):
                    os.utime(target, None)
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"touch error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        if args and args[0] == "cat":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="cat: missing file operand")
            target = os.path.join(cwd, args[1])
            try:
                with open(target, "r") as f:
                    output = f.read()
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"cat error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # cp <src> <dst>
        if args and args[0] == "cp":
            if len(args) < 3:
                return CommandResponse(output="", cwd=cwd, error="cp: missing operand")
            src = os.path.join(cwd, args[1])
            dst = os.path.join(cwd, args[2])
            try:
                import shutil
                if os.path.isdir(src):
                    shutil.copytree(src, dst)
                else:
                    shutil.copy2(src, dst)
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"cp error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # mv <src> <dst>
        if args and args[0] == "mv":
            if len(args) < 3:
                return CommandResponse(output="", cwd=cwd, error="mv: missing operand")
            src = os.path.join(cwd, args[1])
            dst = os.path.join(cwd, args[2])
            try:
                import shutil
                shutil.move(src, dst)
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"mv error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # head [-n N] <file>
        if args and args[0] == "head":
            num_lines = 10
            file_arg_index = 1
            if len(args) >= 4 and args[1] == "-n":
                try:
                    num_lines = int(args[2])
                    file_arg_index = 3
                except Exception:
                    return CommandResponse(output="", cwd=cwd, error="head: invalid number of lines")
            if len(args) <= file_arg_index:
                return CommandResponse(output="", cwd=cwd, error="head: missing operand")
            try:
                with open(os.path.join(cwd, args[file_arg_index]), 'r') as f:
                    lines = []
                    for _ in range(num_lines):
                        line = f.readline()
                        if not line:
                            break
                        lines.append(line)
                output = "".join(lines)
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"head error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # tail <file>
        if args and args[0] == "tail":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="tail: missing operand")
            try:
                with open(os.path.join(cwd, args[1]), 'r') as f:
                    lines = f.readlines()[-10:]
                output = "".join(lines)
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"tail error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # grep <pattern> <file>
        if args and args[0] == "grep":
            if len(args) < 3:
                return CommandResponse(output="", cwd=cwd, error="grep: missing operand")
            pattern = args[1]
            try:
                with open(os.path.join(cwd, args[2]), 'r') as f:
                    matches = [line for line in f if pattern in line]
                output = "".join(matches)
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"grep error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # wc <file>
        if args and args[0] == "wc":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="wc: missing operand")
            try:
                with open(os.path.join(cwd, args[1]), 'r') as f:
                    text = f.read()
                lines = text.count('\n')
                words = len(text.split())
                chars = len(text)
                output = f"  {lines} {words} {chars} {args[1]}\n"
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"wc error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # whoami
        if args and args[0] == "whoami":
            import getpass
            output = getpass.getuser()
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # date
        if args and args[0] == "date":
            import datetime
            output = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # chmod <mode> <file>
        if args and args[0] == "chmod":
            if len(args) < 3:
                return CommandResponse(output="", cwd=cwd, error="chmod: missing operand")
            try:
                mode = int(args[1], 8)
                os.chmod(os.path.join(cwd, args[2]), mode)
                output = ""
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"chmod error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # du <file|dir>
        if args and args[0] == "du":
            if len(args) < 2:
                return CommandResponse(output="", cwd=cwd, error="du: missing operand")
            target = os.path.join(cwd, args[1])
            try:
                total = 0
                if os.path.isfile(target):
                    total = os.path.getsize(target)
                else:
                    for dirpath, dirnames, filenames in os.walk(target):
                        for f in filenames:
                            fp = os.path.join(dirpath, f)
                            if os.path.isfile(fp):
                                total += os.path.getsize(fp)
                output = f"{total} bytes\n"
            except Exception as e:
                return CommandResponse(output="", cwd=cwd, error=f"du error: {e}")
            sessions[session_id] = cwd
            return CommandResponse(output=output, cwd=cwd)
        # Run other commands
        try:
            proc = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=10)
            output = proc.stdout + proc.stderr
            # If command not found, subprocess returns a nonzero returncode and output is empty
            if proc.returncode != 0 and not output.strip():
                return CommandResponse(output="", cwd=cwd, error=f"Command not found: {args[0]}")
        except PermissionError:
            return CommandResponse(output="", cwd=cwd, error="Access denied: You do not have permission to perform this operation.")
        except FileNotFoundError:
            return CommandResponse(output="", cwd=cwd, error=f"Command not found: {args[0]}")
        except Exception as e:
            return CommandResponse(output="", cwd=cwd, error=f"Error: {e}")
        sessions[session_id] = cwd
        return CommandResponse(output=output, cwd=cwd)
    except Exception as e:
        # Always return a safe error with cwd and command
        return CommandResponse(output="", cwd=cwd, error=f"Parse error: {e}")
        if len(args) < 2:
            return CommandResponse(output="", cwd=cwd, error="mkdir: missing operand")
        try:
            os.makedirs(os.path.join(cwd, args[1]), exist_ok=True)
            output = ""
        except Exception as e:
            return CommandResponse(output="", cwd=cwd, error=f"mkdir error: {e}")
        sessions[session_id] = cwd
        return CommandResponse(output=output, cwd=cwd)
    if args and args[0] == "rm":
        if len(args) < 2:
            return CommandResponse(output="", cwd=cwd, error="rm: missing operand")
        target = os.path.join(cwd, args[1])
        try:
            if os.path.isdir(target):
                import shutil
                shutil.rmtree(target)
            elif os.path.isfile(target):
                os.remove(target)
            else:
                return CommandResponse(output="", cwd=cwd, error=f"rm: cannot remove '{args[1]}': No such file or directory")
            output = ""
        except Exception as e:
            return CommandResponse(output="", cwd=cwd, error=f"rm error: {e}")
        sessions[session_id] = cwd
        return CommandResponse(output=output, cwd=cwd)
    if args and args[0] == "touch":
        if len(args) < 2:
            return CommandResponse(output="", cwd=cwd, error="touch: missing file operand")
        target = os.path.join(cwd, args[1])
        try:
            with open(target, "a"):
                os.utime(target, None)
            output = ""
        except Exception as e:
            return CommandResponse(output="", cwd=cwd, error=f"touch error: {e}")
        sessions[session_id] = cwd
        return CommandResponse(output=output, cwd=cwd)
    if args and args[0] == "cat":
        if len(args) < 2:
            return CommandResponse(output="", cwd=cwd, error="cat: missing file operand")
        target = os.path.join(cwd, args[1])
        try:
            with open(target, "r") as f:
                output = f.read()
        except Exception as e:
            return CommandResponse(output="", cwd=cwd, error=f"cat error: {e}")
        sessions[session_id] = cwd
        return CommandResponse(output=output, cwd=cwd)
    # Run other commands
    try:
        proc = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=10)
        output = proc.stdout + proc.stderr
        # If command not found, subprocess returns a nonzero returncode and output is empty
        if proc.returncode != 0 and not output.strip():
            return CommandResponse(output="", cwd=cwd, error=f"Command not found: {args[0]}")
    except PermissionError:
        return CommandResponse(output="", cwd=cwd, error="Access denied: You do not have permission to perform this operation.")
    except FileNotFoundError:
        return CommandResponse(output="", cwd=cwd, error=f"Command not found: {args[0]}")
    except Exception as e:
        return CommandResponse(output="", cwd=cwd, error=f"Error: {e}")
    sessions[session_id] = cwd
    return CommandResponse(output=output, cwd=cwd)


@app.get("/api/session")
def get_session():
    session_id = str(uuid.uuid4())
    sessions[session_id] = SANDBOX_DIR
    return {"session": session_id, "cwd": SANDBOX_DIR}

@app.get("/api/monitor")
def monitor():
    return {
        "cpu": psutil.cpu_percent(),
        "memory": psutil.virtual_memory().percent,
        "processes": len(psutil.pids()),
    }
