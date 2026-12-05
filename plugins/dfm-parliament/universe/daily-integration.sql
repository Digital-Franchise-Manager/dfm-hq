alter table dfm_genesis.current_resident add column age_offset int not null default 0 check(age_offset between 0 and 364);
create table dfm_genesis.civic_daily(year int,day int,civilisation_id int references dfm_genesis.civilisation,population bigint,food numeric,wealth numeric,stability numeric,primary key(year,day,civilisation_id));
create table dfm_genesis.ecology_daily(year int,day int,species_id bigint references dfm_genesis.species,population bigint,primary key(year,day,species_id));
alter table dfm_genesis.civic_daily enable row level security;
alter table dfm_genesis.ecology_daily enable row level security;
revoke all on dfm_genesis.civic_daily,dfm_genesis.ecology_daily from public,anon,authenticated;
create function dfm_genesis.integrate_daily_history() returns trigger language plpgsql security invoker set search_path='' as $$ declare c record; p bigint; s bigint; begin
perform dfm_genesis.assert_creator();
if not exists(select 1 from dfm_universe.world where id=1 and simulation_status='running' and calendar_year=new.year and day=new.day) then raise exception 'Daily integration requires running clock'; end if;
if not exists(select 1 from dfm_genesis.time_approval where id=new.approval_id and creator_id=auth.uid() and not revoked and expires_at>clock_timestamp()) then raise exception 'Approval required'; end if;
for c in select * from dfm_genesis.civic_state loop
select count(*) into p from dfm_genesis.current_resident where alive and civilisation_id=c.civilisation_id;
update dfm_genesis.civic_state set food=greatest(0,food+(random()-.4)*p/365),wealth=greatest(0,wealth+p*random()/365),stability=greatest(0,least(100,stability+(random()-.5)/73)),knowledge=knowledge+random()/3650 where civilisation_id=c.civilisation_id;
if p>100 and random()<.03/365 then insert into dfm_genesis.nation(name,civilisation_id,foundation_year) values('Polity-'||c.civilisation_id||'-'||new.year||'-'||new.day,c.civilisation_id,new.year); end if;
if p>100 and random()<.02/365 then insert into dfm_genesis.sport(name,foundation_year) values('Field game-'||c.civilisation_id||'-'||new.year||'-'||new.day,new.year) returning id into s; insert into dfm_genesis.sport_participation values(s,c.civilisation_id,least(p,round(p*.01))); end if;
insert into dfm_genesis.civic_daily select new.year,new.day,civilisation_id,p,food,wealth,stability from dfm_genesis.civic_state where civilisation_id=c.civilisation_id;
end loop;
update dfm_genesis.current_resident set skill=least(100,skill+energy/36500),occupation=case when age<15 then 'learning' when skill>35 then 'craft' else 'agriculture' end where alive;
update dfm_genesis.species s set population=greatest(0,least(1000000,round(s.population*(1+(e.biodiversity/100-.5)*s.growth_rate/365)))) from dfm_genesis.environment e where e.continent_id=s.continent_id;
insert into dfm_genesis.ecology_daily select new.year,new.day,id,population from dfm_genesis.species;
return new; end $$;
create trigger integrate_daily after insert on dfm_genesis.daily_history for each row execute function dfm_genesis.integrate_daily_history();
revoke all on function dfm_genesis.integrate_daily_history() from public,anon,authenticated;