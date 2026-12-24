"""Build the Windows x64 desktop app. Run with Python 3.12 or later."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
NAME = "同屏直播墙-软件版"
VERSION = "1.1.0"
PYTHON = ("https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip",
          "4acbed6dd1c744b0376e3b1cf57ce906f9dc9e95e68824584c8099a63025a3c3")
WEBVIEW = ("https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/"
           "microsoft.web.webview2.1.0.2903.40.nupkg",
           "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74")


def fetch(name, spec):
    dest = CACHE / name
    url, checksum = spec
    if not dest.exists():
        with urllib.request.urlopen(url, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != checksum:
            raise ValueError(f"Checksum mismatch: {name}")
        dest.write_bytes(data)
    if hashlib.sha256(dest.read_bytes()).hexdigest() != checksum:
        raise ValueError(f"Remove invalid cache file: {dest}")
    return dest


def run(*args, cwd=ROOT):
    subprocess.run([str(x) for x in args], cwd=cwd, check=True)


def build(stage, nsis):
    payload = stage / NAME
    app = payload / "程序文件"
    app.mkdir(parents=True)
    shutil.copy(ROOT / "docs/使用说明.txt", payload)
    for name in ("player.js", "server.py"):
        shutil.copy(ROOT / "src" / name, app)
    for name in ("mpeg.js", "mpeg-license.txt", "hls-license.txt"):
        shutil.copy(ROOT / "vendor" / name, app)
    template = (ROOT / "src/index.html").read_text("utf8")
    marker = "/* @include hls.min.js */"
    if template.count(marker) != 1:
        raise ValueError("Missing HLS script marker")
    html = template.replace(marker, (ROOT / "vendor/hls.min.js").read_text("utf8"))
    (app / "index.html").write_text(html, "utf8")

    with ZipFile(fetch("python.zip", PYTHON)) as archive:
        archive.extractall(app / "runtime")
    with ZipFile(fetch("wv.zip", WEBVIEW)) as archive:
        for name in ("Core", "WinForms"):
            dll = f"Microsoft.Web.WebView2.{name}.dll"
            (app / dll).write_bytes(archive.read("lib/net462/" + dll))
        (app / "WebView2Loader.dll").write_bytes(
            archive.read("runtimes/win-x64/native/WebView2Loader.dll"))
        (app / "WebView2-LICENSE.txt").write_bytes(archive.read("LICENSE.txt"))
    run(sys.executable, "-m", "pip", "install", "--disable-pip-version-check",
        "--no-compile", "--only-binary=:all:", "--no-deps", "--python-version", "3.12",
        "--platform", "win_amd64", "--implementation", "cp", "--abi", "cp312",
        "-r", ROOT / "requirements.txt", "--target", app / "lib")
    csc = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
    common = [csc, "/nologo", "/nowarn:0649", "/target:winexe", "/platform:x64",
              "/codepage:65001", "/win32icon:" + str(ROOT / "installer/wall.ico")]
    launcher = payload / "同屏直播墙.exe"
    run(*common, "/out:" + str(launcher), ROOT / "src/Launcher.cs")
    run(*common, "/out:" + str(app / "LiveWall.exe"), "/r:System.Web.Extensions.dll",
        "/r:" + str(app / "Microsoft.Web.WebView2.Core.dll"),
        "/r:" + str(app / "Microsoft.Web.WebView2.WinForms.dll"), ROOT / "src/Host.cs")
    run(launcher, "--check", cwd=payload)
    if not nsis:
        return

    shutil.copy(ROOT / "installer/live.nsi", stage)
    shutil.copy(ROOT / "installer/wall.ico", stage)
    paths = sorted(payload.rglob("*"), key=lambda f: (-len(f.parts), str(f)))
    lines = []
    for f in paths:
        name = str(f.relative_to(payload)).replace("$", "$$")
        action = "RMDir" if f.is_dir() else "Delete"
        lines.append(f'{action} "$INSTDIR\\{name}"')
    (stage / "files.nsh").write_text("\n".join(lines) + "\n", "utf-8-sig")
    size = sum(f.stat().st_size for f in paths if f.is_file()) // 1024 + 256
    (stage / "size.nsh").write_text(f"!define SIZE {size}\n", "utf-8-sig")
    run(nsis, "/V2", "live.nsi", cwd=stage)
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    print(shutil.copy(stage / f"{NAME}-安装程序-{VERSION}-x64.exe", dist))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--installer", action="store_true")
    parser.add_argument("--nsis", default="makensis.exe")
    args = parser.parse_args()
    CACHE.mkdir(exist_ok=True)
    out = ROOT / "build"
    out.mkdir(exist_ok=True)
    stage = Path(tempfile.mkdtemp(dir=out, prefix="wall-"))
    print("Build directory:", stage, flush=True)
    build(stage, args.nsis if args.installer else None)
    print("Ready:", stage / NAME / "同屏直播墙.exe")
