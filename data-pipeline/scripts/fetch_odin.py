#!/usr/bin/env python3
"""Fetch allowlisted ODIN/WEG pages into a local cache and record provenance."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

DEFAULT_ALLOWLIST = Path("sources/odin_allowlist.json")
DEFAULT_RAW_DIR = Path("external/odin/raw")
DEFAULT_MANIFEST = Path("external/odin/manifest.json")
VALID_COUNTRIES = {"USA", "CHN", "RUS", "UKR", "TWN", "JPN", "KOR", "PRK", "NZL", "AUS"}


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def url_key(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()[:16]


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def atomic_write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    with tmp_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, sort_keys=True)
        f.write("\n")
    os.replace(tmp_path, path)


def atomic_write_bytes(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    with tmp_path.open("wb") as f:
        f.write(content)
    os.replace(tmp_path, path)


def normalize_allowlist(raw_entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Accept either plain URL strings or objects with url/id/country/domain."""
    normalized: list[dict[str, Any]] = []
    for idx, item in enumerate(raw_entries):
        if isinstance(item, str):
            entry = {"id": f"item_{idx}", "url": item}
        elif isinstance(item, dict) and item.get("url"):
            entry = dict(item)
            entry.setdefault("id", f"item_{idx}")
        else:
            continue

        country = entry.get("country_code")
        if country and country not in VALID_COUNTRIES:
            print(f"[WARN] Skipping {entry['id']}: unexpected country_code={country}", file=sys.stderr)
            continue
        normalized.append(entry)
    return normalized


def fetch_url(url: str, user_agent: str, timeout: float) -> tuple[int | None, bytes | None, str | None]:
    req = Request(
        url,
        headers={
            "User-Agent": user_agent,
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        },
    )
    try:
        with urlopen(req, timeout=timeout) as resp:
            status = getattr(resp, "status", 200)
            body = resp.read()
            return status, body, None
    except HTTPError as exc:
        body = b""
        try:
            body = exc.read()
        except Exception:
            pass
        return exc.code, body if body else None, f"HTTP {exc.code}: {exc.reason}"
    except URLError as exc:
        return None, None, f"URL error: {exc.reason}"
    except Exception as exc:
        return None, None, f"Unexpected error: {exc}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Cache allowlisted ODIN pages locally.")
    parser.add_argument("--allowlist", type=Path, default=DEFAULT_ALLOWLIST)
    parser.add_argument("--raw-dir", type=Path, default=DEFAULT_RAW_DIR)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--delay", type=float, default=1.5, help="Seconds to sleep between requests")
    parser.add_argument("--timeout", type=float, default=15.0, help="Per-request timeout in seconds")
    parser.add_argument("--force", action="store_true", help="Re-fetch even if already cached")
    parser.add_argument("--skip-404", action="store_true", default=True, help="Do not re-request prior 404s unless --force")
    parser.add_argument(
        "--user-agent",
        type=str,
        default="OpenMilData-CacheFetcher/0.1 (local research pipeline)",
    )
    args = parser.parse_args()

    raw_allowlist = load_json(args.allowlist, [])
    if not isinstance(raw_allowlist, list) or not raw_allowlist:
        print(f"[ERROR] Allowlist missing or empty: {args.allowlist}", file=sys.stderr)
        return 1

    entries = normalize_allowlist(raw_allowlist)
    manifest: dict[str, Any] = load_json(args.manifest, {"items": {}})
    items_map: dict[str, Any] = manifest.setdefault("items", {})

    fetched_count = 0
    skipped_count = 0
    error_count = 0

    for idx, entry in enumerate(entries):
        url = entry["url"]
        key = url_key(url)
        cache_file = args.raw_dir / f"{key}.html"
        existing = items_map.get(key, {})

        if not args.force and cache_file.exists() and existing.get("status") == 200:
            skipped_count += 1
            continue

        if not args.force and args.skip_404 and existing.get("status") == 404:
            print(f"[SKIP 404] {url}")
            skipped_count += 1
            continue

        if idx > 0 and args.delay > 0:
            time.sleep(args.delay)

        status, body, err = fetch_url(url, args.user_agent, args.timeout)
        record: dict[str, Any] = {
            "key": key,
            "id": entry.get("id"),
            "url": url,
            "country_code": entry.get("country_code"),
            "domain": entry.get("domain"),
            "fetched_at": utc_now_iso(),
            "status": status,
            "error": err,
        }

        if body is not None and status == 200:
            atomic_write_bytes(cache_file, body)
            record["cache_path"] = str(cache_file)
            record["sha256"] = sha256_bytes(body)
            record["bytes"] = len(body)
            fetched_count += 1
            print(f"[OK {status}] {entry.get('id')} -> {cache_file.name} ({len(body)} bytes)")
        else:
            error_count += 1
            print(f"[ERR {status}] {entry.get('id')} ({url}): {err}", file=sys.stderr)

        items_map[key] = record
        manifest["updated_at"] = utc_now_iso()
        atomic_write_json(args.manifest, manifest)

        # Back off if rate-limited
        if status == 429:
            print("[WARN] Received HTTP 429; sleeping 10s before continuing.", file=sys.stderr)
            time.sleep(10.0)

    print(
        f"Done. fetched={fetched_count} skipped={skipped_count} errors={error_count} manifest={args.manifest}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())