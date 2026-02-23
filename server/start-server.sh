#!/bin/bash
# Start Mission Control spawn server with Cloudflare Tunnel
# Usage: ./start-server.sh

cd /Users/moogle/.openclaw/workspace/mission-control

echo "🎮 Starting Mission Control Spawn Server..."

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo "Installing cloudflared..."
    brew install cloudflared
fi

# Start the Express server in background
echo "Starting local server on port 3779..."
node server/spawn-server.js &
SERVER_PID=$!

# Wait for server to be ready
sleep 2

# Start Cloudflare Tunnel
echo "Starting Cloudflare Tunnel..."
echo "Tunnel URL will be displayed below:"
cloudflared tunnel --url http://localhost:3779

# Cleanup on exit
trap "kill $SERVER_PID 2>/dev/null; exit" INT TERM
wait $SERVER_PID
