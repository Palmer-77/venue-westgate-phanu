#!/usr/bin/env bash
# Create & publish Niti Venue Westgate LINE Rich Menu (6 LIFF deep links)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEV_VARS="$ROOT/apps/worker/.dev.vars"
WEB_ENV="$ROOT/apps/web/.env.local"
IMAGE="$ROOT/docs/assets/richmenu-2500x1686.png"
MENU_CONFIG="$ROOT/docs/assets/richmenu-areas.json"

if [[ ! -f "$DEV_VARS" && -z "${LINE_CHANNEL_ACCESS_TOKEN:-}" ]]; then
  echo "Missing $DEV_VARS — set LINE_CHANNEL_ACCESS_TOKEN first"
  exit 1
fi
if [[ ! -f "$IMAGE" ]]; then
  echo "Missing $IMAGE — run from repo after adding the 2500x1686 PNG"
  exit 1
fi
if [[ ! -f "$MENU_CONFIG" ]]; then
  echo "Missing $MENU_CONFIG — add the Rich Menu area configuration"
  exit 1
fi

TOKEN="${LINE_CHANNEL_ACCESS_TOKEN:-}"
if [[ -z "$TOKEN" && -f "$DEV_VARS" ]]; then
  TOKEN="$(awk -F= '/^LINE_CHANNEL_ACCESS_TOKEN=/ { sub(/^[^=]*=/, ""); print; exit }' "$DEV_VARS")"
fi
if [[ -z "$TOKEN" ]]; then
  echo "LINE_CHANNEL_ACCESS_TOKEN not set in .dev.vars"
  exit 1
fi

LIFF_ID="${LIFF_ID:-${VITE_LIFF_ID:-}}"
if [[ -z "$LIFF_ID" && -f "$WEB_ENV" ]]; then
  LIFF_ID="$(awk -F= '/^VITE_LIFF_ID=/ { sub(/^[^=]*=/, ""); gsub(/\r/, ""); print; exit }' "$WEB_ENV")"
fi
if [[ -z "$LIFF_ID" ]]; then
  # Fallback to the production LIFF app used by this project
  LIFF_ID="2011319331-rGMnJ2yD"
fi

TMP_CONFIG="$(mktemp)"
trap 'rm -f "$TMP_CONFIG"' EXIT

python3 - "$MENU_CONFIG" "$TMP_CONFIG" "$LIFF_ID" <<'PY'
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

src, dst, liff_id = sys.argv[1], sys.argv[2], sys.argv[3]
config = json.loads(Path(src).read_text())
expected_prefix = f"https://liff.line.me/{liff_id}"
path_by_index = {
    1: "/finance",
    2: "",
    3: "/announcements",
    4: "/repairs",
    5: "/booking",
    6: "/contact",
}

areas = config.get("areas", [])
if len(areas) != 6:
    raise SystemExit("Rich Menu must have exactly six URI actions")

for index, area in enumerate(areas, start=1):
    action = area.setdefault("action", {})
    suffix = path_by_index[index]
    action["type"] = "uri"
    action["uri"] = f"{expected_prefix}{suffix}"
    parsed = urlparse(action["uri"])
    if parsed.scheme != "https" or parsed.netloc != "liff.line.me":
        raise SystemExit(f"Rich Menu area {index} must use https://liff.line.me/...")

Path(dst).write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n")
print(f"Prepared Rich Menu with LIFF ID {liff_id}")
for index, area in enumerate(areas, start=1):
    print(f"  {index}. {area['action']['uri']}")
PY

# Keep the checked-in config aligned with the published LIFF deep links
cp "$TMP_CONFIG" "$MENU_CONFIG"

echo "Creating rich menu..."
RICHMENU_ID="$(curl -sf -X POST https://api.line.me/v2/bot/richmenu \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @"$TMP_CONFIG" | python3 -c "import sys,json; print(json.load(sys.stdin)['richMenuId'])")"

echo "richMenuId=$RICHMENU_ID"

echo "Uploading image..."
curl -sf -X POST "https://api-data.line.me/v2/bot/richmenu/${RICHMENU_ID}/content" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: image/png" \
  --data-binary @"$IMAGE"

echo "Setting as default..."
curl -sf -X POST "https://api.line.me/v2/bot/user/all/richmenu/${RICHMENU_ID}" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Length: 0"

echo "Done. Rich menu is live for all OA friends."
