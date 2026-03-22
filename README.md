# 좋은습관PT - 배포 가이드

## 프로젝트 구조

```
goodhabit-pt/
├── api/
│   └── analyze.js        ← Vercel 서버리스 함수 (Gemini API)
├── public/
│   └── manifest.json     ← PWA 설정
├── src/
│   ├── App.jsx           ← 메인 앱 (회원앱 + 코치대시보드)
│   ├── main.jsx          ← 진입점
│   └── index.css         ← Tailwind CSS
├── .env.example          ← 환경변수 템플릿
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── vercel.json           ← Vercel 라우팅 설정
└── README.md
```

## 배포 방법 (15분)

### 1단계: Gemini API 키 발급 (2분)

1. https://aistudio.google.com 접속 → Google 로그인
2. 좌측 "Get API Key" → "Create API Key" 클릭
3. 키 복사해두기 (AIzaSy...)

### 2단계: GitHub에 올리기 (3분)

```bash
# 프로젝트 폴더에서
git init
git add .
git commit -m "좋은습관PT 초기 배포"

# GitHub에서 새 저장소 만든 후
git remote add origin https://github.com/내아이디/goodhabit-pt.git
git push -u origin main
```

### 3단계: Vercel 배포 (5분)

1. https://vercel.com 접속 → GitHub 계정으로 로그인
2. "Add New Project" → 방금 만든 저장소 선택
3. Framework: "Vite" 자동 감지됨
4. **Environment Variables** 추가:
   - `GEMINI_API_KEY` = 1단계에서 복사한 키
5. "Deploy" 클릭 → 2~3분 후 완료!

### 4단계: 접속 확인 (1분)

- 배포 완료되면 `https://goodhabit-pt.vercel.app` 같은 주소가 나옴
- 모바일로 접속 → 사파리/크롬에서 "홈 화면에 추가" → 앱처럼 사용!

### 5단계: 커스텀 도메인 (선택)

Vercel 대시보드 → Settings → Domains에서 원하는 도메인 연결 가능

## 로컬 개발

```bash
npm install
npm run dev
```

> 로컬에서 Gemini API 테스트하려면 `.env` 파일 생성:
> ```
> GEMINI_API_KEY=AIzaSy_실제키
> ```

## 주요 기능

- **회원**: 식사 사진 촬영 → Gemini AI 영양소 분석, 습관 체크인
- **코치**: 레드플래그 회원 모니터링, 전체 현황 대시보드
- **AI**: 서버에서 Gemini API 호출 (API 키 노출 방지)
- **PWA**: 모바일 홈 화면 추가 시 앱처럼 작동

## 다음 확장 단계

- [ ] Supabase 연동 (회원 DB + 인증)
- [ ] 카카오톡 알림 연동
- [ ] 주간 리포트 자동 생성
- [ ] 사진 저장소 (Supabase Storage)
