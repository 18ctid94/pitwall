# PITWALL Renewal — Phase 1 Data Foundation

## 적용 범위
기존 18ctid94/f1-pitwall main 위에 추가하는 독립 데이터 모듈이다. 기존 파일 변경, UI 변경, 배포 워크플로 수정, localStorage migration 없음. 기존 게임 커리어 기록과 SVG 에셋은 건드리지 않는다. 압축 해제 후 저장소 루트에 폴더 구조를 유지하여 복사한다(숨김 폴더 .github 포함). 기존 파일과 충돌하면 덮어쓰지 말고 확인할 것.

## 데이터
- F1DB CC BY 4.0: 2026, 2027 시즌 스냅샷. 원본 커밋 1d456ade96225c8b2a104e5c026169a2ffbee0a2.
- 2026: 23 GP, 23개 레이스 결과, 드라이버 25 / 팀 11 최종 순위.
- 2027: 24 GP, 스프린트 10개, 결과/순위 미공개. 원천 일정 변경 가능.
- 카탈로그: 드라이버 25, 팀 11, 서킷 27. 시즌별 참가자 정보는 시즌 단위 목록이며 라운드별 엔트리로 사용하지 않는다.
- 날짜: UTC ISO 8601, 원천에서 시작 시각 누락이면 null. UI에서 현지 시간으로 표시할 것.
- 레이스 식별자(season-round), GP ID, 서킷 ID, 레이아웃 ID는 분리. 예: 2026 Bahrain GP의 Sepang 레이아웃과 2027 Bahrain 레이아웃은 별개.
- 상세 지도/코너/섹터 좌표는 Phase 2 대상이며 이 패키지는 위치 정합성을 확정하지 않는다.
- 권리 표기: public/f1/ATTRIBUTION.md를 배포에 유지한다. UI 출처/라이선스 표시는 후속 단계에서 연결.

## 로컬 테스트
Node.js 24 권장. 패키지 설치 없이 저장소 루트에서:
```sh
node --test scripts/f1/data.test.mjs
```
GitHub Actions의 PITWALL F1 data validation은 수동 실행 전용이다. 운영 배포를 자동 호출하지 않는다.

## 데이터 갱신 (선택)
F1DB 업데이트는 검증된 커밋 SHA를 명시한다. Python 3.9+, PyYAML 필요.
```sh
python3 -m pip install PyYAML
python3 scripts/f1/build-f1db.py --help
```
공개 GitHub API 호출 제한 및 원본 구조 변경에 유의하고, 갱신 후 새 시즌 데이터와 테스트 기대값을 함께 검토한다. 기존 데이터는 커밋으로 관리하고 회귀 검증 이후 배포한다.

Jolpica 선택형 평가(비상업적 사용에 한함):
```sh
node scripts/f1/jolpica.mjs 2026
node scripts/f1/jolpica.mjs 2027
```
결과 파일은 public/f1/live/ 아래 생성되며 gitignore 처리된다. 이 경로에 결과가 존재하는 상태에서 Vite 빌드를 하면 결과물이 복사될 수 있으므로 일반 공개 배포 빌드 전 제거한다. 제공 스냅샷에는 API 결과 파일을 포함하지 않는다. API 장애 시 검증된 기본 스냅샷 사용. 자동 갱신/스케줄링 또는 라이브 타이밍은 구현하지 않았다.

## QA 결과 (2026-12-29)
- 독립 Node 테스트: 7개 통과.
- 실제 Jolpica 조회: 2026 round 23까지 매핑 성공, 2027 결과 미공개 정상 처리.
- 429/불완전 페이지/ID 불일치/출처 revision 불일치: 테스트에서 차단.
- 현 단계는 기존 앱에 데이터를 연결하지 않았으므로 UI 변화 없음.
- 전체 앱 빌드, 실제 사용자 환경, 배포 후 브라우저 검증, 좌표 검증은 미실시.

## 다음 단계
Phase 2: 기존 SVG 기준 레이아웃 ID 매핑 및 바레인·스즈카·실버스톤·마드링 좌표 정합성 검증. 기존 자산 재사용을 우선한다.
Phase 3: 홈/일정/결과/순위/서킷 페이지 및 출처 UI 연결.
Phase 4: 팔로잉 팀 테마, 개인화, 기존 게임 기능 연결.
Phase 5: 모바일/데스크톱 회귀 QA, 데이터 갱신 운영 정책 확정.
