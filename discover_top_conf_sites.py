from __future__ import annotations

import argparse
import csv
import hashlib
import html
import json
import re
import sys
import threading
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from typing import Iterable
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, quote_plus, unquote, urljoin, urlparse
from urllib.request import Request, build_opener


DEFAULT_TIMEOUT = 20
DEFAULT_MAX_RESULTS = 6
DEFAULT_WORKERS = 6
SKIP_DOMAINS = {
    "google.com",
    "www.google.com",
    "scholar.google.com",
    "youtube.com",
    "www.youtube.com",
    "dblp.org",
    "openreview.net",
    "wikicfp.com",
    "10times.com",
    "paperdigest.org",
    "resurchify.com",
    "conferenceindex.org",
    "allconferencealert.com",
    "easychair.org",
}
PREFERRED_DOMAINS = {
    "acm.org": 8,
    "sigplan.org": 8,
    "sigsoft.org": 8,
    "aaai.org": 8,
    "aclweb.org": 8,
    "thecvf.com": 8,
    "cv-foundation.org": 8,
    "usenix.org": 8,
    "ieee.org": 7,
    "computer.org": 7,
    "siam.org": 7,
    "isoc.org": 7,
    "neurips.cc": 8,
    "iclr.cc": 8,
    "icml.cc": 8,
    "sigcomm.org": 8,
    "sigir.org": 8,
    "kdd.org": 8,
}
TRACK_KEYWORDS = [
    "main track",
    "research track",
    "journal track",
    "industry track",
    "application track",
    "workshop",
    "demo",
    "demonstration",
    "poster",
    "tutorial",
    "competition",
    "doctoral consortium",
    "artifact",
    "finding",
    "findings",
]
MONTH_PATTERN = (
    r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
    r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|"
    r"Nov(?:ember)?|Dec(?:ember)?"
)
DATE_PATTERNS = [
    re.compile(rf"\b({MONTH_PATTERN})\s+\d{{1,2}}(?:\s*[-to]+\s*\d{{1,2}})?(?:,)?\s+20\d{{2}}", re.I),
    re.compile(rf"\b\d{{1,2}}\s+({MONTH_PATTERN})\s+20\d{{2}}", re.I),
    re.compile(r"\b20\d{2}[./-]\d{1,2}[./-]\d{1,2}\b"),
]
DEADLINE_PATTERNS = [
    re.compile(rf"(?:submission|paper|abstract|full\s+paper|review)\s+deadline[^\n:.]*[:\-]?\s*([^\n|]{{0,80}}(?:{MONTH_PATTERN}|20\d{{2}})[^\n|]{{0,40}})", re.I),
    re.compile(rf"deadline[^\n:.]*[:\-]?\s*([^\n|]{{0,80}}(?:{MONTH_PATTERN}|20\d{{2}})[^\n|]{{0,40}})", re.I),
]
ACCEPTANCE_PATTERNS = [
    re.compile(r"acceptance\s+rate[^\n:.]*[:\-]?\s*([^\n|]{0,80})", re.I),
    re.compile(r"accepted\s+(?:papers|submissions)[^\n]{0,80}", re.I),
    re.compile(r"\b\d{1,3}(?:\.\d+)?%\b"),
]
YEAR_HINT_RE = re.compile(r"\b(20\d{2})\b")


@dataclass
class ConferenceRecord:
    identifier: str
    grade: str
    acronym: str
    name: str
    site_year: str
    search_url: str
    conference_dates: str
    submission_deadline: str
    tracks: str
    topic_summary: str
    acceptance_rate: str


@dataclass
class SearchResult:
    title: str
    url: str
    snippet: str = ""


@dataclass
class DiscoveryResult:
    identifier: str
    acronym: str
    name: str
    search_query: str
    search_url: str
    official_site_url: str = ""
    official_site_title: str = ""
    official_site_score: int = 0
    cfp_url: str = ""
    cfp_year: str = ""
    conference_dates: str = ""
    submission_deadline: str = ""
    tracks: str = ""
    acceptance_rate: str = ""
    evidence_excerpt: str = ""
    status: str = "unresolved"
    notes: str = ""
    searched_candidates: list[str] = field(default_factory=list)


class SearchResultParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.results: list[SearchResult] = []
        self._capture_title = False
        self._capture_snippet = False
        self._title_parts: list[str] = []
        self._snippet_parts: list[str] = []
        self._current_url = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        class_name = attr_map.get("class", "") or ""
        if tag == "a" and "result__a" in class_name:
            self._flush_current()
            self._current_url = unwrap_search_result_url(attr_map.get("href", "") or "")
            self._capture_title = True
            self._title_parts = []
            self._snippet_parts = []
        elif self._current_url and "result__snippet" in class_name:
            self._capture_snippet = True

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._capture_title:
            self._capture_title = False
        elif self._capture_snippet and tag in {"a", "div"}:
            self._capture_snippet = False

    def handle_data(self, data: str) -> None:
        if self._capture_title:
            self._title_parts.append(data)
        if self._capture_snippet:
            self._snippet_parts.append(data)

    def close(self) -> None:
        super().close()
        self._flush_current()

    def _flush_current(self) -> None:
        title = clean_text(" ".join(self._title_parts))
        snippet = clean_text(" ".join(self._snippet_parts))
        if self._current_url and title:
            self.results.append(SearchResult(title=title, url=self._current_url, snippet=snippet))
        self._current_url = ""
        self._title_parts = []
        self._snippet_parts = []
        self._capture_title = False
        self._capture_snippet = False


class PageParser(HTMLParser):
    IGNORED_TAGS = {"script", "style", "noscript", "svg"}

    def __init__(self, base_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.text_parts: list[str] = []
        self.links: list[tuple[str, str]] = []
        self._ignore_depth = 0
        self._anchor_href = ""
        self._anchor_text_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in self.IGNORED_TAGS:
            self._ignore_depth += 1
            return
        if self._ignore_depth:
            return
        attr_map = dict(attrs)
        if tag == "a":
            href = (attr_map.get("href") or "").strip()
            if href:
                self._anchor_href = urljoin(self.base_url, href)
                self._anchor_text_parts = []

    def handle_endtag(self, tag: str) -> None:
        if tag in self.IGNORED_TAGS and self._ignore_depth:
            self._ignore_depth -= 1
            return
        if self._ignore_depth:
            return
        if tag == "a" and self._anchor_href:
            anchor_text = clean_text(" ".join(self._anchor_text_parts))
            self.links.append((self._anchor_href, anchor_text))
            self._anchor_href = ""
            self._anchor_text_parts = []

    def handle_data(self, data: str) -> None:
        if self._ignore_depth:
            return
        if data.strip():
            self.text_parts.append(data)
            if self._anchor_href:
                self._anchor_text_parts.append(data)


class HttpCache:
    def __init__(self, cache_dir: Path, ttl_seconds: int = 60 * 60 * 24 * 7) -> None:
        self.cache_dir = cache_dir
        self.ttl_seconds = ttl_seconds
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def _cache_path(self, url: str) -> Path:
        key = hashlib.sha256(url.encode("utf-8")).hexdigest()
        return self.cache_dir / f"{key}.json"

    def get(self, url: str) -> str | None:
        path = self._cache_path(url)
        if not path.exists():
            return None
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return None
        created_at = payload.get("created_at", 0)
        if time.time() - created_at > self.ttl_seconds:
            return None
        return payload.get("text")

    def set(self, url: str, text: str) -> None:
        path = self._cache_path(url)
        payload = {"created_at": time.time(), "text": text}
        with self._lock:
            path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")


class SearchClient:
    def __init__(self, user_agent: str, cache: HttpCache, timeout: int = DEFAULT_TIMEOUT) -> None:
        self.user_agent = user_agent
        self.cache = cache
        self.timeout = timeout
        self.opener = build_opener()

    def fetch_text(self, url: str) -> str:
        cached = self.cache.get(url)
        if cached is not None:
            return cached
        request = Request(
            url,
            headers={
                "User-Agent": self.user_agent,
                "Accept-Language": "en-US,en;q=0.9,ko;q=0.8",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            },
        )
        with self.opener.open(request, timeout=self.timeout) as response:
            charset = response.headers.get_content_charset() or "utf-8"
            raw = response.read()
        text = raw.decode(charset, errors="replace")
        self.cache.set(url, text)
        return text

    def search(self, query: str, max_results: int = DEFAULT_MAX_RESULTS) -> list[SearchResult]:
        combined: dict[str, SearchResult] = {}

        for provider in (self.search_bing_rss, self.search_duckduckgo_html):
            try:
                provider_results = provider(query, max_results=max_results)
            except (HTTPError, URLError, TimeoutError, ValueError):
                provider_results = []
            for item in provider_results:
                if item.url and item.url not in combined:
                    combined[item.url] = item
            if len(combined) >= max_results * 2:
                break

        return list(combined.values())[: max_results * 2]

    def search_duckduckgo_html(self, query: str, max_results: int = DEFAULT_MAX_RESULTS) -> list[SearchResult]:
        escaped = quote_plus(query)
        search_url = f"https://html.duckduckgo.com/html/?q={escaped}"
        text = self.fetch_text(search_url)
        parser = SearchResultParser()
        parser.feed(text)
        parser.close()
        return parser.results[:max_results]

    def search_bing_rss(self, query: str, max_results: int = DEFAULT_MAX_RESULTS) -> list[SearchResult]:
        escaped = quote_plus(query)
        search_url = f"https://www.bing.com/search?format=rss&q={escaped}"
        text = self.fetch_text(search_url)
        try:
            root = ET.fromstring(text)
        except ET.ParseError:
            return []

        results: list[SearchResult] = []
        for item in root.findall(".//item"):
            title = clean_text(item.findtext("title", default=""))
            link = clean_text(item.findtext("link", default=""))
            snippet = clean_text(item.findtext("description", default=""))
            if not title or not link:
                continue
            results.append(SearchResult(title=title, url=link, snippet=snippet))
            if len(results) >= max_results:
                break
        return results


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def normalize_domain(url: str) -> str:
    host = urlparse(url).netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    return host


def unwrap_search_result_url(url: str) -> str:
    if not url:
        return ""
    parsed = urlparse(url)
    if "duckduckgo.com" in parsed.netloc:
        redirected = parse_qs(parsed.query).get("uddg", [""])[0]
        if redirected:
            return unquote(redirected)
    return url


def extract_search_query(search_url: str, fallback_name: str, fallback_acronym: str, year: int) -> str:
    parsed = urlparse(search_url)
    query = parse_qs(parsed.query).get("q", [""])[0].strip()
    if query:
        return query
    return f"{fallback_name} {fallback_acronym} conference {year} cfp"


def parse_markdown_table(markdown_path: Path) -> list[ConferenceRecord]:
    lines = markdown_path.read_text(encoding="utf-8").splitlines()
    rows: list[ConferenceRecord] = []

    for line in lines:
        stripped = line.strip()
        if not stripped.startswith("|"):
            continue
        if stripped.startswith("| 번호 |") or stripped.startswith("|---"):
            continue
        parts = [part.strip() for part in stripped.strip("|").split("|")]
        if len(parts) != 11:
            continue
        rows.append(
            ConferenceRecord(
                identifier=parts[0],
                grade=parts[1],
                acronym=parts[2],
                name=parts[3],
                site_year=parts[4],
                search_url=parts[5],
                conference_dates=parts[6],
                submission_deadline=parts[7],
                tracks=parts[8],
                topic_summary=parts[9],
                acceptance_rate=parts[10],
            )
        )

    return rows


def rank_result(record: ConferenceRecord, result: SearchResult, target_year: int) -> int:
    score = 0
    domain = normalize_domain(result.url)
    combined = f"{result.title} {result.snippet}".lower()
    name_tokens = [token.lower() for token in re.findall(r"[A-Za-z0-9]+", record.name) if len(token) > 2]

    if domain in SKIP_DOMAINS:
        return -100
    if any(domain == preferred or domain.endswith(f".{preferred}") for preferred in PREFERRED_DOMAINS):
        for preferred, weight in PREFERRED_DOMAINS.items():
            if domain == preferred or domain.endswith(f".{preferred}"):
                score += weight
                break
    if record.acronym.lower().replace("&", "") in combined.replace("&", ""):
        score += 8
    if str(target_year) in combined:
        score += 6
    elif str(target_year - 1) in combined:
        score += 3
    if "cfp" in combined or "call for papers" in combined:
        score += 5
    if "conference" in combined or "symposium" in combined:
        score += 2
    if any(token in combined for token in name_tokens[:6]):
        score += 4
    if "proceedings" in combined or "program" in combined:
        score -= 2
    if any(bad in domain for bad in ["facebook.", "linkedin.", "x.com", "twitter."]):
        score -= 6
    return score


def looks_like_official_site(url: str) -> bool:
    path = urlparse(url).path.lower()
    return not any(segment in path for segment in ["/paper", "/doi/", "/proceedings", "/event/", "/program/"])


def discover_candidate_pages(
    client: SearchClient,
    record: ConferenceRecord,
    query: str,
    target_year: int,
    max_results: int,
) -> list[SearchResult]:
    variants = [
        query,
        f"{record.name} {record.acronym} {target_year} official site",
        f"{record.name} {record.acronym} {target_year} cfp",
        f"{record.name} {record.acronym} {target_year - 1} cfp",
    ]
    collected: dict[str, SearchResult] = {}

    for search_query in variants:
        try:
            results = client.search(search_query, max_results=max_results)
        except (HTTPError, URLError, TimeoutError, ValueError):
            continue
        for result in results:
            if result.url not in collected:
                collected[result.url] = result
        if len(collected) >= max_results * 2:
            break

    ranked = sorted(
        collected.values(),
        key=lambda item: rank_result(record, item, target_year),
        reverse=True,
    )
    return ranked[:max_results]


def parse_html_page(page_url: str, html_text: str) -> tuple[str, list[tuple[str, str]]]:
    parser = PageParser(page_url)
    parser.feed(html_text)
    parser.close()
    text = clean_text(" ".join(parser.text_parts))
    return text, parser.links


def extract_first_match(patterns: Iterable[re.Pattern[str]], text: str) -> str:
    for pattern in patterns:
        match = pattern.search(text)
        if match:
            if match.lastindex:
                return clean_text(match.group(match.lastindex))
            return clean_text(match.group(0))
    return ""


def extract_date_candidates(text: str, limit: int = 4) -> list[str]:
    values: list[str] = []
    for pattern in DATE_PATTERNS:
        for match in pattern.finditer(text):
            value = clean_text(match.group(0))
            if value not in values:
                values.append(value)
            if len(values) >= limit:
                return values
    return values


def extract_deadline(text: str) -> str:
    for pattern in DEADLINE_PATTERNS:
        for match in pattern.finditer(text):
            segment = clean_text(match.group(match.lastindex or 0))
            dates = extract_date_candidates(segment, limit=2)
            if dates:
                return dates[0]
            if segment:
                return segment[:120]
    return ""


def extract_acceptance_rate(text: str) -> str:
    sentences = re.split(r"(?<=[.!?])\s+", text)
    for sentence in sentences:
        cleaned = clean_text(sentence)
        lowered = cleaned.lower()
        if "%" in cleaned and ("acceptance rate" in lowered or "accept" in lowered):
            return cleaned[:160]
    return ""


def extract_tracks(text: str) -> str:
    lowered = text.lower()
    found = [keyword for keyword in TRACK_KEYWORDS if keyword in lowered]
    if not found:
        return ""
    normalized = []
    for item in found:
        pretty = item.title()
        if pretty not in normalized:
            normalized.append(pretty)
    return ", ".join(normalized)


def choose_cfp_url(links: list[tuple[str, str]]) -> str:
    best_url = ""
    best_score = -1
    for absolute, label_text in links:
        label = clean_text(label_text).lower()
        score = 0
        if "cfp" in absolute.lower() or "call-for" in absolute.lower():
            score += 6
        if "call for papers" in label or "cfp" in label:
            score += 10
        if "submission" in label:
            score += 4
        if "author" in label:
            score += 2
        if score > best_score:
            best_url = absolute
            best_score = score
    return best_url


def summarize_evidence(text: str, target_year: int) -> str:
    fragments: list[str] = []
    sentences = re.split(r"(?<=[.!?])\s+", text)
    for sentence in sentences:
        lowered = sentence.lower()
        if str(target_year) in sentence or any(keyword in lowered for keyword in ["deadline", "call for papers", "acceptance rate"]):
            cleaned = clean_text(sentence)
            if 20 <= len(cleaned) <= 220 and cleaned not in fragments:
                fragments.append(cleaned)
        if len(fragments) >= 3:
            break
    return " | ".join(fragments)


def infer_cfp_year(text: str, target_year: int) -> str:
    years = YEAR_HINT_RE.findall(text)
    prioritized = [str(target_year), str(target_year - 1), str(target_year - 2)]
    for year in prioritized:
        if year in years:
            return year
    return years[0] if years else ""


def resolve_record(
    client: SearchClient,
    record: ConferenceRecord,
    target_year: int,
    max_results: int,
) -> DiscoveryResult:
    query = extract_search_query(record.search_url, record.name, record.acronym, target_year)
    discovery = DiscoveryResult(
        identifier=record.identifier,
        acronym=record.acronym,
        name=record.name,
        search_query=query,
        search_url=record.search_url,
    )
    candidates = discover_candidate_pages(client, record, query, target_year, max_results=max_results)
    discovery.searched_candidates = [candidate.url for candidate in candidates]

    for candidate in candidates:
        score = rank_result(record, candidate, target_year)
        if score < 0:
            continue
        try:
            html_text = client.fetch_text(candidate.url)
        except (HTTPError, URLError, TimeoutError, ValueError) as exc:
            discovery.notes = f"fetch failed: {exc}"
            continue

        page_text, links = parse_html_page(candidate.url, html_text)
        if not page_text:
            continue

        if score > discovery.official_site_score and looks_like_official_site(candidate.url):
            discovery.official_site_score = score
            discovery.official_site_url = candidate.url
            discovery.official_site_title = candidate.title

        cfp_url = choose_cfp_url(links)
        if cfp_url and not discovery.cfp_url:
            discovery.cfp_url = cfp_url

        cfp_year = infer_cfp_year(page_text, target_year)
        if cfp_year and not discovery.cfp_year:
            discovery.cfp_year = cfp_year

        if not discovery.submission_deadline:
            discovery.submission_deadline = extract_deadline(page_text)
        if not discovery.conference_dates:
            dates = extract_date_candidates(page_text)
            if dates:
                discovery.conference_dates = ", ".join(dates[:2])
        if not discovery.tracks:
            discovery.tracks = extract_tracks(page_text)
        if not discovery.acceptance_rate:
            discovery.acceptance_rate = extract_acceptance_rate(page_text)
        if not discovery.evidence_excerpt:
            discovery.evidence_excerpt = summarize_evidence(page_text, target_year)

        if discovery.official_site_url and (discovery.submission_deadline or discovery.conference_dates or discovery.tracks):
            discovery.status = "resolved"
            break

    if discovery.official_site_url and discovery.status != "resolved":
        discovery.status = "site-only"
    if not discovery.official_site_url:
        discovery.status = "unresolved"
    return discovery


def write_csv(path: Path, rows: list[DiscoveryResult]) -> None:
    fieldnames = list(asdict(rows[0]).keys()) if rows else list(DiscoveryResult.__dataclass_fields__.keys())
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            payload = asdict(row)
            payload["searched_candidates"] = json.dumps(payload["searched_candidates"], ensure_ascii=False)
            writer.writerow(payload)


def write_json(path: Path, rows: list[DiscoveryResult]) -> None:
    payload = [asdict(row) for row in rows]
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def positive_value(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        return ""
    if any(marker in stripped for marker in ["미공개", "확인 필요", "추가조사", "학회별 상이"]):
        return ""
    return stripped


def write_enriched_markdown(path: Path, records: list[ConferenceRecord], resolved: dict[str, DiscoveryResult]) -> None:
    header = [
        "번호",
        "등급",
        "약칭",
        "학회명",
        "기준 사이트 연도",
        "사이트 주소(발굴)",
        "학회일자",
        "Submission Deadline (최근)",
        "접수 트랙(요약)",
        "CFP 기반 분야 요약",
        "Full paper Acceptance rate (최근)",
        "비고",
    ]
    lines = [
        "# Top Conference 자동 발굴 결과",
        "",
        "> 원본 top-conf.md를 기준으로 공식 사이트 후보와 미공개 항목을 자동 탐색한 결과입니다.",
        "> 자동 추출 결과이므로 제출 전에는 반드시 공식 CFP 페이지를 수동 검증해야 합니다.",
        "",
        "| " + " | ".join(header) + " |",
        "|" + "|".join(["---"] * len(header)) + "|",
    ]

    for record in records:
        found = resolved.get(record.identifier)
        site_url = found.official_site_url if found and found.official_site_url else record.search_url
        dates = positive_value(record.conference_dates) or (found.conference_dates if found else "") or "미공개/확인 필요"
        deadline = positive_value(record.submission_deadline) or (found.submission_deadline if found else "") or "미공개/확인 필요"
        tracks = positive_value(record.tracks) or (found.tracks if found else "") or "미공개/확인 필요"
        acceptance = positive_value(record.acceptance_rate) or (found.acceptance_rate if found else "") or "미공개/추가조사 필요"
        note_parts = []
        if found:
            note_parts.append(f"status={found.status}")
            if found.cfp_year:
                note_parts.append(f"cfp_year={found.cfp_year}")
            if found.cfp_url:
                note_parts.append(f"cfp_url={found.cfp_url}")
        note = "; ".join(note_parts)
        values = [
            record.identifier,
            record.grade,
            record.acronym,
            record.name,
            record.site_year,
            site_url,
            dates,
            deadline,
            tracks,
            record.topic_summary,
            acceptance,
            note,
        ]
        safe_values = [item.replace("|", "/") for item in values]
        lines.append("| " + " | ".join(safe_values) + " |")

    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="top-conf.md의 검색 링크를 이용해 학회 공식 사이트와 CFP 정보를 자동 발굴합니다."
    )
    parser.add_argument("--input", default="top-conf.md", help="입력 마크다운 파일 경로")
    parser.add_argument("--output-dir", default="out", help="결과 저장 디렉터리")
    parser.add_argument("--year", type=int, default=2026, help="우선 탐색할 학회 연도")
    parser.add_argument("--limit", type=int, default=0, help="앞에서부터 일부 학회만 처리할 개수. 0이면 전체")
    parser.add_argument("--max-results", type=int, default=DEFAULT_MAX_RESULTS, help="학회당 검색 결과 후보 수")
    parser.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help="동시 처리 스레드 수")
    parser.add_argument("--cache-ttl-hours", type=int, default=24 * 7, help="HTTP 캐시 유지 시간")
    parser.add_argument(
        "--user-agent",
        default="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0 Safari/537.36",
        help="HTTP 요청에 사용할 User-Agent",
    )
    return parser.parse_args(argv)


def main(argv: list[str]) -> int:
    args = parse_args(argv)
    input_path = Path(args.input).resolve()
    output_dir = Path(args.output_dir).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    cache = HttpCache(output_dir / ".http-cache", ttl_seconds=args.cache_ttl_hours * 60 * 60)
    client = SearchClient(user_agent=args.user_agent, cache=cache)

    if not input_path.exists():
        print(f"입력 파일을 찾을 수 없습니다: {input_path}", file=sys.stderr)
        return 1

    records = parse_markdown_table(input_path)
    if args.limit > 0:
        records = records[: args.limit]
    if not records:
        print("처리할 학회 레코드가 없습니다.", file=sys.stderr)
        return 1

    results: list[DiscoveryResult] = []
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as executor:
        future_map = {
            executor.submit(resolve_record, client, record, args.year, args.max_results): record
            for record in records
        }
        for index, future in enumerate(as_completed(future_map), start=1):
            record = future_map[future]
            try:
                result = future.result()
            except Exception as exc:  # noqa: BLE001
                result = DiscoveryResult(
                    identifier=record.identifier,
                    acronym=record.acronym,
                    name=record.name,
                    search_query=extract_search_query(record.search_url, record.name, record.acronym, args.year),
                    search_url=record.search_url,
                    status="error",
                    notes=str(exc),
                )
            results.append(result)
            print(f"[{index}/{len(records)}] {record.identifier} {record.acronym}: {result.status}")

    results.sort(key=lambda item: item.identifier)
    result_map = {item.identifier: item for item in results}

    csv_path = output_dir / "conference_discovery.csv"
    json_path = output_dir / "conference_discovery.json"
    markdown_path = output_dir / "top-conf.enriched.md"
    write_csv(csv_path, results)
    write_json(json_path, results)
    write_enriched_markdown(markdown_path, records, result_map)

    status_summary: dict[str, int] = {}
    for row in results:
        status_summary[row.status] = status_summary.get(row.status, 0) + 1

    print("\n결과 파일")
    print(f"- CSV: {csv_path}")
    print(f"- JSON: {json_path}")
    print(f"- Markdown: {markdown_path}")
    print("- 상태 요약: " + ", ".join(f"{key}={value}" for key, value in sorted(status_summary.items())))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))