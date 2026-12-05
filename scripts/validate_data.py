#!/usr/bin/env python3
import json, re, sys
from pathlib import Path

p=Path("data/draws.json")
try:
    obj=json.loads(p.read_text(encoding="utf-8"))
except Exception as e:
    raise SystemExit(f"Invalid JSON: {e}")
if not isinstance(obj,dict) or not isinstance(obj.get("draws"),list):
    raise SystemExit("Expected object with a draws array")
seen=set()
for i,d in enumerate(obj["draws"],1):
    if not isinstance(d,dict): raise SystemExit(f"Record {i}: not an object")
    if not re.fullmatch(r"\\d{4}-\\d{2}-\\d{2}",str(d.get("date",""))): raise SystemExit(f"Record {i}: invalid ISO date")
    if d["date"] in seen: raise SystemExit(f"Record {i}: duplicate date {d['date']}")
    seen.add(d["date"])
    checks=[("first",r"\\d{6}"),("last2",r"\\d{2}")]
    for k,pat in checks:
        if not isinstance(d.get(k),str) or not re.fullmatch(pat,d[k]): raise SystemExit(f"Record {i}: invalid {k}")
    for k in ("front3","back3"):
        a=d.get(k)
        if not isinstance(a,list) or len(a)!=2 or any(not isinstance(x,str) or not re.fullmatch(r"\\d{3}",x) for x in a):
            raise SystemExit(f"Record {i}: {k} must contain exactly two 3-digit strings")
print(f"Validated {len(obj['draws'])} draw records")
