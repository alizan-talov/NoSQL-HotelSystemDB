// Q05 (O5). Which recent trips cost this guest at most 32,000 per night?
const d = db.getSiblingDB("hotel_midterm");
d.bookings.find({$and:[
  {guestId:"G-1042"}, {status:{$ne:"cancelled"}},
  {"stay.nightlyKzt":{$lte:32000}}
]}, {checkIn:1, stay:1, status:1})
  .sort({createdAt:-1,_id:-1}).limit(10)
  .forEach(b => print(b._id, b.checkIn, b.stay.hotelName,
                      b.stay.nightlyKzt, b.status));
