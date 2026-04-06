#!/bin/bash
cd /Users/moogle/.openclaw/workspace/mission-control

# Generate data
node scripts/generate-data.js

# Build for production
npx vercel build --prod --yes

# Deploy and capture URL
DEPLOY_URL=$(npx vercel deploy --prod --prebuilt --yes 2>&1 | grep -oE "https://[^[:space:]]+" | tail -1)

echo "Deployed: $DEPLOY_URL"

# Set alias
npx vercel alias set "$DEPLOY_URL" moogle-ai.vercel.app
