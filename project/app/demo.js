// A small driver client: O10 registration, then the same O3 ranking as Q02.
const { MongoClient } = require("mongodb");
async function main() {
  if (!process.env.MONGODB_URI) throw Error("Set MONGODB_URI first");
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const d = client.db("hotel_midterm");
    const joinedAt = new Date("2026-12-31T08:00:00Z");
    const batch = [
      {_id:"G-9001", fullName:"Ali Omar", email:"ali@example.com", joinedAt},
      {_id:"G-9002", fullName:"Dana Kim", email:"dana@example.com", joinedAt}
    ];
    const result = await d.collection("guests").insertMany(batch);
    console.log("Registered:", Object.values(result.insertedIds).join(", "));
    const hotels = await d.collection("hotels")
      .find({city:"Astana","rating.avg":{$gt:4}},
            {projection:{name:1,"rating.avg":1,"rating.count":1}})
      .sort({"rating.avg":-1,_id:1}).limit(3).toArray();
    for (const h of hotels)
      console.log(h._id,h.name,h.rating.avg.toFixed(2),"from",h.rating.count,"reviews");
  } finally { await client.close(); }
}
main().catch(e => { console.error(e.code===11000 ?
  "The demo guests already exist. Run app/demo.js INSTEAD of Q01 after rebuild." :
  "Driver failed. Check the URI, replica set and schema. Error code: "+(e.code??e.name));
  process.exitCode=1; });
