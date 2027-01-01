(() => {
  const d=db.getSiblingDB("hotel_midterm"),fs=require("fs");
  for (const name of ["hotels","rooms","guests","reviews"]) {
    const rows=EJSON.parse(fs.readFileSync("data/"+name+".json","utf8"),{relaxed:false});
    print(name, Object.keys(d.getCollection(name).insertMany(rows).insertedIds).length);
  }
})();
