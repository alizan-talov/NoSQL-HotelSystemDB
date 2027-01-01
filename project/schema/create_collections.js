// Run only on an empty hotel_midterm. All declared fields are required.
(() => {
  const d = db.getSiblingDB("hotel_midterm");
  if (d.getCollectionNames().length) throw Error("Expected empty hotel_midterm");
  const obj = properties => ({bsonType:"object", additionalProperties:false,
    required:Object.keys(properties), properties});
  const str = (pattern,maxLength,minLength=1) =>
    ({bsonType:"string",pattern,maxLength,minLength});
  const label = (max,min=1) => str("^\\S(?:[\\s\\S]*\\S)?$",max,min);
  const num = (minimum,maximum) => ({bsonType:"int",minimum,maximum});
  const opt = (...values) => ({bsonType:"string",enum:values});
  const stamp = {bsonType:"date"};
  const hotelId=str("^H-[0-9]{3}$",5), roomId=str("^R-[0-9]{4}$",6);
  const guestId=str("^G-[0-9]{4,12}$",14);
  const bookingId=str("^B-[0-9]{6}-[0-9]{4,12}$",21);
  const roomNo=str("^[A-Za-z0-9]{1,8}$",8), price=num(5000,2000000);
  const clock=str("^([01][0-9]|2[0-3]):[0-5][0-9]$",5);
  const day=str("^[0-9]{4}-[0-9]{2}-[0-9]{2}$",10);
  function create(name,props,rules=null) {
    d.createCollection(name,{
      validator:rules ? {$jsonSchema:obj(props),$expr:rules} : {$jsonSchema:obj(props)},
      validationLevel:"strict",validationAction:"error"
    });
  }
  create("hotels",{
    _id:hotelId,name:label(100),city:opt("Astana","Almaty","Shymkent"),address:label(160),
    policy:obj({checkIn:clock,checkOut:clock,freeCancelHours:num(0,168)}),
    rating:obj({sum:num(0,500000000),count:num(0,100000000),
                avg:{bsonType:"double",minimum:0,maximum:5}})
  },{$and:[
    {$lte:["$policy.checkOut","$policy.checkIn"]},
    {$gte:["$rating.sum","$rating.count"]},
    {$lte:["$rating.sum",{$multiply:[5,"$rating.count"]}]},
    {$eq:["$rating.avg",{$cond:[{$gt:["$rating.count",0]},
      {$divide:["$rating.sum","$rating.count"]},0]}]}
  ]});
  create("rooms",{
    _id:roomId,hotelId,number:roomNo,type:opt("single","double","twin","family","suite"),
    capacity:num(1,8),nightlyKzt:price,active:{bsonType:"bool"}
  });
  create("guests",{
    _id:guestId,fullName:label(100),
    email:str("^[a-z0-9]+([._%+-][a-z0-9]+)*@[a-z0-9-]+([.][a-z0-9-]+)*[.][a-z]{2,}$",254),
    joinedAt:stamp
  },{$lte:["$joinedAt","$$NOW"]});
  // Bound the iteration by array size rather than an untrusted date difference.
  const localDate = s => ({$dateFromString:{dateString:s,format:"%Y-%m-%d",
    timezone:"+05:00",onError:null,onNull:null}});
  const advance = n => ({$dateToString:{format:"%Y-%m-%d",timezone:"+05:00",
    date:{$dateAdd:{startDate:localDate("$checkIn"),unit:"day",amount:n}}}});
  const size = {$size:"$nights"};
  create("bookings",{
    _id:bookingId,guestId,roomId,stay:obj({hotelName:label(100),roomNo,nightlyKzt:price}),
    checkIn:day,checkOut:day,nights:{bsonType:"array",minItems:1,maxItems:30,
      uniqueItems:true,items:day},status:opt("confirmed","cancelled","completed"),createdAt:stamp
  },{$and:[
    {$ne:[localDate("$checkIn"),null]},
    {$eq:["$checkOut",advance(size)]},
    {$eq:["$nights",{$map:{input:{$range:[0,size]},as:"i",in:advance("$$i")}}]},
    {$lte:["$createdAt",localDate("$checkIn")]}
  ]});
  create("reviews",{
    _id:str("^V-[0-9]{6}-[0-9]{3,12}$",21),bookingId,hotelId,
    score:num(1,5),body:label(1000,10),createdAt:stamp
  },{$lte:["$createdAt","$$NOW"]});
  d.hotels.createIndex({city:1,"rating.avg":-1,_id:1});
  d.rooms.createIndex({hotelId:1,active:1,capacity:1});
  d.rooms.createIndex({hotelId:1,number:1},{unique:true});
  d.guests.createIndex({email:1},{unique:true});
  d.bookings.createIndex({roomId:1,nights:1},{name:"one_confirmed_room_night",
    unique:true,partialFilterExpression:{status:"confirmed"}});
  d.bookings.createIndex({guestId:1,createdAt:-1,_id:-1});
  d.reviews.createIndex({bookingId:1},{unique:true});
  d.reviews.createIndex({hotelId:1,createdAt:-1,_id:-1});
  print("Created 5 strict validators and 8 secondary indexes.");
})();
