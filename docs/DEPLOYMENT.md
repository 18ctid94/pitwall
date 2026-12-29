# PITWALL RC2 — GitHub Pages 배포 가이드

## 작업 대상
- 신규: 18ctid94/pitwall (main)
- 기존: 18ctid94/f1-pitwall → f1-pitwall-old (예정)
- 현재 기존 원격 저장소는 수정하지 않았다. 새 저장소 생성/Pages 설정은 계정의 관리자 권한이 필요하다.

## 추천 순서 (기존 운영 서비스 보존)
1. 먼저 신규 pitwall 공개 저장소 생성. 기존 저장소와 분리한다.
2. 신규 저장소 Settings → Pages → Build and deployment → Source: GitHub Actions.
3. 이 ZIP의 최상위 파일/폴더(숨김 .github, .gitignore 포함)를 신규 저장소 루트에 복사. dist와 node_modules는 커밋하지 않는다.
4. 첫 커밋 및 push. Actions의 Build and deploy PITWALL 확인. 초기 push 시 Pages 설정이 준비 안 됐다면 설정 후 워크플로를 수동 재실행.
5. 예상 신규 주소 https://18ctid94.github.io/pitwall/ 접속 및 실기기 QA.
6. 신규 사이트 검증 후 기존 저장소를 f1-pitwall-old로 이름 변경. 기존 빌드 설정의 base 경로와 Pages 배포를 확인. 기존 주소의 자동 리디렉션을 가정하지 않는다.
7. 기존 커리어, 체크리스트와 언어 설정을 테스트. 동일 github.io origin이면 경로 변경 자체는 localStorage를 분리하지 않지만, 커스텀 도메인 변경 등 origin이 바뀌면 별도 백업/복원이 필요하다.
8. 신규 앱 게임 도구 링크가 변경된 기존 Pages 주소를 열도록 확인.

## 링크 임시 전환
RC2는 기본 게임 링크를 https://18ctid94.github.io/f1-pitwall-old/ 로 구성했다.
기존 이름을 아직 바꾸지 않았다면 신규 저장소 Settings → Secrets and variables → Actions → Variables에서 VITE_LEGACY_URL을 https://18ctid94.github.io/f1-pitwall/ 로 설정 후 워크플로 실행.
기존 서비스 이전 후 변수를 삭제하거나 새 주소로 바꾼 다음 재배포한다.

## 로컬 확인
Node 24:
```
npm ci
npm test
npm run build
npm run preview
```
자동 배포는 main push 및 수동 실행에서 npm ci, 테스트, 빌드, 정적 파일 배포를 수행한다. 외부 API 평가 결과는 배포되지 않도록 검사한다.
기존 저장소 이름 변경 및 실제 GitHub Actions/Pages 환경 검증은 미실시.
