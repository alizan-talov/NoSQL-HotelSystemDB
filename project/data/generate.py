"""Deterministic, fictional data. Python 3.11+; no dependencies."""
from datetime import date, datetime, timedelta
from pathlib import Path
from collections import Counter
import json, random
root=Path(__file__).resolve().parent
rng=random.Random(2508)
def sample(n):
    return json.loads((root/'samples'/(n+'.json')).read_text(encoding='utf8'))
def dt(d,h=9): return {'$date': f'{d}T{h:02}:00:00Z'}
def write(n,rows):
    (root/(n+'.json')).write_bytes((json.dumps(rows,ensure_ascii=False,indent=1)+'\n').encode())
    print(n,len(rows))
def days(d,n): return [(d+timedelta(days=i)).isoformat() for i in range(n)]
H,R,G,B,V=([sample(n)] for n in ['hotels','rooms','guests','bookings','reviews'])
for i,word in enumerate('Juniper Lotus Cedar Birch Orchard Amber Tulip Steppe Maple Dune Apricot Quartz Willow Rowan Silk Coral Linden Willowbank Summit Pearl Oasis Moss Jasmine'.split(),1):
    H.append(dict(_id=f'H-{i:03}',name=word+[' Place',' Hotel',' Inn',' Lodge'][i%4],
      city=['Astana','Almaty','Shymkent'][i%3],address=f'{10+i} {word} Street',
      policy=dict(checkIn=rng.choice(['14:00','15:00']),checkOut=rng.choice(['11:00','12:00']),
                  freeCancelHours=rng.choice([0,12,24,48,72]))))
for j,h in enumerate(H):
    for k in range(1 if j==0 else 0,20):
        t=rng.choices(['single','double','twin','family','suite'],[15,37,23,17,8])[0]
        cap={'single':1,'double':2,'twin':2,'family':4,'suite':3}[t]
        R.append(dict(_id=f'R-{j*20+k+1:04}',hotelId=h['_id'],number=str(101+k//5*100+k%5) if j else str(201+k),
          type=t,capacity=cap,nightlyKzt=1000*(rng.randint(8,21)+cap*5+j%4*3),active=rng.random()>.045))
first='Dana Adil Elena Igor Mira Damir Daniyar Arina Arman Anel Aliya Ansar Samat Assel Timur Leyla'.split()
last='Omarov Zhaksylyk Lee Bakyt Smagul Ilyas Nurlybek Tolegen Karim Kim Petrov Said Abay Rakhimov'.split()
for i in range(1,1200):
    G.append(dict(_id=f'G-{2000+i}',fullName=rng.choice(first)+' '+rng.choice(last),
                  email=f'guest{i}@example.com',joinedAt=dt(date(2025,1,1)+timedelta(days=rng.randrange(330)))))
# Assignment 3 guest and room are reserved for the demonstration.
hotels={h['_id']:h for h in H}
rooms={r['_id']:r for r in R}
pool=[r for r in R[1:] if r['active']]
weights=[(int(r['_id'][2:])-1)//20 for r in pool]
weights=[(j+1)**(-1.05) for j in weights]
busy=set()
while len(B)<4800:
    d=date(2026,3,1)+timedelta(days=rng.randrange(335))
    n=rng.choices([1,2,3,4,5,6,7],[26,33,19,11,6,3,2])[0]
    out=d+timedelta(days=n)
    if d<=date(2026,12,31)<out: continue
    created=d-timedelta(days=rng.randint(1,45))
    if created>date(2026,12,30): continue
    st='cancelled' if rng.random()<.10 else ('completed' if out<=date(2026,12,31) else 'confirmed')
    r=rng.choices(pool,weights)[0]
    nights=days(d,n)
    keys={(r['_id'],x) for x in nights}
    if st!='cancelled':
        if busy & keys: continue
        busy.update(keys)
    guest=G[1+int((rng.random()**1.45)*1199)]
    B.append(dict(_id=f'B-{d:%y%m%d}-{10000+len(B)}',guestId=guest['_id'],roomId=r['_id'],
      stay=dict(hotelName=hotels[r['hotelId']]['name'],roomNo=r['number'],nightlyKzt=r['nightlyKzt']),
      checkIn=d.isoformat(),checkOut=out.isoformat(),nights=nights,status=st,createdAt=dt(created)))
messages=['The lift was noisy at night.','We waited a long time for clean towels.',
          'A good location but the room was small.','The staff were helpful and the room was quiet.',
          'Excellent breakfast and a comfortable bed.']
eligible=[b for b in B[1:] if b['status']=='completed' and b['checkOut']<'2026-12-30']
for i,b in enumerate(rng.sample(eligible,799),1):
    h=rooms[b['roomId']]['hotelId']
    score=rng.choices(range(1,6),[3,6,12,30,49] if int(h[2:])%2 else [5,9,20,37,29])[0]
    d=date.fromisoformat(b['checkOut'])+timedelta(days=rng.randint(0,1))
    V.append(dict(_id=f'V-{d:%y%m%d}-{1000+i}',bookingId=b['_id'],hotelId=h,score=score,
            body=messages[score-1]+' We stayed in room '+b['stay']['roomNo']+'.',createdAt=dt(d,12)))
for h in H:
    scores=[v['score'] for v in V if v['hotelId']==h['_id']]
    total,count=sum(scores),len(scores)
    h['rating']=dict(sum=total,count=count,avg={'$numberDouble':str(total/count if count else 0.0)})
for name,rows in zip(['hotels','rooms','guests','bookings','reviews'],[H,R,G,B,V]): write(name,rows)
print(Counter(b['status'] for b in B))
print('Most booked:',Counter(rooms[b['roomId']]['hotelId'] for b in B).most_common(3))
