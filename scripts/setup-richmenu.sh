#!/usr/bin/env bash
# Create & publish Venue Westgate LINE Rich Menu (6 tiles → LIFF pages)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEV_VARS="$ROOT/apps/worker/.dev.vars"
IMAGE="$ROOT/docs/assets/richmenu-2500x1686.png"
BASE="${PUBLIC_APP_URL:-https://venue-westgate.porndittha77.workers.dev}"

if [[ ! -f "$DEV_VARS" ]]; then
  echo "Missing $DEV_VARS — set LINE_CHANNEL_ACCESS_TOKEN first"
  exit 1
fi
if [[ ! -f "$IMAGE" ]]; then
  echo "Missing $IMAGE — run from repo after adding the 2500x1686 PNG"
  exit 1
fi

TOKEN="$(grep '^LINE_CHANNEL_ACCESS_TOKEN=' "$DEV_VARS" | cut -d= -f2-)"
if [[ -z "$TOKEN" ]]; then
  echo "LINE_CHANNEL_ACCESS_TOKEN not set in .dev.vars"
  exit 1
fi

echo "Creating rich menu..."
RICHMENU_ID="$(curl -s -X POST https://api.line.me/v2/bot/richmenu \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"size\": { \"width\": 2500, \"height\": 1686 },
    \"selected\": true,
    \"name\": \"Venue Westgate\",
    \"chatBarText\": \"เมนู\",
    \"areas\": [
      { \"bounds\": { \"x\": 0, \"y\": 0, \"width\": 833, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/finance\" }},
      { \"bounds\": { \"x\": 833, \"y\": 0, \"width\": 833, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/payment\" }},
      { \"bounds\": { \"x\": 1666, \"y\": 0, \"width\": 834, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/announcements\" }},
      { \"bounds\": { \"x\": 0, \"y\": 843, \"width\": 833, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/repairs\" }},
      { \"bounds\": { \"x\": 833, \"y\": 843, \"width\": 833, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/booking\" }},
      { \"bounds\": { \"x\": 1666, \"y\": 843, \"width\": 834, \"height\": 843 },
        \"action\": { \"type\": \"uri\", \"uri\": \"${BASE}/liff/contact\" }}
    ]
  }" | python3 -c "import sys,json; print(json.load(sys.stdin)['richMenuId'])")"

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
