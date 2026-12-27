# GNOME TOTP Authenticator


A native TOTP (Time-Based One-Time Password) authenticator extension for the GNOME desktop. Access your two-factor authentication codes directly from the top panel — no separate app needed.

<p align="center">
  <img src="icons/shield-symbolic.svg" width="96" alt="GNOME TOTP Authenticator shield icon">
</p>

<p align="center">
  <a href="https://github.com/talhasiddique7/totp/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/talhasiddique7/totp/tests.yml?label=checks&logo=github" alt="Extension checks status"></a>
  <a href="#supported-gnome-versions"><img src="https://img.shields.io/badge/GNOME%20Shell-45%E2%80%9351-4A86CF?logo=gnome&logoColor=white" alt="Supported GNOME Shell versions 45 through 51"></a>
  <img src="https://img.shields.io/badge/runtime-GJS-3584E4?logo=gnome&logoColor=white" alt="GJS runtime">
  <img src="https://img.shields.io/badge/storage-GNOME%20Keyring-5E5C64?logo=gnome&logoColor=white" alt="GNOME Keyring storage">
  <img src="https://img.shields.io/badge/QR%20scanning-optional-F5A623" alt="Optional QR scanning">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--or--later-2D8A56" alt="GPL-3.0-or-later license"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/contributions-welcome-E95420" alt="Contributions welcome"></a>
</p>

<p align="center">
  <img src="images/thumbnail.jpeg" alt="GNOME TOTP Authenticator preview showing the top-panel dropdown and account dialog">
</p>

## ✨ Features

- **🔐 Live OTP Codes** — Auto-refreshing TOTP codes in a sleek dropdown panel
- **📷 QR Code Scanning** — Add accounts by capturing QR codes from your screen or webcam
- **⌨️ Manual Entry** — Enter secret keys manually with full configuration options
- **🔒 Secure Storage** — Secrets stored exclusively in GNOME Keyring (never on disk)
- **⏱ Countdown Timer** — Visual countdown arc with color transitions (blue → amber → red)
- **🔍 Search** — Quickly filter accounts when you have many
- **🏷 Account Logos** — Fetches and caches service favicons when a site URL is provided
- **🎨 Customizable** — Configurable fonts, popup width, and sort order
- **🛡 Screen Lock Integration** — Auto-closes popup when screen locks

## 📋 Requirements

| Requirement | Version |
|---|---|
| GNOME Shell | 45 or later |
| libsecret | Any (GNOME Keyring) |
| zbar-tools | Optional (for QR scanning) |
| gnome-screenshot | Optional (for screen QR capture) |

### Supported GNOME Versions

| GNOME Shell | 45 | 46 | 47 | 48 | 49 | 50 | 51 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Supported | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### Visual overview

```mermaid
flowchart LR
    Panel["GNOME top panel"] --> Extension["TOTP Authenticator"]
    Extension --> Codes["Local TOTP codes"]
    Extension --> Keyring["GNOME Keyring"]
    Extension --> QR["QR scanning<br/>optional"]
    Extension --> Logos["Service logos<br/>optional"]
```

The extension keeps code generation and account data local. Optional QR scanning and
logo fetching are separate conveniences; secrets remain in GNOME Keyring.

## 🚀 Installation

### Quick Install

```bash
git clone https://github.com/talhasiddique7/totp.git
cd totp
chmod +x install.sh
./install.sh
```

### Manual Install

```bash
# Build, install, and enable the release bundle
make package
gnome-extensions install --force dist/gnome-totp-authenticator@talhasiddique7.shell-extension.zip
gnome-extensions enable gnome-totp-authenticator@talhasiddique7
```

Then restart GNOME Shell:
- **Wayland**: Log out and log back in
- **X11**: Press `Alt+F2`, type `r`, press Enter

### Install QR Scanning Dependencies (Optional)

```bash
# Ubuntu / Debian
sudo apt install zbar-tools

# Fedora / RHEL
sudo dnf install zbar

# Arch Linux
sudo pacman -S zbar
```

## 📖 Usage

### Adding an Account

1. Click the 🔐 shield icon in the top panel
2. Click the **+** button
3. Choose **Scan QR Code** or **Enter Manually**

#### QR Code Scanning
- Click **Capture Screen Area** to select a QR code on your screen
- Or click **Use Camera** to scan with your webcam
- Review the detected account details and confirm

#### Manual Entry
- Enter the **Service Name** (e.g., GitHub)
- Enter the **Account** label (e.g., your email)
- Enter the **Secret Key** (Base32 format)
- Optionally adjust Algorithm, Digits, and Period

### Managing Accounts

- **Right-click** any account for options: Edit, Delete, Move Up, Move Down
- Accounts can be sorted by Manual order, Alphabetical, or Last Used

### Preferences

Open preferences via:
```bash
gnome-extensions prefs gnome-totp-authenticator@talhasiddique7
```

Or click the ⚙ gear icon in the popup header.

## 🔒 Security

- **Secrets** are stored exclusively in **GNOME Keyring** — never written to disk
- **Local code generation** — TOTP generation stays local; optional logo fetching only downloads service favicons
- **Screen lock integration** — popup closes when the screen locks
- **Clipboard access** — clicking an account's Copy button writes its current one-time code to the clipboard. The extension does not read or monitor clipboard contents.
- **No logging** — secrets are never printed to console or journal

## 🛠 Configuration

| Setting | Default | Description |
|---|---|---|
| Code Font | Monospace | Font for OTP code display |
| Code Size | 28pt | Font size for OTP codes |
| Popup Width | 360px | Dropdown panel width (320-480) |
| Sort Order | Manual | Manual, Alphabetical, or Last Used |
| Lock on Screen Lock | On | Close the popup and clear displayed codes when the screen locks |

## 📜 License

This project is licensed under the [GNU General Public License v3.0 or later](LICENSE).

## 🤝 Contributing

Bug reports, compatibility fixes, documentation improvements, and feature ideas are
welcome. Please read the [contribution guide](CONTRIBUTING.md) before opening an issue
or pull request.

## Development checks

The [Extension checks workflow](.github/workflows/tests.yml) runs on pushes, pull
requests, and manual dispatch. It runs function tests and real GNOME UI smoke tests
on Ubuntu 24.04 and 26.04, and builds and analyzes the extension ZIP in a separate
job. Test logs, the ZIP, and Shexli reports are available as workflow artifacts.

To run the same checks locally:

```bash
# Ubuntu / Debian test dependencies
sudo apt install make gjs gnome-shell dbus-x11 libglib2.0-bin \
  gir1.2-secret-1 gir1.2-soup-3.0 libgl1-mesa-dri fonts-dejavu-core python3-venv

make check
LIBGL_ALWAYS_SOFTWARE=1 make test-ui
```

`make check` covers Base32, HOTP/TOTP reference vectors, URI parsing/building,
the analyzer's CI failure handling, JavaScript syntax, and GSettings schemas.
Install Node.js 24 to include the optional syntax check. The UI tests exercise
panel/dialog cleanup, form validation, code rendering, and context menus in an
isolated headless Shell. They use synthetic accounts without accessing your
account data or keyring secrets. UI logs are saved to `test-results/ui-smoke.log`.

Before uploading, install Shexli in a virtual environment and analyze a fresh ZIP:

```bash
python3 -m venv venv  # equivalent to: virtualenv venv
. venv/bin/activate
pip install -U shexli
make analyze

# To inspect the raw analyzer output directly:
shexli dist/checks/gnome-totp-authenticator@talhasiddique7.shell-extension.zip
```

CI pins Shexli with `test/requirements.txt` for reproducible results. `make analyze`
builds into `dist/checks/`, writes the unmodified JSON report and a text summary to
`test-results/`, and fails on unexpected errors. This extra check is necessary
because Shexli 0.2.1 itself exits successfully even when it reports errors.

Two findings currently remain visible:

- `EGO-A-005`: manual review of the user-requested Copy button. Clipboard access
  is declared in the extension description.
- `EGO-M-004`: Shexli 0.2.1 hard-codes a maximum GNOME major version of 50, so it
  flags our GNOME 51 support. The exact analyzer version, rule, metadata path, and
  version list are documented in `tools/shexli-known-findings.json`. Only that
  exact finding is non-blocking; changing the version list or upgrading Shexli
  requires reassessing the exception. The original error stays in the report.

These checks do not replace GNOME Extensions review or manual camera/keyring
integration testing.
