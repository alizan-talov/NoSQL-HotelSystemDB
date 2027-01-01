#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${MONGODB_URI:?Choose a test replica set first}"
unset AFTER_DEMO
m(){ mongosh --norc --quiet "$MONGODB_URI" --file "$1"; }
m schema/create_collections.js
mongoimport --uri "$MONGODB_URI" --db hotel_midterm --collection bookings --file data/bookings.json --jsonArray --stopOnError
m data/import.js
m tests/verify.js
m tests/demo.js
