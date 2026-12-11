import os
import sys
import zipfile
import subprocess
from datetime import datetime

REPO_URL = "https://github.com/EZreal-4881/ff1-remake.git"
ZIP_NAME = "FF1Remake-Patch-GitHub.zip"

EXCLUDED_DIRS = {".git", "node_modules", "android", "__pycache__"}
EXCLUDED_EXTS = {".zip", ".pyc"}

GITIGNORE_CONTENT = """node_modules/
android/
__pycache__/
*.pyc
*.zip
.DS_Store
"""

def run(cmd, check=True):
    print(f"$ {cmd}")
    res = subprocess.run(cmd, shell=True)
    if check and res.returncode != 0:
        print(f"\n[ERROR] Perintah gagal (kode {res.returncode}): {cmd}")
        sys.exit(res.returncode)
    return res.returncode

def ensure_gitignore():
    with open(".gitignore", "w", encoding="utf-8") as f:
        f.write(GITIGNORE_CONTENT)

def build_zip():
    dl_dir = os.path.expanduser("~/storage/downloads")
    out_dir = dl_dir if os.path.isdir(dl_dir) else os.path.abspath("..")
    zip_path = os.path.join(out_dir, ZIP_NAME)
    file_count = 0
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk("."):
            dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS]
            for fn in files:
                if any(fn.endswith(ext) for ext in EXCLUDED_EXTS):
                    continue
                full_path = os.path.join(root, fn)
                rel_path = os.path.relpath(full_path, ".")
                zf.write(full_path, rel_path)
                file_count += 1
    size_kb = os.path.getsize(zip_path) / 1024
    print(f"[OK] Paket ZIP siap: {zip_path} ({file_count} file, {size_kb:.1f} KB)")

def ensure_git_ready():
    cwd = os.getcwd()
    run(f'git config --global --add safe.directory "{cwd}"', check=False)
    run("git config --global credential.helper store", check=False)
    if not os.path.isdir(".git"):
        run("git init")
        run("git branch -M main")
    name_check = subprocess.run("git config user.name", shell=True, capture_output=True, text=True)
    if not name_check.stdout.strip():
        run('git config user.name "EZreal-4881"')
    email_check = subprocess.run("git config user.email", shell=True, capture_output=True, text=True)
    if not email_check.stdout.strip():
        run('git config user.email "EZreal-4881@users.noreply.github.com"')
    remote_check = subprocess.run("git remote get-url origin", shell=True, capture_output=True, text=True)
    if remote_check.returncode != 0:
        run(f"git remote add origin {REPO_URL}")
    elif remote_check.stdout.strip() != REPO_URL:
        run(f"git remote set-url origin {REPO_URL}")

def push_github(commit_msg=None):
    ensure_gitignore()
    ensure_git_ready()
    run("git add .")
    status = subprocess.run("git status --porcelain", shell=True, capture_output=True, text=True)
    if status.stdout.strip():
        if not commit_msg:
            default_msg = f"Update FF1 Remake ({datetime.now().strftime('%Y-%m-%d %H:%M')})"
            user_msg = input(f"Pesan commit [{default_msg}]: ").strip()
            commit_msg = user_msg or default_msg
        safe_msg = commit_msg.replace('"', "'")
        run(f'git commit -m "{safe_msg}"')
    else:
        print("[INFO] Tidak ada perubahan file baru untuk di-commit.")
    run("git push -u origin main")
    print("\n[SUKSES] Kode sudah terkirim ke GitHub. Cek tab Actions untuk unduh APK.")

def pull_github():
    ensure_git_ready()
    run("git pull origin main --rebase")
    print("[SUKSES] Proyek lokal sudah sinkron dengan GitHub.")

def main():
    ensure_gitignore()
    if len(sys.argv) > 1:
        msg = " ".join(sys.argv[1:])
        build_zip()
        push_github(msg)
        return
    print("=== FF1 REMAKE — DEPLOY & PATCH MANAGER ===")
    print(f"Target Repo : {REPO_URL}")
    print("1. Buat ZIP di Download + Push ke GitHub (Auto Build APK)")
    print("2. Buat ZIP di Download saja (Backup / Upload Manual)")
    print("3. Pull / Ambil update terbaru dari GitHub")
    choice = input("Pilih [1/2/3]: ").strip()
    if choice == "1":
        build_zip()
        push_github()
    elif choice == "2":
        build_zip()
    elif choice == "3":
        pull_github()
    else:
        print("Dibatalkan.")

if __name__ == "__main__":
    main()
