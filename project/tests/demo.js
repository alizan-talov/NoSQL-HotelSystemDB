// Run once on a clean import. Repeatable reads surround the ordered writes.
(() => {
  const d=db.getSiblingDB("hotel_midterm");
  function file(n) {
    const paths=require("fs").readdirSync("queries/midterm");
    const f=paths.find(x=>x.startsWith("q"+String(n).padStart(2,"0")+"_"));
    print("\n"+f);
    load("queries/midterm/"+f);
  }
  function check(value,why){if(!value) throw Error(why);}
  load("tests/reject.js");
  load("tests/rollback.js");
  file(1); file(2); file(3); file(4);
  const id="B-261231-0190";
  check(d.bookings.findOne({_id:id}).status==="confirmed","Missing booking");
  load("tests/overlap.js");
  file(3); file(5); file(6);
  check(d.bookings.findOne({_id:id}).stay.nightlyKzt===32000 &&
    d.rooms.findOne({_id:"R-0721"}).nightlyKzt===38000,"Price mismatch");
  file(7);
  check(d.bookings.findOne({_id:id}).status==="cancelled","Cancellation failed");
  file(3); file(8); file(9); file(10);
  check(d.hotels.findOne({_id:"H-041"}).rating.avg===(720/170),"Wrong average");
  check(d.bookings.countDocuments({})===4801 && d.guests.countDocuments({})===1202,"Wrong totals");
  process.env.AFTER_DEMO="1";
  load("tests/verify.js");
})();
