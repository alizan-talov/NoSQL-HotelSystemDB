// Q10 (O7). Can the verified guest replace a review without counting twice?
const s = db.getMongo().startSession();
const d = s.getDatabase("hotel_midterm");
try {
  s.withTransaction(() => {
    const b = d.bookings.findOne({_id:"B-260814-0182",
      guestId:"G-1042", status:"completed", checkOut:{$lt:"2026-12-31"}});
    if (!b) throw Error("Not eligible");
    const {hotelId} = d.rooms.findOne({_id:b.roomId});
    const old = d.reviews.findOne({bookingId:b._id, hotelId});
    if (!old || old._id !== "V-260816-042") throw Error("Stale review");
    d.reviews.deleteOne({_id:old._id});
    d.reviews.insertOne({_id:"V-261231-990", hotelId, bookingId:b._id,
      score:5, body:"The staff resolved the issue with the desk lamp.",
      createdAt:ISODate("2026-12-31T10:30:00Z")});
    const r = d.hotels.updateOne({_id:hotelId}, [
      {$set:{"rating.sum":{$add:["$rating.sum",5-old.score]}}},
      {$set:{"rating.avg":{$divide:["$rating.sum","$rating.count"]}}}
    ]);
    if (r.matchedCount !== 1) throw Error("Hotel not found");
  }, {writeConcern:{w:"majority"}});
  print("Replaced V-260816-042 with V-261231-990. Review count unchanged.");
} finally { s.endSession(); }
