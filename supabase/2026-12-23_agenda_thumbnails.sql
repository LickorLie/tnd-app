-- Thumbnail support for agenda items (feestjes), 23 dec 2026.
-- Adds image_url to events so each party can show a photo in the agenda list.
begin;
alter table public.events add column if not exists image_url text;
commit;
