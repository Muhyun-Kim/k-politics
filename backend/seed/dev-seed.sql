-- 로컬 개발용 가상 데이터. 실존 인물·실제 기록이 아님.
-- 실존 인물의 이름이나 전과를 절대 넣지 않는다.
INSERT OR REPLACE INTO members (id,name,name_hanja,party,district,committee,elected_count,units,photo_url,source_url,updated_at) VALUES
 ('DEV001','예시의원가',NULL,'예시정당A','예시시 갑','예시위원회','초선','제22대',NULL,'https://example.com','2026-12-01T00:00:00Z'),
 ('DEV002','예시의원나',NULL,'예시정당B','비례대표','예시위원회','재선','제21대, 제22대',NULL,'https://example.com','2026-12-01T00:00:00Z'),
 ('DEV003','예시의원다',NULL,'예시정당A','예시군','예시위원회','초선','제22대',NULL,'https://example.com','2026-12-01T00:00:00Z');

INSERT OR REPLACE INTO bills (id,bill_no,title,assembly_age,committee,propose_date,status,detail_url,updated_at) VALUES
 ('DEVBILL1','2200001','예시법 일부개정법률안 (가상)',22,'예시위원회','2026-01-10','소관위 접수','https://example.com','2026-12-01T00:00:00Z'),
 ('DEVBILL2','2200002','예시 특별법안 (가상)',22,'예시위원회','2026-02-20','원안가결','https://example.com','2026-12-01T00:00:00Z');

INSERT OR REPLACE INTO bill_proposers (bill_id,member_id,role) VALUES
 ('DEVBILL1','DEV001','lead'),('DEVBILL1','DEV002','co'),('DEVBILL1','DEV003','co'),
 ('DEVBILL2','DEV002','lead'),('DEVBILL2','DEV001','co');

DELETE FROM criminal_records WHERE member_id LIKE 'DEV%';
INSERT INTO criminal_records (member_id,election_name,offense,sentence,decided_on,source_url,source_checked_at) VALUES
 ('DEV002','예시 선거 (가상)','예시 죄명 (가상 데이터)','예시 형량','2000-01-01','https://example.com','2026-12-01T00:00:00Z');
