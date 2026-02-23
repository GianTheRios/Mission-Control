#!/bin/bash
# Auto-generate fresh data and deploy to Vercel
# Called by OpenClaw cron every 5 minutes

set -e

cd /Users/moogle/.openclaw/workspace/mission-control

# Generate fresh data from OpenClaw state
node scripts/generate-data.js

# Build and deploy
npx vercel build --prod --yes --token="$VERCEL_TOKEN" 2>/dev/null
npx vercel deploy --prod --prebuilt --yes --token="$VERCEL_TOKEN" 2>/dev/null

echo "✅ Deployed at $(date)"
