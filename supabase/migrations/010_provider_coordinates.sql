-- Add nullable geocoded coordinates for approved childcare providers.
-- Coordinates are populated only from verified geocoding (e.g. U.S. Census Geocoder / OSM Nominatim)
-- and left NULL when an address cannot be reliably matched.

ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'providers_latitude_range'
  ) THEN
    ALTER TABLE public.providers
      ADD CONSTRAINT providers_latitude_range
      CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'providers_longitude_range'
  ) THEN
    ALTER TABLE public.providers
      ADD CONSTRAINT providers_longitude_range
      CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'providers_coordinates_pair'
  ) THEN
    ALTER TABLE public.providers
      ADD CONSTRAINT providers_coordinates_pair
      CHECK ((latitude IS NULL) = (longitude IS NULL));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_providers_coordinates
  ON public.providers (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
