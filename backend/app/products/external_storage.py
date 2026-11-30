from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

from django.conf import settings


@dataclass(frozen=True)
class StoredObject:
    uuid: str
    key: str


def _project_root() -> Path:
    # backend/app/products/ -> backend/app/ -> backend/ -> project root
    return Path(__file__).resolve().parents[3]


def get_storage_base_dir() -> Path:
    # Emulation of external storage (will become S3 later)
    # Located next to SQLite db at repo root ./data/
    base = getattr(settings, 'TWIN_STORAGE_DIR', None)
    if base:
        return Path(base)
    return _project_root() / 'data' / 'twins'


def ensure_storage_dir() -> Path:
    base = get_storage_base_dir()
    base.mkdir(parents=True, exist_ok=True)
    return base


def key_for_uuid(u: str) -> str:
    return f"{u}.json"


def put_json(uuid_str: str, payload: Dict[str, Any]) -> StoredObject:
    base = ensure_storage_dir()
    key = key_for_uuid(uuid_str)
    path = base / key

    # Atomic-ish write: write to tmp then replace
    tmp_path = base / f".{key}.tmp"
    with tmp_path.open('w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, path)
    return StoredObject(uuid=uuid_str, key=str(Path('twins') / key))


def get_json(uuid_str: str) -> Optional[Dict[str, Any]]:
    base = ensure_storage_dir()
    path = base / key_for_uuid(uuid_str)
    if not path.exists():
        return None
    with path.open('r', encoding='utf-8') as f:
        return json.load(f)

