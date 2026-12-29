# AI Conference Watch

> **2027 BK21 · CORE · CCF · 한국정보과학회(KIISE) · 국내 주요 학술대회 인터랙티브 캘린더**  
> **License:** MIT License — **동아대학교 데이터사이언스랩 (Data Science Lab, Dong-A University)**

## 🌐 라이브 배포 주소 (GitHub Pages)

- **공식 공유 링크:** https://www.datasciencelabs.org/top_conf/
- **GitHub Pages 주소:** https://datascience-labs.github.io/top_conf/

## ✨ 주요 기능

- **다중 권위 등급 통합:** BK21 인정 IF (4/3/2/1) · 한국정보과학회(KIISE 최우수/우수) · **CORE (`A*`/`A`/`B`/`C`)** · **CCF (`A`/`B`/`C`)**
- **추가 트랙 지원:** **Demo · Short · Student/DC · Special · Industry · Workshop** 트랙 마감일 포함
- **트랙별 Acceptance Rate 한눈에 보기 & 학생 추천 가이드:** 2025~2026 공식 통계 기반 Main·Oral·Findings·Short·Demo·Student 트랙별 채택률 비교 및 **대학원생 / 학부생(3–4학년) 맞춤 학술대회 추천 코스** 제공
- **국내 주요 학술대회 포함:** 한국정보과학회(KIISE: KCC/KSC/KCSE), **한국콘텐츠학회(KOCONA/ICCC)**, **한국정보통신학회(KIICE)**, **한국통신학회(KICS)**, **한국멀티미디어학회(KMMS)**
- **국문 / 영문 전환 (KO / EN):** 상단 언어 전환 버튼으로 전체 UI를 한국어·영어로 즉시 전환
- **구글 캘린더 스타일 월간 뷰:** 미니 캘린더, 다일(Multi-day) 가로 스팬 바, 일정 구분·등급·분야 체크박스 필터, `+ 일정 추가`
- **선택형 `.ics` 내보내기:** 즐겨찾기(관심 학회)만, 직접 선택한 일부 학회만, 또는 원하는 일정 유형(Submission/Demo·Short·Student/Rebuttal/행사)만 골라 `.ics` 다운로드
- **마감 시간대 및 ICS:** 공식 시각이 검증된 SIGIR·WWW·KDD Research 2027 마감은 원문 날짜(23:59 AoE, UTC−12)와 한국시간(다음 날 20:59 KST)을 구분합니다. ICDE Research 2차는 17:00 Pacific Time(미국 서부 표준시/서머타임 반영, 다음 날 10:00/09:00 KST)입니다. 최종본 제출(camera-ready)도 공지된 시각이 확인된 ICDE·KDD Research에 한해 별도 일정으로 제공합니다. 캘린더/카운트다운은 KST 날짜, 상세 화면은 두 날짜, ICS는 동일 시각의 UTC 타임스탬프를 사용합니다. 통보일(예정일 표기 포함)·행사·리버털 기간 등은 원문 날짜의 종일 일정으로 유지합니다. 출처: [SIGIR Full CFP](https://sigir2027.org/pages/submit-full.html) · [SIGIR 공식 마감 정책](https://sigir2027.org/pages/policies) · [WWW Important Dates](https://www2027.thewebconf.org/important-dates/) · [ICDE Important Dates](https://icde2027.github.io/important-dates.html) · [ICDE Research CFP](https://icde2027.github.io/cf-research-papers.html) · [KDD Research CFP](https://kdd2027.kdd.org/research-track-call-for-papers/).
- **월간 자동 업데이트 (추정 학회 전용):** 매월 1일 GitHub Actions([monthly-update.yml](.github/workflows/monthly-update.yml))가 [update_estimated_conferences.py](scripts/update_estimated_conferences.py)를 실행해 **이미 확정(`confirmed`)된 학회는 건드리지 않고 추정(`estimated`) 학회만 자동 점검·갱신** 후 GitHub Pages에 재배포합니다.

### 로컬 실행 및 빌드
```bash
npm install
npm run dev      # 로컬 개발 서버 실행
npm run build    # 배포용 정적 번들 생성 (dist/)
npm run test:deadlines  # 공식일자/KST/ICS 회귀 검증
python scripts/update_estimated_conferences.py --dry-run  # 월간 업데이터 점검
```

---

# Top Conference 자동 발굴 도구

이 도구는 **top-conf.md**에 기록된 216개 우수학술대회의 2026년 공식 웹사이트 및 CFP(Call For Papers) 정보를 자동으로 검색하고 추출합니다.

## 📋 개요

- **목적**: 마크다운 테이블 형식의 학회 목록에서 현재 미입력된 항목(학회일자, 제출 마감일, 접수 트랙, 채택률 등)을 자동 재조사
- **방식**: Bing RSS + DuckDuckGo HTML 검색으로 학회별 공식 사이트 후보 발굴 → 페이지 크롤링으로 정보 추출
- **출력**: CSV, JSON, 보강된 마크다운 파일 세 가지 형식
- **언어**: Python 3.13+ (표준 라이브러리만 사용, 추가 의존성 없음)

---

## 🚀 빠른 시작

### 1단계: 저장소 클론
```bash
git clone https://github.com/datascience-labs/top_conf.git
cd top_conf
```

### 2단계: 스크립트 실행
```bash
python discover_top_conf_sites.py --input top-conf.md --output-dir out
```

### 3단계: 결과 확인
```
out/
├── conference_discovery.csv          # 스프레드시트용 CSV
├── conference_discovery.json         # 프로그래밍용 JSON
├── top-conf.enriched.md              # 보강된 마크다운
└── .http-cache/                      # HTTP 응답 캐시 (재실행 시 재사용)
```

---

## 📖 자세한 사용법

### 기본 실행
```bash
python discover_top_conf_sites.py --input top-conf.md --output-dir out
```

### 일부 학회만 테스트
```bash
# 처음 5개 학회만 처리 (빠른 테스트용)
python discover_top_conf_sites.py --input top-conf.md --output-dir out --limit 5
```

### 동시 처리 조정
```bash
# 스레드 수를 줄여 서버 부하 감소 (기본값: 6)
python discover_top_conf_sites.py --input top-conf.md --output-dir out --workers 3
```

### 전체 옵션
```bash
python discover_top_conf_sites.py --help
```

| 옵션 | 설명 | 기본값 |
|------|------|--------|
| `--input` | 입력 마크다운 파일 경로 | `top-conf.md` |
| `--output-dir` | 결과 저장 디렉터리 | `out` |
| `--year` | 우선 탐색 연도 | `2026` |
| `--limit` | 처리할 학회 개수 (0=전체) | `0` |
| `--max-results` | 학회당 검색 결과 후보 수 | `6` |
| `--workers` | 동시 처리 스레드 수 | `6` |
| `--cache-ttl-hours` | HTTP 캐시 유지 시간 | `168` (7일) |
| `--user-agent` | HTTP 요청 User-Agent | Chrome 최신 버전 |

---

## 📊 출력 형식

### CSV (conference_discovery.csv)
스프레드시트에서 바로 열 수 있는 형식:
```
identifier,acronym,name,official_site_url,cfp_url,conference_dates,submission_deadline,...
2024-S-001,AAAI,AAAI Conference on Artificial Intelligence,https://aaai.org/,...
```

### JSON (conference_discovery.json)
프로그래밍 및 API 통합용:
```json
[
  {
    "identifier": "2024-S-001",
    "acronym": "AAAI",
    "name": "AAAI Conference on Artificial Intelligence",
    "official_site_url": "https://aaai.org/conference/aaai/aaai-26/",
    "cfp_year": "2026",
    "submission_deadline": "August 1, 2025",
    "conference_dates": "January 20-27, 2026",
    "tracks": "Main Track, Workshop, Demo",
    "status": "resolved"
  }
]
```

### Markdown (top-conf.enriched.md)
원본 테이블에 발굴된 정보 병합:
```markdown
| 번호 | 약칭 | 학회명 | 학회일자 | Submission Deadline | 접수 트랙 | 비고 |
|------|------|--------|----------|-------------------|---------|------|
| 2024-S-001 | AAAI | AAAI Conference on... | January 20-27, 2026 | August 1, 2025 | Main, Workshop | status=resolved |
```

---

## 🔍 정보 추출 방식

### 1. 사이트 발굴 (Site Discovery)
- 원본 `top-conf.md`의 검색 링크를 입력으로 사용
- Bing RSS + DuckDuckGo HTML 두 검색엔진에서 후보 수집
- **점수화 기준**:
  - ACM, IEEE, USENIX 등 공식 도메인: +8점
  - 학회 약칭이 URL/제목에 포함: +8점
  - 해당 연도(예: 2026) 언급: +6점
  - CFP 관련 키워드: +5점
  
### 2. 정보 추출 (Information Extraction)
HTML 파싱을 통해 자동 추출:
- **학회 일자**: 정규식으로 "Month Day, Year" 형식 탐지
- **마감일**: "submission deadline" 근처 텍스트에서 날짜 추출
- **접수 트랙**: "main track", "workshop", "demo" 등 키워드 매칭
- **채택률**: "acceptance rate XX%" 패턴 탐지

### 3. 신뢰도 평가 (Status Classification)
- **resolved**: 공식 사이트 + (마감일 또는 일자 또는 트랙) 확보
- **site-only**: 공식 사이트만 확보
- **unresolved**: 공식 사이트 미발굴
- **error**: 처리 중 오류 발생

---

## 💾 HTTP 캐시

### 캐시 구조
```
out/.http-cache/
└── [SHA256_해시].json  # URL별 응답 저장
```

### 재실행 시 이점
- 네트워크 요청 감소로 처리 속도 **10배 이상** 향상
- 외부 서버에 중복 요청 방지
- 기본 캐시 유효 기간: **7일**

### 캐시 갱신
```bash
# 캐시 삭제 후 재실행
rm -rf out/.http-cache/
python discover_top_conf_sites.py --input top-conf.md --output-dir out
```

---

## ⚠️ 주의 사항

### 자동 추출의 한계
- **100% 정확도 보장 불가**: 웹 페이지 구조 다양성, 정보 표현 방식 차이
- **수동 검증 필수**: CFP 제출 전 반드시 공식 사이트에서 재확인
- **일부 정보 누락 가능**: 페이지 동적 로딩, 자바스크립트 렌더링 필요 시 수집 불가

### 외부 서비스 의존성
- **검색 결과 변동**: 검색엔진 알고리즘, 페이지 순위 변경에 따라 결과 상이
- **접근 제한**: 일부 사이트의 로봇 차단(robots.txt), 지역 제한 등
- **네트워크 지연**: 느린 인터넷 환경에서 타임아웃 발생 가능

---

## 🛠️ 트러블슈팅

### 문제: 일부 학회가 "unresolved" 상태로 나옴
**원인**: 검색 결과 부족 또는 사이트 접근 불가  
**해결**:
```bash
# 검색 결과 수 증가
python discover_top_conf_sites.py --input top-conf.md --output-dir out --max-results 10

# 캐시 초기화 후 재실행
rm -rf out/.http-cache/
python discover_top_conf_sites.py --input top-conf.md --output-dir out
```

### 문제: 스크립트가 느리게 실행됨
**원인**: 첫 실행 시 모든 페이지를 새로 중다운로드  
**해결**:
```bash
# 다음 실행부터는 캐시를 사용해 훨씬 빠름 (30분 → 1분 이하)
python discover_top_conf_sites.py --input top-conf.md --output-dir out
```

### 문제: "connection timeout" 또는 네트워크 오류
**원인**: 검색엔진 또는 학회 사이트 일시적 접근 불가  
**해결**:
```bash
# 스레드 수 감소로 서버 부하 분산
python discover_top_conf_sites.py --input top-conf.md --output-dir out --workers 2

# 일부만 재처리
python discover_top_conf_sites.py --input top-conf.md --output-dir out --limit 50
```

---

## 📈 예상 성공률

현재 환경(2026년 3월)에서의 예상 수치:

| 상태 | 비율 | 설명 |
|------|------|------|
| resolved | 60~80% | 공식 사이트 + CFP 정보 모두 확보 |
| site-only | 10~20% | 공식 사이트만 확보, 상세 정보 미수집 |
| unresolved | 5~15% | 사이트 미발굴 (수동 검색 필요) |

---

## 📝 예제

### 예제 1: 기본 실행
```bash
$ python discover_top_conf_sites.py --input top-conf.md --output-dir out

[1/216] 2024-S-001 AAAI: resolved
[2/216] 2024-S-002 ACL: resolved
[3/216] 2024-S-003 ASE: site-only
...
[216/216] 2024-A-143 WoWMoM: unresolved

결과 파일
- CSV: E:\top_conf\out\conference_discovery.csv
- JSON: E:\top_conf\out\conference_discovery.json
- Markdown: E:\top_conf\out\top-conf.enriched.md
- 상태 요약: resolved=150, site-only=40, unresolved=26
```

### 예제 2: 샘플 테스트
```bash
$ python discover_top_conf_sites.py --input top-conf.md --output-dir sample-out --limit 5

[1/5] 2024-S-001 AAAI: resolved
[2/5] 2024-S-002 ACL: resolved
[3/5] 2024-S-003 ASE: unresolved
[4/5] 2024-S-004 ASPLOS: site-only
[5/5] 2024-S-005 CAV: resolved

결과 파일
- CSV: E:\top_conf\sample-out\conference_discovery.csv
- JSON: E:\top_conf\sample-out\conference_discovery.json
- Markdown: E:\top_conf\sample-out\top-conf.enriched.md
- 상태 요약: resolved=3, site-only=1, unresolved=1
```

---

## 🔗 관련 파일

- **top-conf.md**: 216개 학회의 원본 목록 (기준: 2024년 한국정보과학회 우수학술대회)
- **2024_우수학술대회_목록_추출.md**: 원본 데이터 소스
- **discover_top_conf_sites.py**: 메인 스크립트 (약 800줄)

---

## 📄 라이선스

MIT License - 자유롭게 사용, 수정, 배포 가능합니다.

---

## 💬 피드백

발굴 결과에 오류가 있거나 개선 제안이 있으면 이슈(Issue)를 등록해주세요.
