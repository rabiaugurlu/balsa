-- The studio's week. Everything here is made up.
-- "regulars" are members with a fixed place, so the classes look as full as in real life.
insert into weekly_classes (weekday, start_time, kind, instructor, level, places, regulars) values
  (0, '08:00', 'reformer', 'maya', 'Intermediate', 8, 5),
  (0, '09:00', 'first', 'maya', 'Beginner', 8, 4),
  (0, '10:00', 'mat', 'jonah', 'Beginner', 12, 6),
  (0, '18:00', 'reformer', 'maya', 'Advanced', 8, 8),
  (0, '19:30', 'restorative', 'lena', 'All levels', 10, 5),
  (1, '07:00', 'mat', 'jonah', 'Intermediate', 12, 5),
  (1, '09:30', 'reformer', 'maya', 'Beginner', 8, 6),
  (1, '12:15', 'slow-flow', 'lena', 'All levels', 14, 6),
  (1, '17:30', 'reformer', 'maya', 'Advanced', 8, 7),
  (1, '19:00', 'slow-flow', 'lena', 'Intermediate', 14, 10),
  (2, '08:00', 'reformer', 'maya', 'Intermediate', 8, 3),
  (2, '10:00', 'mat', 'jonah', 'Beginner', 12, 3),
  (2, '18:00', 'reformer', 'maya', 'All levels', 8, 6),
  (2, '18:30', 'first', 'jonah', 'Beginner', 8, 2),
  (2, '20:00', 'restorative', 'lena', 'All levels', 10, 10),
  (3, '07:00', 'mat', 'jonah', 'Advanced', 12, 8),
  (3, '09:30', 'reformer', 'maya', 'Intermediate', 8, 5),
  (3, '12:15', 'slow-flow', 'lena', 'All levels', 14, 8),
  (3, '17:30', 'reformer', 'maya', 'Beginner', 8, 8),
  (3, '19:00', 'mat', 'jonah', 'All levels', 12, 4),
  (4, '08:00', 'reformer', 'maya', 'Advanced', 8, 7),
  (4, '10:00', 'slow-flow', 'lena', 'All levels', 14, 7),
  (4, '12:15', 'mat', 'jonah', 'Intermediate', 12, 7),
  (4, '17:00', 'reformer', 'maya', 'Beginner', 8, 4),
  (4, '18:30', 'restorative', 'lena', 'All levels', 10, 7),
  (5, '09:00', 'reformer', 'maya', 'Intermediate', 8, 6),
  (5, '10:00', 'first', 'maya', 'Beginner', 8, 3),
  (5, '11:00', 'slow-flow', 'lena', 'All levels', 14, 5),
  (5, '12:30', 'mat', 'jonah', 'Beginner', 12, 6),
  (5, '16:00', 'restorative', 'lena', 'All levels', 10, 6),
  (6, '09:30', 'slow-flow', 'lena', 'All levels', 14, 9),
  (6, '11:00', 'reformer', 'maya', 'Intermediate', 8, 5),
  (6, '12:30', 'mat', 'jonah', 'Beginner', 12, 2),
  (6, '17:00', 'restorative', 'lena', 'All levels', 10, 8);

-- The four demo accounts. Their password is written on the login page on purpose: balsa-demo.
-- A real studio would add its own people here, each with a password only they know.
insert into people (id, name, email, role, instructor, password_hash) values
  ('ana', 'Ana Costa', 'ana@example.com', 'member', null, 'YW5hLS0tLS0tLS0tLS0tLQ.jH7Oevp8Dd57eFv4uG5Fai3y4mqaKmW1svTAO7ZDLhg'),
  ('maya', 'Maya Ellis', 'maya@balsa.example', 'owner', 'maya', 'bWF5YS0tLS0tLS0tLS0tLQ.fec5H1hIjW5bWs0agiguaOfh2kMyT__pKcEc6PPmOQI'),
  ('lena', 'Lena Ortiz', 'lena@balsa.example', 'instructor', 'lena', 'bGVuYS0tLS0tLS0tLS0tLQ.hyUcbs8b1sTwV0faBZ0iZ2S2tCE3bpN_i3WeHBDxjOc'),
  ('rabia', 'Rabia Uğurlu', 'rabia@balsa.example', 'support', null, 'cmFiaWEtLS0tLS0tLS0tLQ.fBWaET0At2FSMDZ0ZdyDkerjvvtduDWJiLU8XQ6CPGw');
