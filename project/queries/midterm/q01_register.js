// Q01 (O10). Can two conference guests register with different emails?
const d = db.getSiblingDB("hotel_midterm");
const joinedAt = ISODate("2026-12-31T08:00:00Z");
const result = d.guests.insertMany([
  {_id:"G-9001", fullName:"Ali Omar", email:"ali@example.com", joinedAt},
  {_id:"G-9002", fullName:"Dana Kim", email:"dana@example.com", joinedAt}
]);
print("Registered:", Object.values(result.insertedIds).join(", "));
