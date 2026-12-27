# Contributing to GNOME TOTP Authenticator

Thanks for helping improve GNOME TOTP Authenticator. Contributions should preserve
the extension's GNOME integration, local-first security model, and compatibility with
the supported GNOME Shell versions.

## Before you start

- Search existing issues and pull requests before opening a new one.
- For substantial changes, open an issue first so the approach can be discussed.
- Never include real TOTP secrets, QR codes, account data, or keyring exports in an
  issue, pull request, test fixture, or log.

## Development setup

Clone the repository and install the development dependencies for your distribution.
On Ubuntu or Debian, the test suite uses:

```bash
sudo apt install make gjs gnome-shell dbus-x11 libglib2.0-bin \
  gir1.2-secret-1 gir1.2-soup-3.0 libgl1-mesa-dri fonts-dejavu-core python3-venv
```

Optional QR scanning support requires `zbar-tools` on Ubuntu/Debian, `zbar` on
Fedora/RHEL, or `zbar` on Arch Linux.

## Run checks locally

Run the function tests, schema validation, and JavaScript syntax checks:

```bash
make check
```

Run the headless GNOME Shell UI smoke tests:

```bash
LIBGL_ALWAYS_SOFTWARE=1 make test-ui
```

Build the installable extension bundle:

```bash
make package
```

For the same static analysis used in CI, create a virtual environment, install
Shexli, and run:

```bash
python3 -m venv venv
. venv/bin/activate
pip install -U shexli
make analyze
```

Please run the checks relevant to your change before submitting a pull request. A
change affecting UI behavior should include `make test-ui`; a change affecting OTP,
URI parsing, storage, or schemas should include `make check`.

## Coding guidelines

- Keep the code compatible with the GNOME Shell versions listed in `metadata.json`.
- Use the existing GJS/JavaScript patterns and keep changes focused.
- Keep secrets out of logs, error messages, test output, and generated artifacts.
- Prefer local, deterministic tests with synthetic accounts and test secrets.
- Update the README or other documentation when user-visible behavior changes.
- Add or update tests for bug fixes and new behavior where practical.
- Keep SPDX headers consistent with the project's GPL-3.0-or-later license.

## Pull requests

Please include:

- A concise summary of the user-visible or maintenance change.
- The GNOME Shell versions or environments you tested, when relevant.
- The commands you ran and their results.
- Screenshots or a short recording for visible UI changes, with all account data
  redacted.

Keep each pull request focused on one change. CI must pass before merging, and
maintainers may request changes to preserve compatibility, accessibility, security,
or project style.

## Reporting security issues

Do not disclose security vulnerabilities in a public issue. Contact the maintainer
privately through the repository's GitHub security reporting mechanism or another
private channel listed on the project profile. Include reproduction details without
sharing real secrets.

## License

By contributing, you agree that your contribution is provided under the project's
[GNU General Public License v3.0 or later](LICENSE).
