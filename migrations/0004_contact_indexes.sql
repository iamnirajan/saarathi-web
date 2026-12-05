-- Duplicate / abuse checks look up recent enquiries by normalised phone or email.
CREATE INDEX idx_enquiries_whatsapp_created ON enquiries(whatsapp, created_at);
CREATE INDEX idx_enquiries_email_created ON enquiries(email, created_at);
