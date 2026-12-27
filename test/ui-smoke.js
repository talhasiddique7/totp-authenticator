// SPDX-License-Identifier: GPL-3.0-or-later
// Run in an isolated GNOME Shell session with `make test-ui`.
// Uses synthetic widgets only; never reads accounts or accesses the keyring.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Scripting from 'resource:///org/gnome/shell/ui/scripting.js';

import { AccountRow } from '../ui/accountRow.js';
import { AddAccountDialog } from '../ui/addAccountDialog.js';
import { MainPopup } from '../ui/mainPopup.js';
import { PanelButton } from '../ui/panelButton.js';

export const METRICS = {};

let runPromise = null;

// Widget checks need the Shell actors, but not the full desktop startup
// animation or optional session services, which can stall in headless runs.
export function init() {
    GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
        run().then(() => global.context.terminate()).catch(error => {
            console.error(error);
            Meta.exit(Meta.ExitCode.ERROR);
        });
        return GLib.SOURCE_REMOVE;
    });
}

function assert(condition, message) {
    if (!condition)
        throw new Error(message);
    print(`PASS: ${message}`);
}

export function run() {
    runPromise ??= runChecks();
    return runPromise;
}

async function runChecks() {
    global.stage.show();
    const project = Gio.File.new_for_uri(import.meta.url).get_parent().get_parent();
    const path = project.get_path();
    const theme = St.ThemeContext.get_for_stage(global.stage).get_theme();
    const stylesheet = project.get_child('stylesheet.css');
    theme.load_stylesheet(stylesheet);

    // Avoid account loading while exercising the real panel/menu lifecycle.
    const panel = new PanelButton(null, path);
    panel._mainPopup.refreshAccounts = () => {};
    Main.panel.addToStatusArea('totp-ui-smoke', panel);
    await Scripting.sleep(150);
    panel.menu.open();
    await Scripting.sleep(150);
    assert(panel.menu.isOpen, 'panel menu opens');
    let popupDestroyed = false;
    panel._mainPopup.connect('destroy', () => { popupDestroyed = true; });
    panel.destroy();
    assert(popupDestroyed, 'disabling an open panel destroys its popup');

    const popup = new MainPopup(null, path);
    popup._onAddAccount();
    const [ownedDialog] = popup._dialogs;
    let dialogDestroyed = false;
    ownedDialog.connect('destroy', () => { dialogDestroyed = true; });
    assert(ownedDialog._hasModal, 'account dialog grabs input');
    popup.destroy();
    assert(dialogDestroyed && !ownedDialog._hasModal,
        'disabling the popup destroys its dialog and releases input');

    // Resume a pending logo request after its form has been destroyed.
    // This source has no domain, so it never makes a network request.
    const dialog = new AddAccountDialog();
    dialog.open();
    const pendingLogo = dialog._fetchLogo('invalid');
    dialog.close();
    await pendingLogo;
    assert(dialog._isClosed, 'closed dialogs ignore pending logo results');

    const invalidDialog = new AddAccountDialog();
    invalidDialog.open();
    await invalidDialog._onAddManual();
    assert(invalidDialog._statusLabel.text === 'Secret key is required.',
        'the form rejects a missing secret before saving');
    invalidDialog._secretEntry.clutter_text.set_text('A');
    await invalidDialog._onAddManual();
    assert(invalidDialog._statusLabel.text === 'Secret must be a valid Base32 string.',
        'the form rejects malformed Base32 before saving');
    invalidDialog._secretEntry.clutter_text.set_text('JBSWY3DPEHPK3PXP');
    await invalidDialog._onAddManual();
    assert(invalidDialog._statusLabel.text === 'Please enter at least a service name or account.',
        'the form rejects an unnamed account before saving');
    invalidDialog.close();

    const savingDialog = new AddAccountDialog();
    savingDialog.open();
    savingDialog._issuerEntry.clutter_text.set_text('Test');
    savingDialog._siteUrlEntry.clutter_text.set_text('invalid');
    savingDialog._secretEntry.clutter_text.set_text('JBSW-Y3DP-EHPK-3PXP');
    const pendingSave = savingDialog._onAddManual();
    assert(savingDialog._busy, 'manual entry accepts separated Base32 secrets');
    savingDialog.close();
    await pendingSave;
    assert(savingDialog._isClosed, 'closing during logo lookup stops account submission');

    // Suppress keyring loading only during construction of this synthetic row.
    const refreshCode = AccountRow.prototype._refreshCode;
    let row;
    try {
        AccountRow.prototype._refreshCode = () => {};
        row = new AccountRow({id: 'ui-smoke', issuer: 'Test', label: 'Test', period: 30});
    } finally {
        AccountRow.prototype._refreshCode = refreshCode;
    }
    Main.uiGroup.add_child(row);
    row._secretLoaded = true;
    row._secret = 'JBSWY3DPEHPK3PXP';
    row.refresh();
    assert(/^\d{6}$/.test(row._currentCode), 'a synthetic account generates a six-digit code');
    assert(/^\d{3} \d{3}$/.test(row._codeLabel.text), 'the row groups the displayed code');
    assert(row._progressArc._remaining >= 1 && row._progressArc._remaining <= 30,
        'the countdown stays within the account period');
    row._secret = null;
    row.refresh();
    assert(row._currentCode === '' && row._codeLabel.text === 'No Key',
        'a missing secret clears the previous code');
    await Scripting.sleep(150);
    row._showContextMenu();
    let menuDestroyCount = 0;
    row._contextMenu.connect('destroy', () => { menuDestroyCount++; });
    row.destroy();
    assert(menuDestroyCount === 1, 'an open context menu is destroyed exactly once');

    theme.unload_stylesheet(stylesheet);
    print('TOTP UI smoke checks passed');
}
