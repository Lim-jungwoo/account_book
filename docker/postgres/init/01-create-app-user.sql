-- 애플리케이션 전용 역할: DELETE/TRUNCATE 미부여(명시적 GRANT만 사용).
-- 마이그레이션은 postgres(superuser)로 실행해 테이블 소유자를 postgres로 유지해야
-- 소유자 권한으로 DELETE가 우회되지 않습니다. (Prisma DIRECT_URL 참고)

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'jungwoo') THEN
    CREATE ROLE jungwoo LOGIN PASSWORD 'jungwoo';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE account_book TO jungwoo;
GRANT USAGE ON SCHEMA public TO jungwoo;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, REFERENCES, TRIGGER ON TABLES TO jungwoo;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO jungwoo;
