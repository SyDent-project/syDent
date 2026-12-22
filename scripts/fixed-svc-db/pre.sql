-- before M291: three clinics' «الصاق جسر» rows and one bridge-service session (the live state the rename must respect).
INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, price, target_part, category, bridge_svc) VALUES
  ('00000000-0000-0000-0000-0000000000d1', 'custom_1797092825110', 'الصاق جسر', 'ا', '#0284c7', '#0ea5e9', 500, 'arch', 'prosthodontics', true),
  ('00000000-0000-0000-0000-0000000000d2', 'custom_1797092825110', 'الصاق جسر العيادة', 'ا', '#0284c7', '#0ea5e9', 300, 'arch', 'prosthodontics', true),
  ('00000000-0000-0000-0000-0000000000d3', 'custom_1797092825110', 'الصاق جسر', 'ا', '#0284c7', '#0ea5e9', 0, 'bridge', 'prosthodontics', NULL),
  ('00000000-0000-0000-0000-0000000000d4', 'custom_x', 'الصاق جسر', 'ا', '#0284c7', '#0ea5e9', 0, 'arch', 'prosthodontics', true);
INSERT INTO ledger_sessions (id, doctor_id, type, cost, currency, arch, bridge_teeth, treatment_key) VALUES
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000d1', 'الصاق جسر', 500, 'SYP', 'U', '14,15,16', 'custom_1797092825110');
