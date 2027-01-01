// Q02 (O3). Which three Astana hotels rank highest above four stars?
const d = db.getSiblingDB("hotel_midterm");
d.hotels.find({city:"Astana", "rating.avg":{$gt:4}},
  {name:1, "rating.avg":1, "rating.count":1})
  .sort({"rating.avg":-1, _id:1}).limit(3)
  .forEach(h => print(h._id, h.name, h.rating.avg.toFixed(2),
                      "from", h.rating.count, "reviews"));
