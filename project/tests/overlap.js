// Run after Q04, before Q07. The adjacent stay is removed in finally.
(() => {
  const d=db.getSiblingDB("hotel_midterm");
  const first=d.bookings.findOne({_id:"B-261231-0190",status:"confirmed"});
  if (!first) throw Error("Run Q04 before this test");
  const other={...first,_id:"B-261231-0191",guestId:"G-9001",checkIn:"2027-01-08",
    checkOut:"2027-01-10",nights:["2027-01-08","2027-01-09"]};
  try {
    d.bookings.insertOne(other);
    throw Error("Overlapping stay accepted");
  } catch(e) {
    if (e.code!==11000 || !e.message.includes("one_confirmed_room_night")) throw e;
    print(e.code, "Overlapping night rejected:",e.keyValue.nights);
  }
  const adjacent={...other,_id:"B-261231-0192",checkIn:"2027-01-09",nights:["2027-01-09"]};
  const a=d.bookings.insertOne(adjacent);
  try { print("Allowed arrival on checkout day:",adjacent.checkIn); }
  finally { d.bookings.deleteOne({_id:a.insertedId}); }
})();
