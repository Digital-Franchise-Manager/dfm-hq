create table dfm_universe.history_nation(year int,nation_id int references dfm_universe.nation(id),population bigint not null,gdp bigint not null,food_index numeric not null,employment numeric not null,primary key(year,nation_id));
create table dfm_universe.history_club(year int,club_id int references dfm_universe.founding_club(id),opening_cash bigint,grant_amount bigint,revenue bigint,expenses bigint,closing_cash bigint,supporters bigint,status text,primary key(year,club_id));
create table dfm_universe.history_incident(year int,nation_id int references dfm_universe.nation(id),kind text,impact numeric,primary key(year,nation_id,kind));
do $$ declare t text; begin foreach t in array array['history_nation','history_club','history_incident'] loop execute format('alter table dfm_universe.%I enable row level security',t); execute format('revoke all on dfm_universe.%I from public,anon,authenticated',t); end loop; end $$;
create function dfm_universe.replay_v7() returns integer language plpgsql security invoker set search_path='' as $$
declare y int; n record; c record; pop bigint; food numeric; jobs numeric; gdp bigint; cash bigint; rev bigint; cost bigint; grant_value bigint; closing bigint; supporters bigint; prior_status text; shock numeric; begin
perform pg_advisory_xact_lock(771026);
if exists(select 1 from dfm_universe.history_nation) then raise exception 'History already exists'; end if;
perform setseed(0.1908);
for y in 1..2026 loop
select population into pop from dfm_universe.annual_history where year=y;
for n in select id from dfm_universe.nation order by id loop
shock:=random(); food:=round((0.7+random()*0.6-case when shock<0.04 then 0.4 else 0 end)::numeric,3);
jobs:=round(greatest(0.4,least(0.99,0.88+(food-1)*0.25+random()*0.08))::numeric,3);
gdp:=round((pop/10.0)*(100+y*8)*food*jobs)::bigint;
insert into dfm_universe.history_nation values(y,n.id,pop/10+case when n.id<=pop%10 then 1 else 0 end,gdp,food,jobs);
if shock<0.04 then insert into dfm_universe.history_incident values(y,n.id,'agricultural shock',food); elsif shock>0.985 then insert into dfm_universe.history_incident values(y,n.id,'industrial expansion',jobs); end if;
end loop;
if y>=1908 then
for c in select f.id,s.nation_id from dfm_universe.founding_club f join dfm_universe.settlement s on s.id=f.id order by f.id loop
grant_value:=0; cash:=0; prior_status:='active';
if y=1908 then grant_value:=20000000; else select closing_cash,status into cash,prior_status from dfm_universe.history_club where year=y-1 and club_id=c.id; end if;
select food_index,employment into food,jobs from dfm_universe.history_nation where year=y and nation_id=c.nation_id;
if prior_status='folded' then rev:=0;cost:=0;supporters:=0; else supporters:=round((10000+random()*90000)*(1+(y-1908)/30.0)*jobs)::bigint; rev:=round((supporters*40+random()*2000000)*food)::bigint; cost:=round(2500000+random()*3500000+(y-1908)*35000)::bigint; end if;
closing:=cash+grant_value+rev-cost;
insert into dfm_universe.history_club values(y,c.id,cash,grant_value,rev,cost,closing,supporters,case when prior_status='folded' or closing<0 then 'folded' else 'active' end);
end loop; end if;
end loop; return 2026; end $$;
revoke all on function dfm_universe.replay_v7() from public,anon,authenticated;