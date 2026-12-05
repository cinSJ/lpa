#!/usr/bin/env python3
"""Import the GLO public lottery archive into data/draws.json.

Uses the Government Lottery Office website API:
POST https://www.glo.or.th/api/lottery/getLotteryResultByPage
Only official GLO archive records are accepted. No third-party fallback is used.
"""
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

API = "https://www.glo.or.th/api/lottery/getLotteryResultByPage"
OUT = Path("data/draws.json")
UA = "Mozilla/5.0 (compatible; LPA-data-sync/1.0; +https://github.com/cinSJ/lpa)"
TIMEOUT = 30

def fetch_page(page):
    body = json.dumps({"page": page}).encode()
    req = Request(API, data=body, headers={
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": UA,
        "Origin": "https://www.glo.or.th",
        "Referer": "https://www.glo.or.th/",
    })
    with urlopen(req, timeout=TIMEOUT) as res:
        if res.status != 200:
            raise RuntimeError(f"GLO API returned HTTP {res.status} for page {page}")
        raw = json.loads(res.read().decode("utf-8"))
    if raw.get("statusCode") != 200 or raw.get("status") is not True:
        raise RuntimeError(f"GLO API rejected page {page}: {raw!r}")
    payload = raw.get("response")
    if not isinstance(payload, dict):
        raise RuntimeError(f"GLO API page {page} has no response object")
    return payload

def normalize(row):
    draw_date = row.get("date")
    data = row.get("data")
    if not isinstance(draw_date, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", draw_date):
        raise ValueError(f"Invalid GLO draw date: {draw_date!r}")
    if not isinstance(data, dict):
        raise ValueError(f"Missing prize data for {draw_date}")

    def values(key, allowed_counts, digits):
        raw = data.get(key)
        if not isinstance(raw, list) or len(raw) not in allowed_counts:
            return None
        out = [str(x).strip() for x in raw]
        if any(not re.fullmatch(rf"[0-9]{{{digits}}}", x) for x in out):
            raise ValueError(f"{draw_date}: malformed {key}: {out!r}")
        return out

    first = values("first", {1}, 6)
    last2 = values("last2", {1}, 2)
    # GLO's older draw format (before Sep 2015) had four 3-digit
    # tail numbers and no front-3 category. Newer draws have 2 + 2.
    front3 = values("last3f", {0, 2}, 3)
    back3 = values("last3b", {2, 4}, 3)
    if first is None or last2 is None or front3 is None or back3 is None:
        return None
    return {
        "date": draw_date,
        "first": first[0],
        "front3": front3,
        "back3": back3,
        "last2": last2[0],
    }

def main():
    first_page = fetch_page(1)
    total = int(first_page.get("total") or 0)
    page_size = 12
    pages = (total + page_size - 1) // page_size
    if total < 1 or pages < 1:
        raise RuntimeError("GLO archive returned no records; refusing to overwrite data")
    rows = []
    skipped = 0
    for page in range(1, pages + 1):
        payload = first_page if page == 1 else fetch_page(page)
        batch = payload.get("lottery")
        if not isinstance(batch, list) or not batch:
            raise RuntimeError(f"GLO archive page {page}/{pages} is empty or malformed")
        for entry in batch:
            record = normalize(entry)
            if record is None:
                skipped += 1
            else:
                rows.append(record)
        if page < pages:
            time.sleep(0.2)
    rows.sort(key=lambda x: x["date"])
    dates = [x["date"] for x in rows]
    if len(set(dates)) != len(dates):
        raise RuntimeError("Duplicate draw dates in GLO archive; refusing to write")
    if len(rows) < min(total, 10):
        raise RuntimeError(f"Unexpectedly short archive: got {len(rows)} of {total}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    result = {
        "meta": {
            "source": "Government Lottery Office (GLO) official website API",
            "sourceUrl": API,
            "updatedAt": datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds"),
            "recordCount": len(rows),
            "sourceReportedTotal": total,
            "skippedIncompleteRecords": skipped,
            "note": "Imported from the GLO official archive API. Number strings preserve leading zeroes. Historical frequency is descriptive, not predictive."
        },
        "draws": rows
    }
    tmp = OUT.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(OUT)
    print(f"Imported {len(rows)} official GLO draws (API reported total={total}, pages={pages}; skipped incomplete={skipped}).")
    print(f"Oldest: {rows[0]['date']} | Newest: {rows[-1]['date']}")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"GLO sync failed: {exc}", file=sys.stderr)
        raise
