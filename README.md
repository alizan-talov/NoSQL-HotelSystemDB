# Hotel booking platform — Assignment 3, Topic 8

The model covers a fictional hotel service in Kazakhstan. The data is synthetic. The PDF is submitted separately.

## Files
- `docs/a3/ERD.png` — conceptual entities and cardinalities.
- `docs/a3/CRD.png` — five collections, bounded embedded values and reference directions.
- `docs/a3/*.gv` — editable Graphviz sources. For example: `neato -Tpng -Gdpi=240 docs/a3/ERD.gv -o docs/a3/ERD.png`.
- `data/samples/` — one Extended JSON document per collection. Each filename matches the collection.
- `scripts/demo.js` — optional local mongosh exercise, not part of the required submission.

## Optional local exercise

Use a disposable local MongoDB 7.0+ deployment with mongosh. From this folder run:

```sh
mongosh "mongodb://127.0.0.1:27017" --file scripts/demo.js
```

The script targets **a3_hotel_demo** only. It stops when that database has collections. It loads the five samples and creates the planned indexes for the exercise, then leaves the demonstration records in place. Do not use a production database. For another run, use an empty demo database or change the demo name in a local copy.

The dates simulate a request on 31 December 2026. The script does not use the system clock. Expected sequence:

1. O3 shows H-041 at 4.0. O2 shows room 305 before the request.
2. O1 confirms the nights of January 7 and 8, 2027. O2 then excludes the room.
3. A distinct booking sharing January 8 should raise duplicate key 11000. A January 9 arrival should succeed because checkout is exclusive.
4. Cancelling the first booking should make January 7–8 available again.

This demo uses trusted dates and synthetic requests. A real service must authenticate users, verify the room, protect quoted terms, generate all local nights on the server, check the request ID on retries and restrict status transitions. Only the booking index enforces cross-document exclusivity. No benchmark or live deployment is included.
