// SPDX-License-Identifier: GPL-3.0-or-later
// otpauth:// URI parser and builder tests
// Run with: gjs -m test/otpauth.test.js

import { buildOtpauthUri, parseOtpauthUri } from '../lib/otpauth.js';

let passed = 0;
let failed = 0;
let total = 0;

function assertEqual(actual, expected, message) {
    total++;
    if (actual === expected) {
        passed++;
        print(`  OK ${message}`);
    } else {
        failed++;
        print(`  FAIL ${message}: expected "${expected}", got "${actual}"`);
    }
}

function assertThrows(fn, message) {
    total++;
    try {
        fn();
        failed++;
        print(`  FAIL ${message}: expected an error`);
    } catch (e) {
        passed++;
        print(`  OK ${message}`);
    }
}

print('\n--- otpauth URI parsing ---');

const parsed = parseOtpauthUri(
    'otpauth://totp/GitHub:octocat%40github.com?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&algorithm=SHA256&digits=8&period=60'
);

assertEqual(parsed.type, 'totp', 'parses type');
assertEqual(parsed.issuer, 'GitHub', 'parses issuer');
assertEqual(parsed.label, 'octocat@github.com', 'parses label');
assertEqual(parsed.secret, 'JBSWY3DPEHPK3PXP', 'parses secret');
assertEqual(parsed.algorithm, 'SHA256', 'parses algorithm');
assertEqual(parsed.digits, 8, 'parses digits');
assertEqual(parsed.period, 60, 'parses period');

assertThrows(
    () => parseOtpauthUri('otpauth://totp/Bad?secret=not-valid!'),
    'rejects invalid Base32 secret'
);

const secret = 'JBSWY3DPEHPK3PXP';
const defaults = parseOtpauthUri(`otpauth://totp/Example:user?secret=${secret}`);
assertEqual(defaults.issuer, 'Example', 'uses the label prefix when issuer is absent');
assertEqual(defaults.algorithm, 'SHA1', 'defaults to SHA1');
assertEqual(defaults.digits, 6, 'defaults to six digits');
assertEqual(defaults.period, 30, 'defaults to a 30-second period');

const encoded = parseOtpauthUri(
    `otpauth://totp/Example:alice%2Bwork%40example.com?secret=${secret}&issuer=Example+Service`
);
assertEqual(encoded.label, 'alice+work@example.com', 'preserves encoded plus signs in account labels');
assertEqual(encoded.issuer, 'Example Service', 'decodes spaces in query values');

for (const [query, description] of [
    [`secret=${secret}&secret=${secret}`, 'duplicate secrets'],
    [`secret=${secret}&SECRET=${secret}`, 'case-insensitive duplicate parameters'],
    [`secret=${secret}&algorithm=MD5`, 'unsupported algorithms'],
    [`secret=${secret}&digits=6.5`, 'fractional digits'],
    [`secret=${secret}&digits=5`, 'unsupported digit counts'],
    [`secret=${secret}&period=0`, 'zero periods'],
    [`secret=${secret}&period=-30`, 'negative periods'],
    [`secret=${secret}&period=30seconds`, 'partially numeric periods'],
    ['issuer=Example', 'missing secrets'],
    ['secret=A', 'impossible Base32 lengths'],
    [`secret=${secret}&issuer=%ZZ`, 'malformed percent encoding'],
]) {
    assertThrows(() => parseOtpauthUri(`otpauth://totp/Test?${query}`), `rejects ${description}`);
}
assertThrows(() => parseOtpauthUri(`https://totp/Test?secret=${secret}`), 'rejects other URI schemes');
assertThrows(() => parseOtpauthUri(`otpauth://steam/Test?secret=${secret}`), 'rejects unknown OTP types');
assertThrows(() => parseOtpauthUri(null), 'rejects empty URI input');

print('\n--- otpauth URI building ---');

const built = buildOtpauthUri({
    label: 'octocat@github.com',
    issuer: 'GitHub',
    secret: 'JBSWY3DPEHPK3PXP',
    algorithm: 'SHA512',
    digits: 8,
    period: 60,
});
const roundTrip = parseOtpauthUri(built);

assertEqual(roundTrip.issuer, 'GitHub', 'round-trips issuer');
assertEqual(roundTrip.label, 'octocat@github.com', 'round-trips label');
assertEqual(roundTrip.secret, 'JBSWY3DPEHPK3PXP', 'round-trips secret');
assertEqual(roundTrip.algorithm, 'SHA512', 'round-trips algorithm');
assertEqual(roundTrip.digits, 8, 'round-trips digits');
assertEqual(roundTrip.period, 60, 'round-trips period');

const specialAccount = {
    issuer: 'Example & Co', label: 'alice+work@example.com', secret,
    algorithm: 'sha256', digits: 7, period: 30,
};
const specialRoundTrip = parseOtpauthUri(buildOtpauthUri(specialAccount));
assertEqual(specialRoundTrip.issuer, specialAccount.issuer, 'round-trips escaped issuer characters');
assertEqual(specialRoundTrip.label, specialAccount.label, 'round-trips email aliases');
assertEqual(specialRoundTrip.algorithm, 'SHA256', 'normalizes algorithm names');
assertEqual(specialRoundTrip.digits, 7, 'supports seven-digit accounts');
for (const [updates, description] of [
    [{label: ''}, 'empty account labels'],
    [{issuer: null}, 'non-string issuers'],
    [{secret: 'invalid!'}, 'invalid secrets'],
    [{algorithm: 'MD5'}, 'unsupported algorithms'],
    [{digits: 9}, 'unsupported digit counts'],
    [{period: 0}, 'zero periods'],
]) {
    assertThrows(() => buildOtpauthUri({...specialAccount, ...updates}), `builder rejects ${description}`);
}

print('\n------------------------------');
print(`  Results: ${passed}/${total} passed, ${failed} failed`);
print('------------------------------\n');

if (failed > 0) {
    imports.system.exit(1);
}
