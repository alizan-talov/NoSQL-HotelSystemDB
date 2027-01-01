(() => {
  const d=db.getSiblingDB("hotel_midterm");
  const rated=d.reviews.distinct("bookingId");
  const unrated=d.bookings.findOne({roomId:"R-0002",status:"completed",_id:{$nin:rated}});
  try {
    d.reviews.insertOne({_id:"V-261231-888",bookingId:unrated._id,
      hotelId:"H-041",score:6,body:"A very pleasant stay.",
      createdAt:ISODate("2026-12-31T09:30:00Z")});
    throw Error("Expected a validation error");
  } catch (e) {
    if(e.code!==121) throw e;
    print(e.code, e.message);
    const schema=e.errInfo.details.clausesNotSatisfied[0].details;
    const bad=schema.schemaRulesNotSatisfied[0].propertiesNotSatisfied[0];
    print(bad.propertyName, "maximum:", bad.details[0].specifiedAs.maximum,
          "received:", bad.details[0].consideredValue);
  }
})();
