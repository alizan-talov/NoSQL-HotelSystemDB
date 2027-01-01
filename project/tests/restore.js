// Restore the Q03/Q04 demo ONLY. This does not replace a full rebuild.
(() => {
  const d=db.getSiblingDB("hotel_midterm");
  const filter={_id:"B-261231-0190",guestId:"G-1042",roomId:"R-0721",
    checkIn:"2027-01-07",checkOut:"2027-01-09"};
  const found=d.bookings.findOne(filter);
  if (found && d.reviews.findOne({bookingId:found._id})) throw Error("Reviewed booking");
  if (found && ["confirmed","cancelled"].includes(found.status)) d.bookings.deleteOne(filter);
  d.rooms.updateOne({_id:"R-0721",hotelId:"H-041",number:"305",nightlyKzt:38000},
    {$set:{nightlyKzt:32000}});
  print("Restored the room 305 demo only.");
})();
