// Run with mongosh from the repository root on a local test deployment.
db = db.getSiblingDB("a3_hotel_demo");
if (db.getCollectionNames().length !== 0) {
  throw new Error("a3_hotel_demo is not empty. Use an empty demo database.");
}
const fsA3 = require("fs");
const namesA3 = ["hotels", "rooms", "guests", "bookings", "reviews"];
const samplesA3 = namesA3.map(name =>
  EJSON.parse(fsA3.readFileSync("data/samples/" + name + ".json", "utf8"),
    {relaxed: false}));
for (let i = 0; i < namesA3.length; i++) {
  db.getCollection(namesA3[i]).insertOne(samplesA3[i]);
}
db.hotels.createIndex({city: 1, "rating.avg": -1, _id: 1});
db.rooms.createIndex({hotelId: 1, active: 1, capacity: 1});
db.rooms.createIndex({hotelId: 1, number: 1}, {unique: true});
db.guests.createIndex({email: 1}, {unique: true});
db.bookings.createIndex({roomId: 1, nights: 1}, {unique: true, partialFilterExpression: {status: "confirmed"}});
db.bookings.createIndex({guestId: 1, createdAt: -1, _id: -1});
db.reviews.createIndex({bookingId: 1}, {unique: true});
db.reviews.createIndex({hotelId: 1, createdAt: -1, _id: -1});


// O3. City ranking.
const cardsA3 = db.hotels.find(
  {city: "Astana"},
  {name: 1, city: 1, "rating.avg": 1, "rating.count": 1}
).sort({"rating.avg": -1, _id: 1}).limit(20).toArray();
printjson(cardsA3);
if (cardsA3.length !== 1 || cardsA3[0]._id !== "H-041") throw new Error("O3 failed");

// O2. Before a reservation, 305 is available.
const availableA3 = db.rooms.aggregate([
  {$match: {hotelId: "H-041", active: true, capacity: {$gte: 2}}},
  {$lookup: {
    from: "bookings", localField: "_id", foreignField: "roomId",
    pipeline: [
      {$match: {status: "confirmed",
        nights: {$in: ["2027-01-07", "2027-01-08"]}}},
      {$limit: 1}, {$project: {_id: 1}}
    ], as: "conflict"
  }},
  {$match: {"conflict.0": {$exists: false}}},
  {$project: {number: 1, type: 1, nightlyKzt: 1}}
]).toArray();
printjson(availableA3);
if (availableA3.length !== 1 || availableA3[0]._id !== "R-0721") throw new Error("O2 failed");

// O1. Simulated confirmation.
db.bookings.insertOne({
  _id: "B-261231-0190", guestId: "G-1042", roomId: "R-0721",
  stay: {hotelName: "Saryarka Garden Hotel",
         roomNo: "305", nightlyKzt: 32000},
  checkIn: "2027-01-07", checkOut: "2027-01-09",
  nights: ["2027-01-07", "2027-01-08"], status: "confirmed",
  createdAt: ISODate("2026-12-31T09:15:00Z")
}, {writeConcern: {w: "majority"}});
if (db.bookings.countDocuments({roomId:"R-0721",status:"confirmed",
    nights:{$in:["2027-01-07","2027-01-08"]}}) !== 1) throw new Error("O1 failed");

const afterA3 = db.rooms.aggregate([
  {$match: {hotelId: "H-041", active: true, capacity: {$gte: 2}}},
  {$lookup: {
    from: "bookings", localField: "_id", foreignField: "roomId",
    pipeline: [
      {$match: {status: "confirmed",
        nights: {$in: ["2027-01-07", "2027-01-08"]}}},
      {$limit: 1}, {$project: {_id: 1}}
    ], as: "conflict"
  }},
  {$match: {"conflict.0": {$exists: false}}},
  {$project: {number: 1, type: 1, nightlyKzt: 1}}
]).toArray();
if (afterA3.length !== 0) throw new Error("Booked room still visible");

// Different request, same room, one shared night: the room/night index must reject it.
const originalA3 = db.bookings.findOne({_id:"B-261231-0190"});
const overlapA3 = {...originalA3, _id:"B-261231-0191", checkIn:"2027-01-08",
  checkOut:"2027-01-10", nights:["2027-01-08","2027-01-09"]};
let blockedA3 = false;
try {
  db.bookings.insertOne(overlapA3);
} catch (err) {
  if (err.code !== 11000) throw err;
  blockedA3 = true;
}
if (!blockedA3) throw new Error("Overlapping booking was accepted");

// A stay that starts on the checkout date is valid.
const nextA3 = {...originalA3, _id:"B-261231-0192", checkIn:"2027-01-09",
  checkOut:"2027-01-10", nights:["2027-01-09"]};
db.bookings.insertOne(nextA3);
const cancelledA3 = db.bookings.updateOne(
  {_id:originalA3._id, guestId:"G-1042",status:"confirmed"},
  {$set:{status:"cancelled"}});
if (cancelledA3.modifiedCount !== 1) throw new Error("Cancellation failed");
const freeAgainA3 = db.rooms.aggregate([
  {$match: {hotelId: "H-041", active: true, capacity: {$gte: 2}}},
  {$lookup: {
    from: "bookings", localField: "_id", foreignField: "roomId",
    pipeline: [
      {$match: {status: "confirmed",
        nights: {$in: ["2027-01-07", "2027-01-08"]}}},
      {$limit: 1}, {$project: {_id: 1}}
    ], as: "conflict"
  }},
  {$match: {"conflict.0": {$exists: false}}},
  {$project: {number: 1, type: 1, nightlyKzt: 1}}
]).toArray();
if (freeAgainA3.length !== 1) throw new Error("Room was not released");
print("PASS: search, availability, reservation, overlap, checkout and cancellation.");
