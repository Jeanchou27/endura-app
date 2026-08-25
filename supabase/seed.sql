-- ENDURA — Programme de base (Lundi -> Vendredi + sortie longue le samedi)
-- 1) Remplace TON_USER_ID_ICI par ton UUID (Supabase > Authentication > Users, colonne "UID")
--    -> crée d'abord ton compte depuis l'appli, PUIS reviens exécuter ce script.
-- 2) Les charges indiquées sont des points de départ (ex: développé couché 80kg donné en exemple) :
--    ajuste-les à tes vrais chiffres directement dans Supabase > Table Editor > program_exercises.

do $$
declare
  v_user_id uuid := 'TON_USER_ID_ICI';
  v_program_id uuid;
  v_day_id uuid;
begin
  insert into programs (user_id, name, is_active)
  values (v_user_id, 'Programme de base', true)
  returning id into v_program_id;

  -- LUNDI (1) — PECS LOURD
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 1, 'PECS — LOURD', 'strength', 60, 1)
  returning id into v_day_id;

  insert into program_exercises (program_day_id, exercise_name, target_sets, target_reps, target_rir, target_load_kg, rest_seconds, sort_order) values
  (v_day_id, 'Développé couché', 4, 6, 2, 80, 150, 1),
  (v_day_id, 'Développé incliné haltères', 3, 8, 2, 24, 120, 2),
  (v_day_id, 'Dips lestés', 3, 8, 2, 10, 120, 3),
  (v_day_id, 'Extension triceps poulie', 3, 12, 1, 25, 90, 4);

  -- MARDI (2) — DOS LOURD
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 2, 'DOS — LOURD', 'strength', 60, 2)
  returning id into v_day_id;

  insert into program_exercises (program_day_id, exercise_name, target_sets, target_reps, target_rir, target_load_kg, rest_seconds, sort_order) values
  (v_day_id, 'Soulevé de terre', 4, 5, 2, 100, 180, 1),
  (v_day_id, 'Tirage horizontal', 4, 8, 2, 60, 120, 2),
  (v_day_id, 'Tractions lestées', 3, 6, 2, 0, 120, 3),
  (v_day_id, 'Curl biceps barre', 3, 10, 1, 30, 90, 4);

  -- MERCREDI (3) — JAMBES
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 3, 'JAMBES', 'strength', 65, 3)
  returning id into v_day_id;

  insert into program_exercises (program_day_id, exercise_name, target_sets, target_reps, target_rir, target_load_kg, rest_seconds, sort_order) values
  (v_day_id, 'Squat', 4, 6, 2, 90, 180, 1),
  (v_day_id, 'Presse à cuisses', 3, 10, 2, 140, 120, 2),
  (v_day_id, 'Leg curl', 3, 12, 1, 40, 90, 3),
  (v_day_id, 'Mollets debout', 4, 15, 1, 60, 60, 4);

  -- JEUDI (4) — PECS
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 4, 'PECS', 'strength', 50, 4)
  returning id into v_day_id;

  insert into program_exercises (program_day_id, exercise_name, target_sets, target_reps, target_rir, target_load_kg, rest_seconds, sort_order) values
  (v_day_id, 'Développé couché haltères', 3, 10, 2, 30, 120, 1),
  (v_day_id, 'Écarté poulie', 3, 12, 1, 15, 90, 2),
  (v_day_id, 'Pompes lestées', 3, 12, 2, 0, 90, 3);

  -- VENDREDI (5) — DOS
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 5, 'DOS', 'strength', 50, 5)
  returning id into v_day_id;

  insert into program_exercises (program_day_id, exercise_name, target_sets, target_reps, target_rir, target_load_kg, rest_seconds, sort_order) values
  (v_day_id, 'Rowing barre', 4, 10, 2, 50, 120, 1),
  (v_day_id, 'Tirage vertical', 3, 12, 1, 55, 90, 2),
  (v_day_id, 'Face pull', 3, 15, 1, 20, 60, 3);

  -- SAMEDI (6) — SORTIE LONGUE (construction de l'objectif 10km)
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 6, 'SORTIE LONGUE', 'run', 50, 6);

  -- DIMANCHE (0) — REPOS
  insert into program_days (program_id, day_of_week, label, session_type, estimated_duration_min, sort_order)
  values (v_program_id, 0, 'REPOS', 'rest', 0, 7);

end $$;
