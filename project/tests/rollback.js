// O7 negative test: remove the old review, insert the replacement, force an
// invalid rating on the second collection and check that BOTH writes roll back.
(() => {
  const c=db.getMongo(), s=c.startSession(), d=s.getDatabase("hotel_midterm");
  const outside=db.getSiblingDB("hotel_midterm");
  const id="V-260816-042", h="H-041", temp="V-261231-987";
  const before=outside.hotels.findOne({_id:h}).rating;
  try {
    s.withTransaction(()=>{
      const old=d.reviews.findOne({_id:id});
      if(!old) throw Error("Run before Q10");
      d.reviews.deleteOne({_id:id});
      d.reviews.insertOne({...old,_id:temp,score:5});
      d.hotels.updateOne({_id:h},{$set:{"rating.avg":6.0}});
    });
    throw Error("Invalid average accepted!");
  } catch(e) {
    if(e.code!==121) throw e;
    if(!outside.reviews.findOne({_id:id}) || outside.reviews.findOne({_id:temp}) ||
      JSON.stringify(before)!==JSON.stringify(outside.hotels.findOne({_id:h}).rating))
        throw Error("Partial write");
    print("121: invalid average. Original review and rating retained.");
  } finally { s.endSession(); }
})();
