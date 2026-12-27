#!/data/data/com.termux/files/usr/bin/bash

BASE="$HOME/.omni-builder"
QUEUE="$BASE/queue.json"

exec 9>"$BASE/overnight.lock"
flock -n 9 || exit 1

termux-wake-lock

LAST=""

while true; do
    if [ -s "$QUEUE" ]; then
        CURRENT=$(sha256sum "$QUEUE" | cut -d' ' -f1)

        if [ "$CURRENT" != "$LAST" ]; then
            LAST="$CURRENT"

            echo "=== BUILDER $(date) ==="

            python -u \
              "$HOME/BubblesOS/brain/bubbles_color_builder.py" \
              --root "$HOME/QuantaPhi" \
              --queue "$QUEUE" \
              --apply \
              --max-jobs 100

            echo "=== PASS FINISHED ==="
        fi
    fi

    sleep 5
done
