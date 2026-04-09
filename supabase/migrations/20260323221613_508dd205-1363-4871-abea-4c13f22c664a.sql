
ALTER TABLE public.it_project_handovers
  ADD COLUMN source_type text DEFAULT 'project',
  ADD COLUMN dev_request_id uuid REFERENCES public.it_dev_requests(id) ON DELETE SET NULL;

ALTER TABLE public.it_project_handovers
  ALTER COLUMN project_id DROP NOT NULL;
