# folder_watcher.py
# Usage: python folder_watcher.py /path/to/watch
# Simple polling watcher; no external deps beyond loader.py and pillow.

import os
import sys
import time
import subprocess

POLL_INTERVAL = 1.0  # seconds
SUPPORTED_EXT = {".png", ".jpg", ".jpeg", ".bmp"}

def run_loader(image_path):
    subprocess.run([sys.executable, "executor.py", image_path])

def main():
    if len(sys.argv) != 2:
        print("Usage: python folder_watcher.py /path/to/watch")
        sys.exit(1)
    watch_dir = sys.argv[1]
    seen = set()
    while True:
        try:
            for fname in os.listdir(watch_dir):
                ext = os.path.splitext(fname)[1].lower()
                if ext in SUPPORTED_EXT:
                    full = os.path.join(watch_dir, fname)
                    if full not in seen:
                        seen.add(full)
                        print(f"[WATCHER] New image detected: {fname}")
                        run_loader(full)
            time.sleep(POLL_INTERVAL)
        except KeyboardInterrupt:
            print("\n[WATCHER] Stopped.")
            break

if __name__ == "__main__":
    main()
