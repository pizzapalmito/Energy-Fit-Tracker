"""Pick an available simulator by UDID on the disposable GitHub runner."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys

profile = sys.argv[1]
devices = json.loads(subprocess.check_output(
    ["xcrun", "simctl", "list", "devices", "available", "-j"]
))["devices"]
options = []
for runtime, entries in devices.items():
    if ".iOS-" not in runtime:
        continue
    version = tuple(map(int, runtime.split(".iOS-")[1].split("-")))
    for entry in entries:
        name = entry["name"]
        if not name.startswith("iPhone"):
            continue
        if profile == "compact":
            # Prefer a 375pt SE or mini. Fall back to a standard-size handset.
            if re.search("Max|Plus|Pro|Air", name):
                continue
            rank = 2 if "SE" in name or "mini" in name else 1
        else:
            if not name.endswith(" Pro"):
                continue
            rank = 1
        options.append((rank, version, name, entry["udid"]))
if not options:
    raise SystemExit(f"No suitable iPhone for {profile}. Available runtimes: {list(devices)}")
_, version, name, udid = max(options)
label = f"{name} / iOS {'.'.join(map(str, version))}"
print(f"Booting {label} ({udid})")
with open(os.environ["GITHUB_ENV"], "a") as env:
    print(f"SIM_ID={udid}", file=env)
    print(f"SIM_LABEL={label}", file=env)
Path(os.environ["RUNNER_TEMP"], "ios", "device.txt").write_text(label + "\n")
subprocess.run(["xcrun", "simctl", "boot", udid], check=True)
