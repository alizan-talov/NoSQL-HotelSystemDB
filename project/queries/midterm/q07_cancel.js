// Q07 (O4). Can the owner cancel before the free cancellation deadline?
const d = db.getSiblingDB("hotel_midterm");
// 31 Dec, simulated request. Check-in is 7 Jan 14:00 at UTC+05.
const now = ISODate("2026-12-31T10:00:00Z");
const deadline = ISODate("2027-01-06T09:00:00Z");
if (now >= deadline) throw Error("Free cancellation period ended");
const result = d.bookings.updateOne({
  _id:"B-261231-0190", guestId:"G-1042", status:"confirmed",
  checkIn:"2027-01-07"
}, {$set:{status:"cancelled"}});
print("Cancelled:", result.modifiedCount);
