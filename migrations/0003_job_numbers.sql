-- Pilot scorecard: money per job, entered by hand in /admin (NPR).
ALTER TABLE enquiries ADD COLUMN fee_npr INTEGER;
ALTER TABLE enquiries ADD COLUMN worker_pay_npr INTEGER;
ALTER TABLE enquiries ADD COLUMN cost_npr INTEGER;
ALTER TABLE enquiries ADD COLUMN hours REAL;
