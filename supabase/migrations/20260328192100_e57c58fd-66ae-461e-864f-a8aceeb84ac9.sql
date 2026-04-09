
-- Allow anonymous read access to prizes tables for testing
CREATE POLICY "Allow anon read" ON academy_prizes_inventory FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anon read" ON academy_prizes_receipts FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anon read" ON academy_prizes_dispensing FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anon read" ON academy_prizes_audit FOR SELECT TO anon USING (true);
