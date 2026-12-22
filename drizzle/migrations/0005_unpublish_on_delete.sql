-- Unpublish entries when they are soft-deleted
-- Deleting a published entry from the library skips the app-level unpublish
-- (EntryCard never receives isPublished), so the database removes the matching
-- public_readings row automatically when is_deleted becomes true.

CREATE OR REPLACE FUNCTION public.unpublish_on_entry_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_deleted AND NOT OLD.is_deleted THEN
    DELETE FROM public.public_readings
    WHERE entry_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_entries_unpublish_on_delete
  AFTER UPDATE OF is_deleted ON public.entries
  FOR EACH ROW
  EXECUTE FUNCTION public.unpublish_on_entry_delete();

-- Also unpublish when an entry is hard-deleted ("Delete forever"),
-- so the public_readings row is not left orphaned.

CREATE OR REPLACE FUNCTION public.unpublish_on_entry_hard_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.public_readings
  WHERE entry_id = OLD.id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_entries_unpublish_on_hard_delete
  BEFORE DELETE ON public.entries
  FOR EACH ROW
  EXECUTE FUNCTION public.unpublish_on_entry_hard_delete();
