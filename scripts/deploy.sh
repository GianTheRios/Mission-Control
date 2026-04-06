#!/bin/bash
set -e

cd /Users/moogle/.openclaw/workspace/mission-control

# Generate data
echo "Generating data..."
node scripts/generate-data.js

# Build for production
echo "Building..."
npx vercel build --prod --yes

# Deploy
echo "Deploying..."
DEPLOY_URL=$(npx vercel deploy --prod --prebuilt --yes 2>&1 | grep -oE "https://[^[:space:]]+" | tail -1)
echo "Deployed: $DEPLOY_URL"

# Set alias
echo "Setting alias..."
npx vercel alias set "$DEPLOY_URL" moogle-ai.vercel.app

echo "Done!"
