create table dfm_universe.fixture(season int not null, division int not null, round int not null, home int references dfm_universe.club(id), away int references dfm_universe.club(id), home_score int, away_score int, primary key(season,division,round,home),check(home<>away));
alter table dfm_universe.fixture enable row level security;
revoke all on dfm_universe.fixture from public,anon,authenticated;
insert into dfm_universe.fixture(season,division,round,home,away)
select 1,d,r+1+leg*19, d*0+(d-1)*20+1+case when leg=0 then a else b end,(d-1)*20+1+case when leg=0 then b else a end
from generate_series(1,5) d cross join generate_series(0,18) r cross join generate_series(0,9) p cross join generate_series(0,1) leg
cross join lateral(select case when p=0 then 19 else (r+p)%19 end a, (r+19-p)%19 b) x;
insert into dfm_universe.fixture(season,division,round,home,away)
select 1,d,39+leg,(d-1)*20+2*p+1+leg,(d-1)*20+2*p+2-leg from generate_series(1,5)d cross join generate_series(0,9)p cross join generate_series(0,1)leg;
create function dfm_universe.advance_day() returns integer language plpgsql security invoker set search_path='' as $$ declare next_day int; begin update dfm_universe.world set day=day+1 where id=1 returning day into next_day; update dfm_universe.settlement set temperature=round((20+8*sin((next_day+id)::numeric/20))::numeric,1), rainfall=round(greatest(0,10*sin((next_day*3+id)::numeric/7))::numeric,1); insert into dfm_universe.event(day,kind,payload) values(next_day,'weather_cycle',jsonb_build_object('settlements',100)); return next_day; end $$;
revoke all on function dfm_universe.advance_day() from public,anon,authenticated;