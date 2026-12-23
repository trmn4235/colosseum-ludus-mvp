-- Keep the policy as strict as the RPC, even if read grants change later.
alter policy wardrobe_owner_read on ludus_costume_private.wardrobe_v323
  using (owner_id = (select auth.uid())
    and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, true));
