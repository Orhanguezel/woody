"""Install the minimum traversal permissions for the two Nginx aliases."""
import os
import pwd
import stat
import sys
from pathlib import Path

root = Path(sys.argv[1])
web = pwd.getpwnam(sys.argv[2])
changes = []


def queue(path, directory, mode, group=None):
    info = path.lstat()
    valid = stat.S_ISDIR(info.st_mode) if directory else (
        stat.S_ISREG(info.st_mode) and info.st_nlink == 1
    )
    if not valid:
        raise SystemExit(f"Unexpected media path: {path.name}")
    changes.append((path, group, mode))


# PM2 runs as the owner of the production environment files. Never expose
# these to the web server when enabling traversal of the parent directories.
for app in ("backend", "frontend"):
    folder = root / app
    if folder.is_symlink():
        raise SystemExit("Unexpected application symlink")
    for name in (".env", ".env.local", ".env.production", ".env.production.local"):
        env = folder / name
        if os.path.lexists(env):
            if env.lstat().st_uid != os.geteuid():
                raise SystemExit("Check application environment owner")
            queue(env, False, 0o600)

for relative in ("backend", "frontend", "frontend/public"):
    queue(root / relative, True, 0o710, web.pw_gid)

# Only public directories and explicit branding assets. Never recurse
# through customer uploads or grant the web server write permission.
for relative in ("backend/uploads", "backend/uploads/brand", "frontend/public/media"):
    folder = root / relative
    if not os.path.lexists(folder):
        continue
    info = folder.lstat()
    if not stat.S_ISDIR(info.st_mode):
        raise SystemExit("Unexpected public directory")
    if not (info.st_mode & stat.S_IXOTH):
        queue(folder, True, 0o710, web.pw_gid)

brand = root / "backend/uploads/brand"
for name in ("favicon.svg", "apple-touch-icon.png", "favicon-64.png", "favicon-512.png",
             "logo-primary-1024.png", "logo-dark.svg", "logo-white.svg", "logo-icon.svg",
             "logo-primary-512.png", "logo-white-1024.png"):
    asset = brand / name
    if os.path.lexists(asset):
        info = asset.lstat()
        if not (info.st_mode & stat.S_IROTH) or stat.S_ISLNK(info.st_mode):
            queue(asset, False, 0o640, web.pw_gid)

for path, group, mode in changes:
    if group is not None and path.stat().st_gid != group:
        os.chown(path, -1, group)
    if stat.S_IMODE(path.stat().st_mode) != mode:
        os.chmod(path, mode)

