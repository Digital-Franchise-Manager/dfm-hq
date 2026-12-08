-- Static visual role definitions. Assignments belong to authenticated round squads, not player identities.
create table if not exists dfm_private.drl_player_card_role_definitions (
  code text primary key check (code in ('C','VC','E')),
  label text not null,
  background_hex text not null check (background_hex ~ '^#[0-9A-F]{6}$'),
  foreground_hex text not null default '#FFFFFF' check (foreground_hex = '#FFFFFF'),
  outline_hex text not null default '#FFFFFF' check (outline_hex = '#FFFFFF'),
  constraint drl_role_palette check (
    (code='C' and label='Captain' and background_hex='#FF9500') or
    (code='VC' and label='Vice Captain' and background_hex='#56B9F2') or
    (code='E' and label='Emergency' and background_hex='#9333EA')
  )
);
alter table dfm_private.drl_player_card_role_definitions enable row level security;
revoke all on table dfm_private.drl_player_card_role_definitions from public, anon, authenticated;
grant select on table dfm_private.drl_player_card_role_definitions to service_role;
insert into dfm_private.drl_player_card_role_definitions (code,label,background_hex)
values ('C','Captain','#FF9500'),('VC','Vice Captain','#56B9F2'),('E','Emergency','#9333EA')
on conflict (code) do nothing;
comment on table dfm_private.drl_player_card_role_definitions is 'Approved display definitions only; no row or indicator for an unassigned player. Never infer fantasy roles from public player metadata.';
