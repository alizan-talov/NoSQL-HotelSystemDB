// Only for the throwaway classroom database; no name or URI can override the target.
if (process.env.RESET_DEMO !== "hotel_midterm") throw Error("Set RESET_DEMO=hotel_midterm first");
printjson(db.getSiblingDB("hotel_midterm").dropDatabase());
