"""The CI gate must not inherit Shexli's always-successful exit status."""

from copy import deepcopy
import json
from pathlib import Path
import unittest

from tools.check_shexli import review_report


PACKAGE = "dist/checks/test.shell-extension.zip"
KNOWN = json.loads(
    (Path(__file__).resolve().parents[1] / "tools/shexli-known-findings.json").read_text()
)


class ShexliReportTests(unittest.TestCase):
    def setUp(self):
        self.finding = {
            "rule_id": "EGO-M-004",
            "severity": "error",
            "message": "Invalid shell versions",
            "evidence": [{
                "path": f"{PACKAGE}:metadata.json",
                "line": None,
                "snippet": KNOWN["findings"][0]["snippet"],
            }],
        }

    def review(self, findings, analyzer_version="0.2.1"):
        report = {
            "summary": {"status": "issues_found" if findings else "clean",
                        "finding_count": len(findings)},
            "findings": findings,
        }
        return review_report(report, analyzer_version, KNOWN, PACKAGE)

    def test_clean_report_passes(self):
        self.assertEqual(self.review([])[0], [])

    def test_known_version_error_stays_visible(self):
        blocking, summary = self.review([self.finding])
        self.assertEqual(blocking, [])
        self.assertIn("EGO-M-004 [error]", summary)
        self.assertIn("Known analyzer limitation", summary)

    def test_new_errors_fail(self):
        self.finding["rule_id"] = "EGO-M-001"
        self.assertEqual(len(self.review([self.finding])[0]), 1)

    def test_newer_analyzer_requires_reassessment(self):
        self.assertEqual(len(self.review([self.finding], "0.2.2")[0]), 1)

    def test_future_versions_are_not_exempt(self):
        self.finding["evidence"][0]["snippet"] = "shell-version=['99']"
        self.assertEqual(len(self.review([self.finding])[0]), 1)

    def test_other_evidence_is_not_exempt(self):
        extra = deepcopy(self.finding["evidence"][0])
        extra["path"] = f"{PACKAGE}:other.json"
        self.finding["evidence"].append(extra)
        self.assertEqual(len(self.review([self.finding])[0]), 1)

    def test_manual_review_is_reported(self):
        self.finding.update(rule_id="EGO-A-005", severity="manual_review")
        blocking, summary = self.review([self.finding])
        self.assertEqual(blocking, [])
        self.assertIn("EGO-A-005 [manual_review]", summary)

    def test_incomplete_analysis_fails(self):
        with self.assertRaises(ValueError):
            review_report({"summary": {"status": "failed"}}, "0.2.1", KNOWN, PACKAGE)

    def test_unknown_severity_fails(self):
        self.finding["severity"] = "fatal"
        self.assertEqual(len(self.review([self.finding])[0]), 1)


if __name__ == "__main__":
    unittest.main()
