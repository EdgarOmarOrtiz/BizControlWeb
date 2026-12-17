-- Después de seed.js: pone fecha y hora reales al historial (status_events lo escriben disparadores al insertar,
-- así que todo quedó con la hora de la siembra) y agrega los pasos intermedios. Solo para la base de PRUEBA.
set session_replication_role = replica;
update status_events e set at = q.created_at from quotes q where e.entity = 'quote' and e.entity_id = q.id and e.status = 'draft';
update status_events e set at = q.sent_at from quotes q where e.entity = 'quote' and e.entity_id = q.id and e.status = 'sent';
update status_events e set at = q.sent_at + interval '2 days 3 hours' from quotes q where e.entity = 'quote' and e.entity_id = q.id and e.status in ('accepted', 'rejected');
insert into status_events (client_id, entity, entity_id, status, amount, at) select client_id, 'quote', id, 'draft', total, created_at from quotes where status in ('sent', 'accepted', 'rejected');
insert into status_events (client_id, entity, entity_id, status, amount, at) select client_id, 'quote', id, 'sent', total, sent_at from quotes where status in ('accepted', 'rejected');
update status_events e set at = j.created_at from jobs j where e.entity = 'job' and e.entity_id = j.id and e.status in ('pending', 'scheduled');
update status_events e set at = (j.scheduled_for + coalesce(j.start_time, '08:00'))::timestamp at time zone 'America/Puerto_Rico' from jobs j where e.entity = 'job' and e.entity_id = j.id and e.status = 'in_progress';
update status_events e set at = j.completed_at from jobs j where e.entity = 'job' and e.entity_id = j.id and e.status = 'done';
insert into status_events (client_id, entity, entity_id, status, amount, at) select client_id, 'job', id, 'scheduled', total, created_at + interval '1 hour' from jobs where status in ('done', 'in_progress');
insert into status_events (client_id, entity, entity_id, status, amount, at) select client_id, 'job', id, 'in_progress', total, (scheduled_for + coalesce(start_time, '08:00'))::timestamp at time zone 'America/Puerto_Rico' from jobs where status = 'done';
update status_events e set at = i.created_at from invoices i where e.entity = 'invoice' and e.entity_id = i.id and e.status = 'issued';
update status_events e set at = p.paid_at from invoice_payments p where e.entity = 'invoice' and e.entity_id = p.invoice_id and e.status in ('paid', 'partial');
set session_replication_role = origin;
