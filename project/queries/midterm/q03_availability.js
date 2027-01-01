// Q03 (O2). Is room 305 free for two guests on both requested nights?
const d = db.getSiblingDB("hotel_midterm");
const nights = ["2027-01-07","2027-01-08"];
const free = d.rooms.aggregate([
  {$match:{hotelId:"H-041", number:"305", active:true, capacity:{$gte:2}}},
  {$lookup:{from:"bookings", localField:"_id", foreignField:"roomId",
    pipeline:[{$match:{status:"confirmed", nights:{$in:nights}}},
              {$limit:1}], as:"conflicts"}},
  {$match:{"conflicts.0":{$exists:false}}},
  {$project:{number:1, type:1, nightlyKzt:1}}
]).toArray();
print("Available:", free.length);
free.forEach(r => print(r._id, r.number, r.type, r.nightlyKzt, "KZT"));
