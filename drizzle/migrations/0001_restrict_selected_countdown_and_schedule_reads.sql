DROP POLICY "Anyone can view countdown" ON public.results_countdown;
CREATE POLICY "Public can view enabled countdown" ON public.results_countdown
FOR SELECT TO anon, authenticated
USING (is_enabled = true);
CREATE POLICY "Admins can view all countdowns" ON public.results_countdown
FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

DROP POLICY "Anyone can view schedules" ON storage.objects;
DROP POLICY "Authenticated users can view schedules" ON storage.objects;
CREATE POLICY "Authorized users can read accessible schedule files" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'schedules'
  AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR (
      (select public.is_user_approved((select auth.uid())))
      AND EXISTS (
        SELECT 1 FROM public.class_schedules cs
        WHERE cs.is_active = true
          AND split_part(cs.schedule_image_url, '?', 1) IN (
            '/storage/v1/object/sign/schedules/' || storage.objects.name,
            '/storage/v1/object/public/schedules/' || storage.objects.name
          )
        UNION ALL
        SELECT 1 FROM public.class_schedules cs
        WHERE cs.is_active = true
          AND (
            split_part(cs.schedule_image_url, '?', 1) LIKE '%/storage/v1/object/sign/schedules/' || storage.objects.name
            OR split_part(cs.schedule_image_url, '?', 1) LIKE '%/storage/v1/object/public/schedules/' || storage.objects.name
          )
      )
    )
  )
);