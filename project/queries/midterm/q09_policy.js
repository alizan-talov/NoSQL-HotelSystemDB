// Q09 (O6). When can the guest arrive and how early must they cancel?
const d = db.getSiblingDB("hotel_midterm");
const h = d.hotels.findOne({_id:"H-041"}, {name:1,policy:1});
print(h.name, "| Check-in:", h.policy.checkIn,
      "| Check-out:", h.policy.checkOut);
print("Free cancellation:", h.policy.freeCancelHours, "hours before arrival");
