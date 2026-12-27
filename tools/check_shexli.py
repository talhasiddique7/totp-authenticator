#!/usr/bin/env python3
"""Run Shexli, preserve its report, and fail CI on unexpected errors."""

import argparse
from importlib.metadata import version
import json
import os
from pathlib import Path
import subprocess
import sys


def known_reason(finding, analyzer_version, known_findings, package):
    if analyzer_version != known_findings["shexli_version"]:
        return None
    for known in known_findings["findings"]:
        if (finding["rule_id"], finding["severity"]) != (known["rule_id"], known["severity"]):
            continue
        evidence = finding["evidence"]
        expected_path = f"{package}:{known['path']}"
        if evidence and all(
            item["path"] == expected_path and item["snippet"] == known["snippet"]
            for item in evidence
        ):
            return known["reason"]
    return None


def review_report(report, analyzer_version, known_findings, package):
    if report["summary"]["status"] not in {"clean", "issues_found"}:
        raise ValueError("Shexli did not finish analyzing the package")
    findings = report["findings"]
    if report["summary"]["finding_count"] != len(findings):
        raise ValueError("Inconsistent Shexli finding count")

    blocking = []
    lines = [f"Shexli {analyzer_version}: {len(findings)} finding(s)"]
    for finding in findings:
        severity = finding["severity"]
        reason = known_reason(finding, analyzer_version, known_findings, package)
        lines.append(f"- {finding['rule_id']} [{severity}]: {finding['message']}")
        for evidence in finding["evidence"]:
            location = evidence["path"]
            if evidence.get("line") is not None:
                location += f":{evidence['line']}"
            lines.append(f"  {location}")
        if reason:
            lines.append(f"  Known analyzer limitation: {reason}")
        elif severity not in {"warning", "manual_review", "info"}:
            # Unknown severities also need attention when the analyzer changes.
            blocking.append(finding)

    lines.append(f"Unexpected blocking findings: {len(blocking)}")
    return blocking, "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Built extension ZIP")
    parser.add_argument("--report", type=Path, default=Path("test-results/shexli.json"))
    args = parser.parse_args()
    package = str(args.package)
    result = subprocess.run(
        [sys.executable, "-m", "shexli", "--format", "json", package],
        check=True, capture_output=True, text=True,
    )
    # Preserve the original findings, including the known version-rule error.
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(result.stdout, encoding="utf-8")
    report = json.loads(result.stdout)
    known = json.loads(Path(__file__).with_name("shexli-known-findings.json").read_text())
    blocking, summary = review_report(report, version("shexli"), known, package)
    print(summary, end="")
    args.report.with_suffix(".txt").write_text(summary, encoding="utf-8")
    if summary_path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary_path, "a", encoding="utf-8") as stream:
            stream.write("### Shexli package analysis\n\n```text\n" + summary + "```\n")
    return 1 if blocking else 0


if __name__ == "__main__":
    sys.exit(main())
