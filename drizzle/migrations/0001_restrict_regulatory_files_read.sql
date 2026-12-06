DROP POLICY IF EXISTS "Anyone reads regulatory files" ON storage.objects;
CREATE POLICY "Admins read regulatory files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'regulatory-docs' AND (select public.has_role((select auth.uid()), 'admin'::public.app_role)));