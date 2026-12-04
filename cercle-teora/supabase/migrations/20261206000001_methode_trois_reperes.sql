-- =====================================================================
-- Méthode Makuku Matato : trois repères, Mpanzu, Nsaku, Nzinga
-- (remplacent Mwelo Ntangu, Mwelo mu Ntima, Mwelo Laka, Mwelo Mbunzu, Sambila)
-- Les contenus rattachés à un repère supprimé restent dans la Bibliothèque, sans thème.
-- =====================================================================
update public.themes set name = 'Mpanzu', position = 0, description = '' where is_method and name = 'Mwelo Ntangu';
update public.themes set name = 'Nsaku',  position = 1, description = '' where is_method and name = 'Mwelo mu Ntima';
update public.themes set name = 'Nzinga', position = 2, description = '' where is_method and name = 'Mwelo Laka';
delete from public.themes where is_method and name in ('Mwelo Mbunzu', 'Sambila');

insert into public.themes (name, position, is_method)
select v.name, v.position, true
from (values ('Mpanzu', 0), ('Nsaku', 1), ('Nzinga', 2)) as v(name, position)
where not exists (select 1 from public.themes t where t.name = v.name);
