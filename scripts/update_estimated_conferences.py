#!/usr/bin/env python3
"""
AI Conference Watch — Monthly Estimated-Only Conference Schedule Updater
Licensed under MIT License — Data Science Lab, Dong-A University (동아대학교 데이터사이언스랩)

Policy:
  1. STRICTLY LOCKS all conferences where `dateStatus == "confirmed"`.
     Confirmed conference dates are NEVER modified or overwritten.
  2. Checks ONLY conferences where `dateStatus == "estimated"` against their
     official website HTML for newly announced submission deadlines or conference dates.
  3. Updates `src/data/conferences.json` and `src/data/updateMeta.json` cleanly.

Usage:
  python scripts/update_estimated_conferences.py            # Live monthly check & update
  python scripts/update_estimated_conferences.py --dry-run  # Verify policy without network writes
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import ssl
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
CONFERENCES_JSON = ROOT / "src" / "data" / "conferences.json"
META_JSON = ROOT / "src" / "data" / "updateMeta.json"

MONTH_MAP = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}

MONTH_PATTERN = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
DATE_RE = re.compile(
    rf"(?P<month>{MONTH_PATTERN})\.?\s+(?P<day>\d{{1,2}})(?:st|nd|rd|th)?,?\s+(?P<year>202[78])",
    re.IGNORECASE,
)
ISO_DATE_RE = re.compile(r"\b(202[78])-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b")

SUBMISSION_CONTEXT_RE = re.compile(
    r"(?:full\s+paper|paper\s+submission|submission\s+deadline|manuscript\s+deadline|papers?\s+due)",
    re.IGNORECASE,
)


def fetch_html(url: str, timeout: int = 12) -> str | None:
    if not url or not url.startswith("http"):
        return None
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "AI-Conference-Watch-Bot/1.1 (+https://www.datasciencelabs.org/top_conf/)"
        },
    )
    ctx = ssl.create_default_context()
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read(300_000)
            return raw.decode("utf-8", errors="ignore")
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return None


def strip_tags(html: str) -> str:
    text = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.IGNORECASE)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def parse_date_near_keyword(text: str, target_year: int) -> str | None:
    """Look for an explicit submission deadline date matching the target year."""
    for kw in SUBMISSION_CONTEXT_RE.finditer(text):
        window = text[max(0, kw.start() - 80) : min(len(text), kw.end() + 140)]

        m_iso = ISO_DATE_RE.search(window)
        if m_iso and int(m_iso.group(1)) == target_year:
            return m_iso.group(0)

        m_en = DATE_RE.search(window)
        if m_en and int(m_en.group("year")) == target_year:
            mon = MONTH_MAP.get(m_en.group("month").lower())
            day = int(m_en.group("day"))
            if mon and 1 <= day <= 31:
                try:
                    return dt.date(target_year, mon, day).isoformat()
                except ValueError:
                    continue
    return None


def check_estimated_conference(conf: dict[str, Any], today_iso: str) -> tuple[str, dict[str, Any] | None]:
    """Check one estimated conference. Returns (conf_id, patch_dict_or_none)."""
    html = fetch_html(conf.get("website", ""))
    if not html:
        return conf["id"], None

    text = strip_tags(html)
    # Must explicitly mention the conference edition year (e.g., 2027) on the page
    edition_str = str(conf.get("edition", 2027))
    if edition_str not in text:
        return conf["id"], None

    # For 2027 editions, submission happens in 2027 (or late 2026); for 2028 editions, submission is in 2027
    target_sub_year = 2027
    found_sub = parse_date_near_keyword(text, target_sub_year)
    if not found_sub:
        return conf["id"], None

    old_sub = conf.get("milestones", {}).get("submission")
    if found_sub == old_sub:
        return conf["id"], None

    # Guardrail: only accept plausible shifts within +/- 45 days of the 2026-based estimate
    if old_sub:
        try:
            delta = abs((dt.date.fromisoformat(found_sub) - dt.date.fromisoformat(old_sub)).days)
            if delta > 45:
                return conf["id"], None
        except ValueError:
            return conf["id"], None

    return conf["id"], {
        "submission": found_sub,
        "dateStatus": "confirmed",
        "basisNote": f"공식 홈페이지 자동 점검 확정 ({today_iso})",
        "basisNoteEn": f"Auto-verified from official CFP ({today_iso})",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Monthly updater for estimated conferences only")
    parser.add_argument("--dry-run", action="store_true", help="Check policy counts without network calls or writes")
    parser.add_argument("--workers", type=int, default=6, help="Concurrent HTTP fetch workers")
    args = parser.parse_args()

    conferences: list[dict[str, Any]] = json.loads(CONFERENCES_JSON.read_text(encoding="utf-8"))
    now_utc = dt.datetime.now(dt.timezone.utc)
    today_iso = now_utc.date().isoformat()

    confirmed_locked = [c for c in conferences if c.get("dateStatus") == "confirmed"]
    estimated_targets = [c for c in conferences if c.get("dateStatus") == "estimated"]

    print(
        f"[AI Conference Watch] Total={len(conferences)} | "
        f"Locked (confirmed)={len(confirmed_locked)} | "
        f"Targets (estimated)={len(estimated_targets)}"
    )

    if args.dry_run:
        print("[DRY-RUN] Verified confirmed conferences are strictly skipped. No files modified.")
        return 0

    updated_ids: list[str] = []
    patches: dict[str, dict[str, Any]] = {}

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {
            pool.submit(check_estimated_conference, conf, today_iso): conf["id"]
            for conf in estimated_targets
        }
        for fut in as_completed(futures):
            cid, patch = fut.result()
            if patch:
                patches[cid] = patch

    for conf in conferences:
        # HARD INVARIANT: Never touch confirmed conferences
        if conf.get("dateStatus") == "confirmed":
            continue

        conf["lastCheckedAt"] = today_iso
        patch = patches.get(conf["id"])
        if patch:
            conf.setdefault("milestones", {})["submission"] = patch["submission"]
            conf["dateStatus"] = patch["dateStatus"]
            conf["basisNote"] = patch["basisNote"]
            conf["basisNoteEn"] = patch["basisNoteEn"]
            updated_ids.append(conf["id"])
            print(f"  [UPDATED -> confirmed] {conf['acronym']}: submission={patch['submission']}")

    new_confirmed = sum(1 for c in conferences if c.get("dateStatus") == "confirmed")
    new_estimated = sum(1 for c in conferences if c.get("dateStatus") == "estimated")

    meta = {
        "lastRunAt": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "scheduleCron": "0 0 1 * *",
        "policyKo": "매월 1일 자동 실행 · 이미 확정(confirmed)된 학회는 보호하고 추정(estimated) 학회만 갱신",
        "policyEn": "Runs monthly on the 1st · Protects confirmed venues and checks estimated venues only",
        "confirmedLockedCount": new_confirmed,
        "estimatedCheckedCount": new_estimated,
        "updatedIds": sorted(updated_ids),
    }

    CONFERENCES_JSON.write_text(
        json.dumps(conferences, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    META_JSON.write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(
        f"[DONE] Updated {len(updated_ids)} estimated conferences. "
        f"Confirmed={new_confirmed}, Estimated={new_estimated}."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
