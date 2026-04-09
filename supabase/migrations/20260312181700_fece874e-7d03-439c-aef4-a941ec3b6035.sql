CREATE POLICY "Allow public delete meeting_approvals"
ON public.meeting_approvals
FOR DELETE
TO public
USING (true);