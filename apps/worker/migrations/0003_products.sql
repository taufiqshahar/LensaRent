-- ADR-033: more than one camera model. Every unit and every booking belongs to a product
-- (settings.products ids). Existing rows are the DJI Osmo Pocket 4P.
ALTER TABLE units ADD COLUMN product_id TEXT NOT NULL DEFAULT 'pocket-4p'
  CHECK (length(product_id) BETWEEN 1 AND 40 AND product_id NOT GLOB '*[^a-z0-9-]*');

ALTER TABLE bookings ADD COLUMN product_id TEXT NOT NULL DEFAULT 'pocket-4p'
  CHECK (length(product_id) BETWEEN 1 AND 40 AND product_id NOT GLOB '*[^a-z0-9-]*');

-- Availability is counted per product: the active units of one model.
CREATE INDEX units_product_status ON units (product_id, status, sort_order);

-- Second line (the Worker checks first): a booking's unit is of the booked product.
CREATE TRIGGER bookings_unit_matches_product_insert
BEFORE INSERT ON bookings
WHEN (SELECT product_id FROM units WHERE id = NEW.unit_id) IS NOT NEW.product_id
BEGIN
  SELECT RAISE(ABORT, 'booking unit is not of the booked product');
END;

CREATE TRIGGER bookings_unit_matches_product_update
BEFORE UPDATE OF unit_id, product_id ON bookings
WHEN (SELECT product_id FROM units WHERE id = NEW.unit_id) IS NOT NEW.product_id
BEGIN
  SELECT RAISE(ABORT, 'booking unit is not of the booked product');
END;

-- A unit cannot change model while it has bookings of the old one.
CREATE TRIGGER units_product_change_guard
BEFORE UPDATE OF product_id ON units
WHEN EXISTS (SELECT 1 FROM bookings WHERE unit_id = NEW.id AND product_id IS NOT NEW.product_id)
BEGIN
  SELECT RAISE(ABORT, 'unit has bookings of another product');
END;
