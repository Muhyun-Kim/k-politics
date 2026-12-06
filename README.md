# k-politics

국회의원별 입법 활동과 공식 공개 정보(전과 등)를 쉽게 조회하는 서비스.

- 요건·설계: [docs/](docs/)
- 프론트엔드 (Astro → Cloudflare Pages): [frontend/](frontend/)
- 백엔드 (Workers + Hono + D1): [backend/](backend/)

## 로컬 실행

```bash
npm install
cp backend/.dev.vars.example backend/.dev.vars   # BUILD_API_TOKEN 입력 (openssl rand -hex 32)
cp frontend/.env.example frontend/.env           # 같은 BUILD_API_TOKEN 입력
npm run db:migrate:local -w backend   # 로컬 D1 테이블 생성
npm run db:seed:local -w backend      # 가상 데이터 투입
npm run dev:backend                   # 터미널 1: http://127.0.0.1:8787
npm run dev:frontend                  # 터미널 2: http://localhost:4321
```

실제 데이터를 쓰려면 `backend/.env.example`을 복사해 `backend/.env`를 만들고 `ASSEMBLY_API_KEY`를 넣은 뒤 아래를 실행합니다.

```bash
npm run batch:assembly -w backend
npm run batch:apply:local -w backend
```

배포 절차는 [docs/architecture.md](docs/architecture.md)를 참고하세요.

## 라이선스

코드는 [MIT License](LICENSE)로 공개합니다. 서비스에 표시되는 데이터의 저작권과 이용 조건은 각 출처(열린국회정보, 중앙선거관리위원회)의 약관을 따릅니다.
