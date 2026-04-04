-- 기존 PostgreSQL 데이터 디렉터리(이미 초기화된 볼륨)에 jungwoo를 붙일 때 사용합니다.
-- 실행 예: psql -h localhost -U postgres -d account_book -f backend/scripts/grant-jungwoo-privileges.sql

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'jungwoo') THEN
    CREATE ROLE jungwoo LOGIN PASSWORD 'jungwoo';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE account_book TO jungwoo;
GRANT USAGE ON SCHEMA public TO jungwoo;

GRANT SELECT, INSERT, UPDATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public TO jungwoo;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO jungwoo;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, REFERENCES, TRIGGER ON TABLES TO jungwoo;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO jungwoo;
