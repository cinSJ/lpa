#!/usr/bin/env python3
import json, re
from datetime import date
from pathlib import Path

p=Path("data/draws.json")
obj=json.loads(p.read_text(encoding="utf-8"))
if not isinstance(obj,dict) or not isinstance(obj.get("draws"),list):
    raise SystemExit("Expected object with a draws array")
seen=set()
for i,d in enumerate(obj["draws"],1):
    if not isinstance(d,dict): raise SystemExit(f"Record {i}: not an object")
    ds=d.get("date","")
    if not isinstance(ds,str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",ds):
        raise SystemExit(f"Record {i}: invalid ISO date")
    try: date.fromisoformat(ds)
    except ValueError: raise SystemExit(f"Record {i}: impossible date {ds}")
    if ds in seen: raise SystemExit(f"Record {i}: duplicate date {ds}")
    seen.add(ds)
    for k,pat in (("first",r"\d{6}"),("last2",r"\d{2}")):
        if not isinstance(d.get(k),str) or not re.fullmatch(pat,d[k]):
            raise SystemExit(f"Record {i}: invalid {k}")
    front=d.get("front3")
    back=d.get("back3")
    if not isinstance(front,list) or len(front) not in (0,2) or any(not isinstance(x,str) or not re.fullmatch(r"\d{3}",x) for x in front):
        raise SystemExit(f"Record {i}: front3 must contain 0 or 2 three-digit strings")
    if not isinstance(back,list) or len(back) not in (2,4) or any(not isinstance(x,str) or not re.fullmatch(r"\d{3}",x) for x in back):
        raise SystemExit(f"Record {i}: back3 must contain 2 or 4 three-digit strings")
if obj["draws"] and obj["draws"] != sorted(obj["draws"],key=lambda x:x["date"]):
    raise SystemExit("Draw records must be sorted oldest to newest")
print(f"Validated {len(obj['draws'])} draw records")
