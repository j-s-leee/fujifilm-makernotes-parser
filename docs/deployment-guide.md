# Deployment Guide

## Infrastructure

| Component | Service | Detail |
|-----------|---------|--------|
| Hosting | Vercel (Hobby Plan) | 1 project |
| Production | film-simulation.site | `main` branch |
| Preview | preview.film-simulation.site | `develop` branch |
| DB (prod) | Supabase `project-prod` | 상시 운영 |
| DB (dev) | Supabase `project-dev` | 개발/테스트용 |
| Storage | Cloudflare R2 (`cdn.film-simulation.site`) | 레시피 사진, 아바타. **dev와 prod가 같은 버킷을 사용** |
| DNS | Cloudflare | `cdn`은 R2 연결에 프록시가 필요 |

## Git Branch Strategy

```
main          ← 프로덕션 (Vercel 자동 배포)
  ↑ PR merge
develop       ← 통합 브랜치 (Vercel preview 자동 배포)
  ↑ PR merge
feature/*     ← 기능 개발 브랜치 (CI만 확인, 아래 참고)
```

> feature 브랜치의 Vercel preview는 현재 `supabaseUrl is required` 오류로 실패합니다. Supabase 변수가 그 브랜치의 Preview 환경에 없기 때문입니다. feature 브랜치도 배포하려면 Vercel의 Environment Variables에서 해당 변수의 Preview 범위를 모든 브랜치로 넓히세요.

---

## Supabase CLI 기본 사용법

### 설치 및 로그인

```bash
# 설치 (macOS)
brew install supabase/tap/supabase

# 로그인 (Access Token 필요: supabase.com → Account → Access Tokens)
supabase login
```

### 프로젝트 연결 (link / unlink)

`supabase link`는 로컬 프로젝트를 특정 Supabase 프로젝트에 연결합니다. **한 번에 하나의 프로젝트만 연결** 가능합니다.

```bash
# 프로젝트 연결
supabase link --project-ref <PROJECT_REF>

# DB 비밀번호 입력 프롬프트가 뜸. -p 옵션으로 직접 전달 가능:
supabase link --project-ref <PROJECT_REF> -p <DB_PASSWORD>

# 현재 연결 해제
supabase unlink
```

| 명령어 | 설명 |
|--------|------|
| `supabase link --project-ref <REF>` | 특정 프로젝트에 연결 (비밀번호 프롬프트) |
| `supabase link --project-ref <REF> -p <PW>` | 비밀번호 직접 전달하여 연결 |
| `supabase unlink` | 현재 연결 해제 |
| `supabase db push` | 연결된 프로젝트에 마이그레이션 적용 |
| `supabase db push --dry-run` | 실제 적용 없이 실행할 SQL 미리보기 |

> **Project Ref 확인**: Supabase Dashboard → Settings → General → Reference ID

---

## 마이그레이션 워크플로우

### 개발 → 운영 전체 흐름

```
1. feature/* 브랜치에서 마이그레이션 SQL 작성
2. dev DB에 마이그레이션 적용 → 코드 개발 및 테스트
3. PR 생성 → develop 머지 → preview 배포 확인
4. prod DB에 마이그레이션 적용
5. develop → main PR 머지 → Vercel 프로덕션 배포
```

> **핵심 원칙: DB 먼저, 코드 나중.** 마이그레이션을 먼저 적용하고, 코드를 배포합니다.

### Step 1: dev DB에 마이그레이션 적용

```bash
# dev 프로젝트에 연결
supabase link --project-ref <DEV_PROJECT_REF> -p <DEV_DB_PASSWORD>

# 적용할 마이그레이션 미리보기
supabase db push --dry-run

# 마이그레이션 적용
supabase db push
```

dev DB에서 코드 개발 및 기능 테스트를 진행합니다.

### Step 2: prod DB에 마이그레이션 적용

코드 배포(main 머지) **전에** prod DB에 마이그레이션을 적용합니다.

```bash
# dev 연결 해제 → prod 연결
supabase unlink
supabase link --project-ref <PROD_PROJECT_REF> -p <PROD_DB_PASSWORD>

# 적용할 마이그레이션 미리보기 (반드시 확인!)
supabase db push --dry-run

# 마이그레이션 적용
supabase db push

# 완료 후 다시 dev로 전환 (선택)
supabase unlink
supabase link --project-ref <DEV_PROJECT_REF> -p <DEV_DB_PASSWORD>
```

`--dry-run` 목록에 예상한 파일만 있는지 확인하고, 다른 파일이 섞여 있으면 적용하지 마세요.

#### `password authentication failed` 오류가 날 때

`supabase db push`가 `FATAL: password authentication failed for user "postgres" (SQLSTATE 28P01)`로 끝나면 연결된 프로젝트의 DB 비밀번호가 맞지 않는 것입니다. 비밀번호를 환경 변수로 직접 전달합니다.

```bash
SUPABASE_DB_PASSWORD="<DB_PASSWORD>" supabase db push --dry-run
SUPABASE_DB_PASSWORD="<DB_PASSWORD>" supabase db push
```

- dev와 prod의 비밀번호는 서로 다릅니다. 지금 연결된 프로젝트의 비밀번호인지 먼저 확인하세요.
- 비밀번호를 잊었다면 Supabase Dashboard의 Database 설정에서 재설정합니다. 앱은 API 키로 접속하므로 서비스에는 영향이 없습니다.
- 실제 비밀번호를 이 문서나 저장소에 적지 마세요. 이 저장소는 공개 상태입니다.

### Step 3: 코드 배포

prod DB 마이그레이션 확인 후 main 브랜치에 PR을 머지합니다. Vercel이 자동으로 빌드 및 배포합니다.

배포 후 확인:

- 홈, `/recipes`, 레시피 상세가 열리는지
- 로그인, 사진 업로드 후 `/recipes`에 바로 보이는지, 프로필 수정이 `/u/{username}`에 반영되는지
- 크론을 바꿨다면 다음 실행 후 Vercel의 Cron 로그

### 빠른 참조: dev ↔ prod 전환

```bash
# dev → prod 전환
supabase unlink
supabase link --project-ref <PROD_REF> -p <PROD_PW>

# prod → dev 전환
supabase unlink
supabase link --project-ref <DEV_REF> -p <DEV_PW>
```

> `supabase db push`는 멱등성이 있습니다. 이미 적용된 마이그레이션은 "Already up to date"로 건너뜁니다.

---

## Vercel 배포 설정

### Build Command

Vercel 빌드 시 마이그레이션은 실행하지 않고, `next build`만 실행합니다. 마이그레이션은 로컬에서 수동으로 적용합니다.

```bash
next build
```

### Environment Variables

Preview에는 dev, Production에는 prod Supabase 프로젝트의 값을 넣습니다. 값을 바꾸면 **재배포해야** 적용됩니다.

**브라우저에 공개되는 값:**

| 변수 | 용도 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Supabase publishable key |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | R2 공개 URL |
| `NEXT_PUBLIC_GA_ID` | Google Analytics (선택) |
| `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_FEED_SLOT` | AdSense (선택) |

**서버 전용:** 비밀 값은 Vercel에서 **Secret** 유형으로 저장합니다.

| 변수 | 용도 | 비밀 |
|------|------|------|
| `SUPABASE_SERVICE_ROLE_KEY` | RLS를 우회하는 서버 작업 | O |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | R2 업로드, 삭제 | O |
| `R2_ACCOUNT_ID`, `R2_BUCKET_NAME` | R2 위치 | |
| `OPENAI_API_KEY`, `REPLICATE_API_TOKEN` | AI 추천 검색 | O |
| `UPSTASH_REDIS_REST_TOKEN` | 요청 횟수 제한 | O |
| `UPSTASH_REDIS_REST_URL` | 요청 횟수 제한 | |
| `CRON_SECRET` | 크론 인증. **Production에만** 등록 | O |

### Cron

`vercel.json`에 정의된 `/api/cron/purge-deleted`가 매일 03:00 UTC(한국 시간 12:00)에 실행됩니다.

- 삭제된 지 30일이 지난 레시피와 R2 이미지를 **영구 삭제**하며, 한 번에 최대 200개를 처리합니다.
- `CRON_SECRET`이 없으면 항상 401로 거부됩니다.
- dev와 prod가 R2 버킷을 같이 쓰므로 로컬과 Preview에는 `CRON_SECRET`을 넣지 마세요. dev DB에 prod 데이터를 복사했다면 운영 이미지가 지워질 수 있습니다.

### 캐시

공개 페이지는 정적으로 캐시되고, 내용이 바뀌면 `lib/revalidate.ts`의 함수가 관련 페이지를 갱신합니다. SQL로 DB를 직접 수정하면 갱신되지 않으므로, 바로 반영하려면 재배포합니다.

---

## 마이그레이션 작성 가이드

### 파일 네이밍

```
supabase/migrations/YYYYMMDDHHMMSS_description.sql
```

예: `20260314100000_profile_terms_agreement.sql`

### 안전한 작업

| 작업 | 예시 | 비고 |
|------|------|------|
| 테이블 생성 | `CREATE TABLE` | 기존 코드에 영향 없음 |
| 컬럼 추가 | `ALTER TABLE ADD COLUMN ... DEFAULT` | DEFAULT 필수 |
| 인덱스 추가 | `CREATE INDEX CONCURRENTLY` | CONCURRENTLY로 락 방지 |
| VIEW 수정 | `CREATE OR REPLACE VIEW` | 안전 |
| 함수 수정 | `CREATE OR REPLACE FUNCTION` | 안전 |
| RLS 정책 추가 | `CREATE POLICY` | 안전 |

### 위험한 작업 (2단계 배포 필요)

**컬럼 삭제:**

```
[1차 배포]  코드에서 해당 컬럼 참조 전부 제거 → 배포
[2차 배포]  ALTER TABLE DROP COLUMN → 배포
```

**컬럼 이름 변경:**

```
[1차 배포]  새 컬럼 추가 + 데이터 복사 트리거 → 배포
[2차 배포]  코드를 새 컬럼으로 전환 → 배포
[3차 배포]  구 컬럼 삭제 → 배포
```

### VIEW + 종속 함수 변경

`recipes_with_stats` VIEW를 변경하면 이를 참조하는 함수도 함께 재생성해야 합니다.
`20260310000000_soft_delete_and_reports.sql` 참고:

```sql
DROP VIEW IF EXISTS public.recipes_with_stats CASCADE;
CREATE VIEW public.recipes_with_stats ...;

-- CASCADE로 삭제된 종속 함수들을 다시 생성
CREATE OR REPLACE FUNCTION get_trending_recipes(...) ...;
CREATE OR REPLACE FUNCTION match_recipes_by_image(...) ...;
```

---

## 롤백

- **코드 롤백**: Vercel Dashboard → 프로젝트 → Instant Rollback. Hobby 플랜은 바로 이전 프로덕션 배포로만 되돌릴 수 있습니다.
  - 롤백하면 `main`에 푸시해도 프로덕션 도메인에 자동 반영되지 않습니다. 수정본을 배포한 뒤 해당 배포를 **Promote to Production** 하면 자동 반영이 다시 켜집니다.
  - 더 이전으로 돌아가려면 `git revert` 후 `main`에 머지합니다.
- **DB 롤백**: Supabase Dashboard SQL Editor에서 수동 역방향 SQL 실행

---

## GitHub Actions

| 워크플로 | 실행 시점 | 내용 |
|----------|-----------|------|
| `ci.yml` | `develop`, `main`으로의 PR | 타입 체크 + 린트. Vercel 배포를 막지는 않음 |
| `deploy-prod.yml` | `main` PR 머지 | **현재 사용하지 않음.** GitHub Secrets가 없어 실패로 표시됨 |

`deploy-prod.yml`은 prod DB 마이그레이션까지 실행합니다. 전환하기 전에는 비활성화해 둡니다.

```bash
gh workflow disable "Deploy Production"
```

### 배포를 GitHub Actions로 전환할 때

1. Vercel Ignored Build Step으로 `main` 자동 배포 비활성화
2. `deploy-prod.yml` 상단에 적힌 GitHub Secrets 등록
3. `deploy-prod.yml`의 Node 버전을 `ci.yml`과 맞추기
4. `gh workflow enable "Deploy Production"`
