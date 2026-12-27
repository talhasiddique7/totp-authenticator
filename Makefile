.PHONY: check test test-ui schema package analyze

PYTHON ?= python3
SHEXLI_PYTHON ?= venv/bin/python

JS_FILES := extension.js prefs.js $(wildcard lib/*.js ui/*.js test/*.js)

check: test schema
	@if command -v node >/dev/null 2>&1; then \
		for file in $(JS_FILES); do node --check "$$file" || exit $$?; done; \
	else \
		printf '%s\n' 'Node.js unavailable; skipped the additional JavaScript syntax check.'; \
	fi

test:
	gjs -m test/totp.test.js
	gjs -m test/otpauth.test.js
	$(PYTHON) -m unittest discover -s test -p 'test_*.py' -v

test-ui:
	bash test/run-ui.sh

schema:
	glib-compile-schemas --strict --dry-run schemas

package:
	./build.sh

analyze:
	OUTPUT_DIR="$(CURDIR)/dist/checks" ./build.sh
	$(SHEXLI_PYTHON) tools/check_shexli.py dist/checks/gnome-totp-authenticator@talhasiddique7.shell-extension.zip
