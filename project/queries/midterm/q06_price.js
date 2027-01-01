// Q06 (O11). Can staff raise the live rate without changing the receipt?
const d = db.getSiblingDB("hotel_midterm");
const room = d.rooms.findOneAndUpdate(
  {_id:"R-0721", nightlyKzt:32000}, {$inc:{nightlyKzt:6000}},
  {returnDocument:"after"});
if (!room) throw Error("Expected the original price");
const trip = d.bookings.findOne({_id:"B-261231-0190"}, {stay:1});
print("Live rate:",room.nightlyKzt,"| Receipt:",trip.stay.nightlyKzt);
