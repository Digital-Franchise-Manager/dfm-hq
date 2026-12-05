create table dfm_genesis.millennium_history(year int, civilisation_id int references dfm_genesis.civilisation, population bigint not null check(population>=0), births bigint not null,deaths bigint not null, food_index numeric, knowledge numeric, primary key(year,civilisation_id));
alter table dfm_genesis.millennium_history enable row level security;
revoke all on dfm_genesis.millennium_history from public,anon,authenticated;
create function dfm_genesis.replay_millennium() returns void language plpgsql security invoker set search_path='' as $$ declare c record; y int; p bigint; b bigint; d bigint; f numeric; k numeric; begin
perform pg_advisory_xact_lock(12001001);
if not exists(select 1 from dfm_universe.world where id=1 and calendar_year=1 and day=1 and simulation_status='paused') or exists(select 1 from dfm_genesis.millennium_history) then raise exception 'Invalid starting state'; end if;
perform setseed(.12012);
for c in select * from dfm_genesis.civilisation order by id loop
p:=c.founders;k:=case when c.id=9 then 8 else 1 end;
for y in 1..1000 loop
f:=greatest(.35, .85+random()*.3-case when random()<.04 then .4 else 0 end);
b:=round(p*(.034+random()*.008)*f);
d:=least(p+b,round(p*(.031+random()*.007+greatest(0,1-f)*.035)));
p:=p+b-d;k:=k+random()*.08*f;
insert into dfm_genesis.millennium_history values(y,c.id,p,b,d,f,k);
end loop; end loop;
update dfm_universe.world set simulation_status='running' where id=1;
update dfm_universe.world set calendar_year=1001,day=1,simulation_status='paused',history_status='aggregate_millennium' where id=1;
insert into dfm_genesis.event(year,day,kind,payload) values(1001,1,'aggregate_millennium_completed','{"years":1000,"model":"annual demographic cohorts","individualHistories":false}');
end $$;
revoke all on function dfm_genesis.replay_millennium() from public,anon,authenticated;