create table dfm_genesis.life_event(resident_id bigint references dfm_genesis.current_resident,year int,kind text,primary key(resident_id,year,kind));
alter table dfm_genesis.life_event enable row level security;
revoke all on dfm_genesis.life_event from public,anon,authenticated;
create or replace function dfm_genesis.execute_annual_step() returns void language plpgsql security invoker set search_path='' as $$ declare y int; c record; b bigint; d bigint; begin
select calendar_year into y from dfm_universe.world where id=1 and simulation_status='running' and day=1 for update;
if not found then raise exception 'Simulation paused or not at annual boundary'; end if;
with deceased as (update dfm_genesis.current_resident set alive=false where alive and random()<least(.95,.005+greatest(0,age-55)*.008) returning id) insert into dfm_genesis.life_event select id,y,'death' from deceased;
get diagnostics d=row_count;
update dfm_genesis.current_resident set age=age+1,skill=least(100,skill+energy/100),occupation=case when age<15 then 'learning' when skill>35 then 'craft' else 'agriculture' end where alive;
with newborn as (insert into dfm_genesis.current_resident(civilisation_id,age,sex,skill,parent_id,origin) select civilisation_id,0,case when random()<.5 then 'male' else 'female' end,0,id,'simulated_birth' from dfm_genesis.current_resident where alive and sex='female' and age between 18 and 40 and random()<.12 returning id,parent_id) insert into dfm_genesis.family_event(resident_id,related_id,year,kind) select id,parent_id,y,'parent' from newborn;
get diagnostics b=row_count;
insert into dfm_genesis.life_event select resident_id,y,'birth' from dfm_genesis.family_event where year=y and kind='parent';
update dfm_genesis.environment set temperature=temperature+(random()-.5)*2,rainfall=greatest(0,rainfall*(.9+random()*.2)),resources=greatest(0,resources-100),biodiversity=greatest(0,least(100,biodiversity+(random()-.55)*2));
update dfm_genesis.species set population=greatest(0,round(population*(1+growth_rate*(random()-.4))));
for c in select * from dfm_genesis.civic_state loop
update dfm_genesis.civic_state set food=greatest(0,food+(random()-.4)*(select count(*) from dfm_genesis.current_resident where alive and civilisation_id=c.civilisation_id)),stability=greatest(0,least(100,stability+(random()-.5)*5)),knowledge=knowledge+random()*.1 where civilisation_id=c.civilisation_id;
if random()<.03 then insert into dfm_genesis.nation(name,civilisation_id,foundation_year) values('Polity-'||c.civilisation_id||'-'||y,c.civilisation_id,y); end if;
if random()<.02 then insert into dfm_genesis.sport(name,foundation_year) values('Field game-'||c.civilisation_id||'-'||y,y); end if;
end loop;
if y=1908 then insert into dfm_genesis.sport(name,foundation_year) values('Rugby league',1908) on conflict(name) do nothing; end if;
insert into dfm_genesis.event(year,day,kind,payload) values(y,365,'annual_step',jsonb_build_object('births',b,'deaths',d));
update dfm_universe.world set calendar_year=y+1,simulation_status='paused' where id=1;
end $$;
revoke all on function dfm_genesis.execute_annual_step() from public,anon,authenticated;