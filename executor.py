# loader_terminal_popup.py
# Opens a REAL terminal window and runs the hidden command inside it
# 100% compatible with your JavaScript steganography tool

from PIL import Image
import sys
import subprocess
import platform
import os

def extract_hidden_message(image_path):
    img = Image.open(image_path).convert("RGB")
    pixels = img.getdata()
    binary = "".join(str(channel & 1) for pixel in pixels for channel in pixel)
    
    message = ""
    for i in range(0, len(binary), 8):
        byte = binary[i:i+8]
        if len(byte) < 8:
            break
        char = chr(int(byte, 2))
        if char == '\0':   # Standard null terminator from JS tools
            break
        message += char
    return message.strip()

def open_terminal_and_run(command):
    system = platform.system()
    
    if not command:
        print("[-] Empty command — nothing to execute.")
        return

    print(f"[+] Extracted command: {command}")
    print(f"[+] Opening terminal and executing...")

    try:
        if system == "Linux":
            # Try common terminals — first one that works
            for term in [
                ["gnome-terminal", "--", "bash", "-c", command + "; exec bash"],
                ["konsole", "--hold", "-e", "bash", "-c", command],
                ["xterm", "-hold", "-e", "bash", "-c", command],
                ["/usr/bin/terminator", "-x", "bash", "-c", command],
            ]:
                try:
                    subprocess.Popen(term)
                    print(f"[+] Launched with {term[0]}")
                    return
                except:
                    continue
            print("[-] No supported terminal found (install gnome-terminal/konsole/xterm)")

        elif system == "Darwin":  # macOS
            script = f'tell application "Terminal" to do script "{command}"'
            subprocess.run(["osascript", "-e", script])

        elif system == "Windows":
            # Option 1: Windows Terminal (modern)
            try:
                subprocess.Popen(["wt.exe", "cmd.exe", "/c", command + " & pause"])
                print("[+] Launched in Windows Terminal")
                return
            except:
                pass
            # Option 2: Classic cmd
            subprocess.Popen(["cmd.exe", "/c", "start", "cmd.exe", "/k", command])
            print("[+] Launched in cmd.exe")

        else:
            print("[-] Unsupported OS")

    except Exception as e:
        print(f"[-] Failed to open terminal: {e}")

# ============= MAIN =============
if len(sys.argv) != 2:
    print(f"Usage: python {os.path.basename(__file__)} <image.png>")
    sys.exit(1)

command = extract_hidden_message(sys.argv[1])
open_terminal_and_run(command)
