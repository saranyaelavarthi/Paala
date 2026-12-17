"""Register 3 demo fields (1 potato, 2 mustard) through the deployed API.

Usage (after deploy):
    $env:VITE_API_URL = "https://<id>.execute-api.ap-south-1.amazonaws.com/Prod"
    python scripts/seed_demo.py

It only calls POST /fields on the URL you give it. Use --dry-run to print
what would be sent. Each field's private link is printed once; keep them.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request

# Pairs below exist in rules/advice.csv.
DEMO_FIELDS = [
    {"district": "Jalandhar", "lat": 31.326, "lon": 75.576, "crop": "potato", "stage": "tuber_bulking"},
    {"district": "Hanumangarh", "lat": 29.581, "lon": 74.322, "crop": "mustard", "stage": "flowering"},
    {"district": "Bharatpur", "lat": 27.217, "lon": 77.490, "crop": "mustard", "stage": "vegetative"},
]


def register(base_url, field):
    req = urllib.request.Request(
        base_url.rstrip("/") + "/fields",
        data=json.dumps(field).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def main(argv=None, post=register):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--api-url", default=os.environ.get("VITE_API_URL", ""))
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args(argv)
    if args.dry_run:
        for f in DEMO_FIELDS:
            print("would register", json.dumps(f))
        return 0
    if not args.api_url.startswith("https://"):
        print("Set VITE_API_URL (or --api-url) to the https API URL from the deploy outputs.", file=sys.stderr)
        return 2
    failed = 0
    for f in DEMO_FIELDS:
        try:
            out = post(args.api_url, f)
            print(f"{f['crop']}/{f['stage']} {f['district']}: field_id={out['field_id']} token={out['token']}")
        except (urllib.error.URLError, KeyError, ValueError) as e:
            failed += 1
            print(f"{f['crop']}/{f['stage']} {f['district']}: failed ({e})", file=sys.stderr)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
