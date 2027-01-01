// Q08 (O8). Which recent strong reviews discuss breakfast or staff?
const d = db.getSiblingDB("hotel_midterm");
d.reviews.find({
  hotelId:"H-041", $or:[{body:/breakfast/i}, {body:/staff/i}],
  $nor:[{score:{$lte:3}}, {body:/noisy/i}],
  body:{$not:/waited/i}
}, {score:1,createdAt:1,body:1})
  .sort({createdAt:-1,_id:-1}).limit(3)
  .forEach(v => print(v._id, v.score, v.body.split(".")[0]));
