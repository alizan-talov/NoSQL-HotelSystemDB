// Full audit. Pass no variables to validate the freshly imported state.
(() => {
  const d=db.getSiblingDB("hotel_midterm");
  const assert=(ok,what)=>{if(!ok) throw Error(what);};
  const baseline={hotels:24,rooms:480,guests:1200,bookings:4800,reviews:800};
  for (const [name,count] of Object.entries(baseline)) {
    const n=d.getCollection(name).countDocuments({});
    print(name,n);
    if(process.env.AFTER_DEMO!=="1") assert(n===count,"Unexpected count for "+name);
  }
  for (const [source,fk,target] of [
    ["rooms","hotelId","hotels"],["bookings","guestId","guests"],
    ["bookings","roomId","rooms"],["reviews","bookingId","bookings"],
    ["reviews","hotelId","hotels"]]) {
    const missing=d.getCollection(source).aggregate([
      {$lookup:{from:target,localField:fk,foreignField:"_id",as:"parent"}},
      {$match:{"parent.0":{$exists:false}}},{$count:"missing"}
    ]).toArray()[0]?.missing || 0;
    print(source+"."+fk,"orphans:",missing);
    assert(!missing,"Missing parent");
  }
  const map=c=>new Map(c.find().toArray().map(x=>[x._id,x]));
  const hotels=map(d.hotels), rooms=map(d.rooms), guests=map(d.guests), trips=map(d.bookings);
  const occupied=new Set(), scores={};
  for (const b of trips.values()) {
    assert(b.createdAt >= guests.get(b.guestId).joinedAt, b._id+" before registration");
    if(b.status==="cancelled") continue;
    for(const night of b.nights) {
      const key=b.roomId+":"+night;
      assert(!occupied.has(key),key+" overlaps");
      occupied.add(key);
    }
  }
  d.reviews.find().forEach(v=>{
    const b=trips.get(v.bookingId);
    assert(b.status==="completed" && rooms.get(b.roomId).hotelId===v.hotelId &&
      v.createdAt >= new Date(b.checkOut+"T"+hotels.get(v.hotelId).policy.checkOut+":00+05:00"),
      "Ineligible "+v._id);
    const r=scores[v.hotelId]??={count:0,sum:0};
    r.sum+=v.score;r.count++;
  });
  d.hotels.find().forEach(h=>{
    const {sum,count}=scores[h._id]||{sum:0,count:0};
    assert(h.rating.sum===sum && h.rating.count===count &&
      h.rating.avg===(count ? sum/count : 0),"Wrong score "+h._id);
  });
  print("PASS: no overlaps, eligible reviews and correct ratings.");
})();
