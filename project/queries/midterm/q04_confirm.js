// Q04 (O1). Can G-1042 reserve room 305 for 7 to 9 January?
const d = db.getSiblingDB("hotel_midterm");
const guest = d.guests.findOne({_id:"G-1042"}, {_id:1});
const offer = d.rooms.aggregate([
  {$match:{_id:"R-0721", active:true, capacity:{$gte:2}, nightlyKzt:32000}},
  {$lookup:{from:"hotels",localField:"hotelId",foreignField:"_id",as:"h"}},
  {$unwind:"$h"}, {$project:{_id:0,hotelName:"$h.name",
                            roomNo:"$number",nightlyKzt:1}}
]).next();
if (!guest || !offer) throw Error("Guest or quoted offer unavailable");
const result = d.bookings.insertOne({
  _id:"B-261231-0190", guestId:guest._id, roomId:"R-0721", stay:offer,
  checkIn:"2027-01-07", checkOut:"2027-01-09",
  nights:["2027-01-07","2027-01-08"], status:"confirmed",
  createdAt:ISODate("2026-12-31T09:15:00Z")
}, {writeConcern:{w:"majority"}});
print("Confirmed", result.insertedId, "Total:", 2*offer.nightlyKzt, "KZT");
