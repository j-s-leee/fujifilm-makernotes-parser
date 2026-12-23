-- ============================================================
-- Add the X-T6, the first X-Trans VI camera
--
-- resolve_camera_model_id() may already have added it from an
-- upload, without a sensor generation, so fill that in too.
-- ============================================================
INSERT INTO public.camera_models (name, sensor_generation)
VALUES ('X-T6', 'X-Trans VI')
ON CONFLICT (name) DO UPDATE
  SET sensor_generation = EXCLUDED.sensor_generation;
