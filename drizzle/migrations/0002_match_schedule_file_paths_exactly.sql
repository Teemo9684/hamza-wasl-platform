ALTER POLICY "Authorized users can read accessible schedule files" ON storage.objects
USING (
  bucket_id = 'schedules'
  AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR (
      (select public.is_user_approved((select auth.uid())))
      AND EXISTS (
        SELECT 1 FROM public.class_schedules cs
        WHERE cs.is_active = true
          AND (
            right(split_part(cs.schedule_image_url, '?', 1), length('/storage/v1/object/sign/schedules/' || storage.objects.name)) = '/storage/v1/object/sign/schedules/' || storage.objects.name
            OR right(split_part(cs.schedule_image_url, '?', 1), length('/storage/v1/object/public/schedules/' || storage.objects.name)) = '/storage/v1/object/public/schedules/' || storage.objects.name
          )
      )
    )
  )
);