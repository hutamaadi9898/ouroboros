import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

project = Path(__file__).resolve().parents[1]
default_home = Path(os.environ.get("CODEX_HOME", Path.home() / ".codex"))
default_installer = default_home / "skills" / ".system" / "skill-installer" / "scripts" / "install-skill-from-github.py"
parser = argparse.ArgumentParser()
parser.add_argument("--installer", type=Path, default=default_installer)
parser.add_argument("--list", action="store_true")
options = parser.parse_args()
manifest = json.loads((project / "design-skills.json").read_text(encoding="utf-8"))
if not options.list and not options.installer.is_file():
    parser.error("Codex skill installer not found. Pass its path with --installer.")
destination = project / ".agents" / "skills"
for package in manifest:
    names = [Path(path).name for path in package["paths"]]
    if options.list:
        print(f"{package['repo']} @ {package['ref']}: {', '.join(names)}")
        continue
    pending = [path for path in package["paths"] if not (destination / Path(path).name).exists()]
    if not pending:
        continue
    subprocess.run([
        sys.executable, str(options.installer), "--repo", package["repo"],
        "--ref", package["ref"], "--dest", str(destination), "--path", *pending
    ], check=True)
