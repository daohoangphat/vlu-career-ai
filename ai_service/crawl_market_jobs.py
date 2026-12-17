# -*- coding: utf-8 -*-
"""
Crawl ~210 công việc & JD THẬT trên thị trường Việt Nam từ nguồn công khai:
  1. VietnamWorks Search API (ms.vietnamworks.com/job-search/v1.0/search) — đa ngành (tất cả 9 khối ngành VLU)
  2. TopDev Public API (api.topdev.vn/td/v2/jobs) — nhóm CNTT / Hệ thống thông tin / Kỹ thuật phần mềm / AI / Data

Sau khi cào, script:
  - Làm sạch HTML thành văn bản yêu cầu & mô tả chuẩn.
  - Gọi Service Embedding E5 cục bộ (http://127.0.0.1:8090/suggest_jd_skills_batch) để ánh xạ từng JD thật
    vào Khung kỹ năng chuẩn quốc tế (ESCO / O*NET / IS2020) đã có trong CSDL.
  - Lưu bản sao lưu nguồn gốc tại database/crawled_market_jds.json.
  - Gộp vào database/vlu_career_db.json (giữ nguyên toàn bộ 14 nhóm nghề cũ và mọi dữ liệu khác),
    đồng bộ toàn bộ file CSV trong src/data/csv/ và gọi E5 /reindex?wait=1.
"""
import csv
import html
import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "database" / "vlu_career_db.json"
CSV_DIR = ROOT / "src" / "data" / "csv"
ARCHIVE_PATH = ROOT / "database" / "crawled_market_jds.json"
E5_BASE = "http://127.0.0.1:8090"

VNW_URL = "https://ms.vietnamworks.com/job-search/v1.0/search"
TOPDEV_URL = "https://api.topdev.vn/td/v2/jobs"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "application/json",
}

# Danh sách truy vấn theo đúng 9 khối ngành của ĐH Văn Lang (majorId, query, max_take)
VNW_QUERIES = [
    # Công nghệ Thông tin & Hệ thống Thông tin
    ("cntt_httt", "Business Analyst", 6),
    ("cntt_httt", "Data Analyst", 5),
    ("cntt_httt", "ERP SAP", 5),
    ("cntt_httt", "System Analyst", 4),
    ("vlu_7480103", "Software Engineer", 6),
    ("vlu_7480103", "Backend Developer", 5),
    ("vlu_7480103", "Frontend Developer", 4),
    ("vlu_7480103", "QA Tester Automation", 4),
    ("vlu_7480107", "AI Engineer Machine Learning", 6),
    ("vlu_7460108", "Data Engineer", 5),
    ("vlu_7460108", "Data Scientist", 4),
    ("vlu_7480102", "DevOps Cloud Engineer", 5),
    ("vlu_7480102", "An toàn thông tin Security", 4),
    ("vlu_7480201", "IT Support Helpdesk", 5),

    # Kinh doanh - Quản lý - Tài chính - Kế toán - Luật
    ("vlu_7340115", "Digital Marketing", 6),
    ("vlu_7340115", "Brand Marketing", 5),
    ("vlu_7340115", "Performance Marketing", 4),
    ("qtkd_mkt", "Business Development Manager", 5),
    ("qtkd_mkt", "Key Account Manager", 4),
    ("vlu_7340122", "E-commerce Thương mại điện tử", 5),
    ("vlu_7340116", "Bất động sản", 5),
    ("vlu_7340120", "Xuất nhập khẩu Import Export", 5),
    ("vlu_7340121", "Sales Executive Kinh doanh", 5),
    ("vlu_7310106", "Thương mại quốc tế", 3),
    ("tc_kt", "Financial Analyst Tài chính", 5),
    ("tc_kt", "Ngân hàng Tín dụng", 4),
    ("vlu_7340205", "Fintech", 4),
    ("vlu_7340301", "Kế toán tổng hợp", 6),
    ("vlu_7340301", "Kiểm toán nội bộ", 4),
    ("vlu_7380101", "Pháp chế Luật sư", 5),
    ("vlu_7380107", "Pháp lý doanh nghiệp Compliance", 4),

    # Logistics & Kỹ thuật - Xây dựng - Môi trường - Thực phẩm - Sinh học
    ("vlu_7510605", "Logistics Supply Chain", 6),
    ("vlu_7580201", "Kỹ sư xây dựng", 5),
    ("vlu_7580302", "QS Quản lý dự án xây dựng", 5),
    ("vlu_7580205", "Kỹ sư cầu đường giao thông", 3),
    ("vlu_7510301", "Kỹ sư điện điện tử", 5),
    ("vlu_7520114", "Cơ điện tử Tự động hóa", 5),
    ("vlu_7510205", "Kỹ sư ô tô", 4),
    ("vlu_7520118", "Kỹ sư IE Quản lý sản xuất", 5),
    ("vlu_7520115", "Kỹ sư HVAC Nhiệt lạnh", 3),
    ("vlu_7540101", "Công nghệ thực phẩm QA QC", 5),
    ("vlu_7420201", "Công nghệ sinh học Vi sinh", 3),
    ("vlu_7510406", "Kỹ sư môi trường HSE", 4),
    ("vlu_7850101", "ESG Quản lý môi trường", 3),

    # Kiến trúc & Thiết kế
    ("vlu_7580101", "Kiến trúc sư Architect", 5),
    ("vlu_7580108", "Thiết kế nội thất Interior", 5),
    ("tk_nt", "Graphic Designer Thiết kế đồ họa", 5),
    ("vlu_7210409", "UI UX Designer", 5),
    ("vlu_7210404", "Thiết kế thời trang Fashion", 4),
    ("vlu_7210402", "Thiết kế sản phẩm 3D", 3),

    # Truyền thông & Nghệ thuật
    ("vlu_7320104", "Video Editor Multimedia", 5),
    ("vlu_7320108", "PR Quan hệ công chúng Sự kiện", 5),
    ("vlu_7320106", "Social Media Content Creator", 4),
    ("vlu_7320105", "Copywriter Biên tập viên", 4),

    # Ngôn ngữ & Xã hội Nhân văn
    ("vlu_7220201", "Giáo viên tiếng Anh Biên dịch", 5),
    ("vlu_7220204", "Phiên dịch tiếng Trung", 4),
    ("vlu_7220210", "Phiên dịch tiếng Hàn", 4),
    ("vlu_7310608", "Phiên dịch tiếng Nhật", 4),
    ("vlu_7310401", "Chuyên viên nhân sự Tuyển dụng", 5),

    # Khoa học Sức khỏe
    ("vlu_7720201", "Dược sĩ Trình dược viên", 5),
    ("vlu_7720301", "Điều dưỡng Y tá", 4),
    ("vlu_7720101", "Bác sĩ đa khoa", 3),
    ("vlu_7720501", "Bác sĩ nha khoa", 3),
    ("vlu_7720601", "Kỹ thuật viên xét nghiệm", 3),

    # Du lịch - Khách sạn - Nhà hàng
    ("dl_tt", "Điều hành tour Du lịch", 4),
    ("vlu_7810201", "Quản lý khách sạn Lễ tân", 4),
    ("vlu_7810202", "Quản lý nhà hàng F&B", 4),
]

TARGET_NEW_JOBS = 210


def fetch_json(url, method="GET", body=None, timeout=18):
    hdrs = dict(HEADERS)
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        hdrs["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def html_to_clean_text(raw_html):
    if not raw_html:
        return ""
    s = str(raw_html)
    s = re.sub(r"(?i)<\s*li[^>]*>", "\n- ", s)
    s = re.sub(r"(?i)<\s*br\s*/?\s*>", "\n", s)
    s = re.sub(r"(?i)</\s*(p|div|h[1-6]|tr|ul|ol)\s*>", "\n", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    lines = []
    for ln in s.splitlines():
        ln = re.sub(r"\s+", " ", ln).strip()
        if ln and ln not in ("-", "•", "*"):
            lines.append(ln)
    return "\n".join(lines)


def normalize_level_tags(raw_level, title):
    low = f"{raw_level or ''} {title or ''}".lower()
    tags = []
    if any(k in low for k in ("intern", "thực tập", "thuc tap")):
        tags.append("Intern")
    if any(k in low for k in ("fresher", "mới tốt nghiệp", "entry", "trainee")):
        tags.append("Fresher")
    if any(k in low for k in ("junior", "nhân viên", "chuyên viên", "executive", "staff", "specialist", "kỹ sư", "engineer", "developer")):
        tags.append("Junior")
    if any(k in low for k in ("senior", "trưởng nhóm", "lead", "trưởng phòng", "manager", "quản lý", "giám đốc", "principal")):
        tags.append("Senior")
    if not tags:
        tags = ["Fresher", "Junior"]
    return tags


def base_level_for_job(level_tags):
    if "Senior" in level_tags and "Junior" not in level_tags and "Fresher" not in level_tags:
        return 2.4
    if "Intern" in level_tags or ("Fresher" in level_tags and "Senior" not in level_tags):
        return 1.8
    return 2.1


def format_vnw_salary(job):
    pretty = str(job.get("prettySalary") or "").strip()
    if pretty and pretty.lower() not in ("thương lượng", "negotiable", "cạnh tranh", "0", ""):
        return pretty
    smin = job.get("salaryMin") or 0
    smax = job.get("salaryMax") or 0
    cur = str(job.get("salaryCurrency") or "VND").upper()
    if smin and smax and smin > 0 and smax > 0:
        if cur == "USD":
            return f"${int(smin):,} – ${int(smax):,}"
        if smax >= 1_000_000:
            return f"{int(round(smin / 1_000_000))} – {int(round(smax / 1_000_000))} triệu VNĐ"
    return "Thương lượng (thị trường)"


def format_topdev_salary(sal):
    if not isinstance(sal, dict):
        return "Thương lượng (thị trường)"
    val = str(sal.get("value") or "").strip()
    if val and "*" not in val:
        return val
    mn = sal.get("min_estimate") or 0
    mx = sal.get("max_estimate") or 0
    try:
        mn = float(mn)
        mx = float(mx)
    except Exception:
        mn, mx = 0, 0
    if mn >= 1_000_000 and mx >= mn:
        return f"{int(round(mn / 1_000_000))} – {int(round(mx / 1_000_000))} triệu VNĐ"
    return "Thương lượng (thị trường)"


def infer_it_major_from_topdev(title, skills_arr):
    low = f"{title} {' '.join(skills_arr or [])}".lower()
    if any(k in low for k in ("ai ", " ai", "machine learning", "deep learning", "llm", "nlp", "computer vision", "generative ai")):
        return "vlu_7480107"
    if any(k in low for k in ("data scientist", "data engineer", "spark", "airflow", "etl", "bigquery", "data warehouse")):
        return "vlu_7460108"
    if any(k in low for k in ("business analyst", " it ba", "erp", "sap", "odoo", "system analyst", "data analyst", "power bi", "product owner")):
        return "cntt_httt"
    if any(k in low for k in ("devops", "sre", "cloud", "aws", "kubernetes", "docker", "security", "cyber", "network", "soc ", "pentest")):
        return "vlu_7480102"
    if any(k in low for k in ("ui/ux", "ui ux", "product designer", "graphic")):
        return "vlu_7210409"
    if any(k in low for k in ("it support", "helpdesk", "system admin")):
        return "vlu_7480201"
    if any(k in low for k in ("full stack", "fullstack", "web", "react", "angular", "vue", "node", ".net", "java", "php", "python", "golang", "mobile", "flutter", "ios", "android", "qa", "qc", "tester", "software")):
        return "vlu_7480103"
    return "cntt_httt"


def crawl_topdev(existing_urls, seen_keys, limit_take=36):
    collected = []
    fields = "id,title,salary,company,skills_arr,job_levels_str,detail_url,content,requirements"
    for page in range(1, 5):
        if len(collected) >= limit_take:
            break
        url = f"{TOPDEV_URL}?fields[job]={urllib.parse.quote(fields)}&page={page}&limit=25"
        try:
            res = fetch_json(url)
        except Exception as e:
            print(f"[TopDev] page {page} error: {e}")
            break
        for j in res.get("data", []):
            if len(collected) >= limit_take:
                break
            jid = j.get("id")
            title = str(j.get("title") or "").strip()
            comp = str((j.get("company") or {}).get("display_name") or "").strip()
            detail_url = str(j.get("detail_url") or "").strip()
            if not jid or not title or not detail_url:
                continue
            if detail_url in existing_urls:
                continue
            dedup_key = (re.sub(r"\s+", " ", title.lower()), re.sub(r"\s+", " ", comp.lower()))
            if dedup_key in seen_keys:
                continue

            req_txt = html_to_clean_text(j.get("requirements"))
            desc_txt = html_to_clean_text(j.get("content"))
            evidence = req_txt if len(req_txt) >= 120 else f"{req_txt}\n{desc_txt}".strip()
            if len(evidence) < 90:
                continue

            skills_arr = [str(s).strip() for s in (j.get("skills_arr") or []) if str(s).strip()]
            major_id = infer_it_major_from_topdev(title, skills_arr)
            # Only keep tech/IT/design jobs from TopDev (skip non-tech translator jobs here; VNW handles those cleanly)
            low_t = title.lower()
            if any(k in low_t for k in ("phiên dịch", "biên dịch", "kế toán", "nhân sự", "tuyển dụng")):
                continue

            seen_keys.add(dedup_key)
            existing_urls.add(detail_url)
            level_str = str(j.get("job_levels_str") or "Junior / Chuyên viên").strip()
            collected.append({
                "extId": f"topdev_{jid}",
                "source": "TopDev",
                "majorId": major_id,
                "title": title,
                "company": comp or "Doanh nghiệp CNTT (TopDev)",
                "salary": format_topdev_salary(j.get("salary")),
                "levelStr": level_str,
                "levelTags": normalize_level_tags(level_str, title),
                "url": detail_url,
                "platformSkills": skills_arr,
                "requirementText": req_txt[:1500],
                "descriptionText": desc_txt[:1000],
                "evidence": evidence[:900],
            })
        time.sleep(0.25)
    print(f"[TopDev] Collected {len(collected)} real live IT jobs.")
    return collected


def crawl_vietnamworks(existing_urls, seen_keys, target_count=180):
    collected = []
    retrieve_fields = [
        "jobId", "jobTitle", "companyName", "prettySalary", "salaryMin", "salaryMax",
        "salaryCurrency", "jobUrl", "alias", "jobDescription", "jobRequirement",
        "industriesV3", "jobLevelVI", "jobLevel", "skills"
    ]
    for major_id, query, max_take in VNW_QUERIES:
        if len(collected) >= target_count:
            break
        body = {
            "userId": 0,
            "query": query,
            "filter": [],
            "ranges": [],
            "order": [],
            "hitsPerPage": max(12, max_take * 3),
            "page": 0,
            "retrieveFields": retrieve_fields,
        }
        try:
            res = fetch_json(VNW_URL, method="POST", body=body)
        except Exception as e:
            print(f"[VietnamWorks] query='{query}' error: {e}")
            continue
        taken_here = 0
        for j in res.get("data", []):
            if taken_here >= max_take or len(collected) >= target_count:
                break
            jid = j.get("jobId")
            title = str(j.get("jobTitle") or "").strip()
            comp = str(j.get("companyName") or "").strip()
            url = str(j.get("jobUrl") or "").strip()
            if not url and jid:
                alias = str(j.get("alias") or "job").strip()
                url = f"https://www.vietnamworks.com/{alias}-{jid}-jv"
            if not jid or not title or not url:
                continue
            if url in existing_urls:
                continue
            dedup_key = (re.sub(r"\s+", " ", title.lower()), re.sub(r"\s+", " ", comp.lower()))
            if dedup_key in seen_keys:
                continue

            req_txt = html_to_clean_text(j.get("jobRequirement"))
            desc_txt = html_to_clean_text(j.get("jobDescription"))
            evidence = req_txt if len(req_txt) >= 120 else f"{req_txt}\n{desc_txt}".strip()
            if len(evidence) < 90:
                continue

            raw_skills = j.get("skills") or []
            p_skills = []
            for sk in raw_skills:
                if isinstance(sk, dict) and sk.get("skillName"):
                    p_skills.append(str(sk["skillName"]).strip())
                elif isinstance(sk, str) and sk.strip():
                    p_skills.append(sk.strip())

            level_str = str(j.get("jobLevelVI") or j.get("jobLevel") or "Nhân viên").strip()
            seen_keys.add(dedup_key)
            existing_urls.add(url)
            collected.append({
                "extId": f"vnw_{jid}",
                "source": "VietnamWorks",
                "majorId": major_id,
                "title": title,
                "company": comp or "Doanh nghiệp tuyển dụng (VietnamWorks)",
                "salary": format_vnw_salary(j),
                "levelStr": level_str,
                "levelTags": normalize_level_tags(level_str, title),
                "url": url,
                "platformSkills": p_skills,
                "requirementText": req_txt[:1500],
                "descriptionText": desc_txt[:1000],
                "evidence": evidence[:900],
            })
            taken_here += 1
        time.sleep(0.15)
    print(f"[VietnamWorks] Collected {len(collected)} real live multi-major jobs.")
    return collected


def map_jobs_with_e5(jobs):
    """Dùng Service E5 cục bộ (multilingual-e5-large-instruct) ánh xạ từng JD thật vào Khung kỹ năng ESCO/O*NET/IS2020."""
    health = fetch_json(f"{E5_BASE}/health", timeout=10)
    if not health.get("ok"):
        raise RuntimeError(f"Service E5 chưa sẵn sàng: {health}")
    print(f"[E5] Ready: {health.get('model')} ({health.get('skills')} skills indexed)")

    batch_size = 16
    all_hits = []
    for i in range(0, len(jobs), batch_size):
        chunk = jobs[i:i + batch_size]
        items = []
        for jb in chunk:
            skill_hint = ", ".join(jb["platformSkills"][:10])
            query_text = f"Vị trí: {jb['title']}. Kỹ năng: {skill_hint}. Yêu cầu: {jb['evidence'][:650]}"
            items.append({
                "text": query_text,
                "job_title": jb["title"],
                "top_k": 10,
            })
        resp = fetch_json(f"{E5_BASE}/suggest_jd_skills_batch", method="POST", body={"items": items}, timeout=90)
        batch_res = resp.get("results") or []
        all_hits.extend(batch_res)
        print(f"  [E5] Mapped {min(i + batch_size, len(jobs))}/{len(jobs)} real JDs...")
    return all_hits


def extract_key_sentence(evidence, title):
    for ln in evidence.splitlines():
        clean = re.sub(r"^[-•*▪●\d.)\s]+", "", ln).strip()
        if 35 <= len(clean) <= 220 and not re.search(r"(?i)(lương|thưởng|bảo hiểm|nghỉ phép|phúc lợi|team building|địa chỉ)", clean):
            return clean
    return f"Yêu cầu chuyên môn cho vị trí {title}: {evidence[:160].replace(chr(10), ' ')}"


def sync_all_csvs(db):
    def write_csv(filename, headers, rows):
        p = CSV_DIR / filename
        with open(p, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(headers)
            w.writerows(rows)

    # job_descriptions_jds.csv & job_role_requirements.csv
    jd_rows = []
    req_rows = []
    for role in db.get("jobRoles", []):
        rm_id = role.get("majorId") or "cntt_httt"
        for jd in role.get("sampleJDs", []):
            jd_rows.append([
                jd.get("id", ""), role.get("id", ""), rm_id, role.get("title", ""),
                jd.get("source", ""), jd.get("title", ""), jd.get("company", ""),
                jd.get("level", ""), jd.get("salary", ""), jd.get("evidence", "")
            ])
        for rq in role.get("requiredSkills", []):
            req_rows.append([
                role.get("id", ""), rm_id, role.get("title", ""), role.get("jdCount", 0),
                role.get("salaryRange", ""), rq.get("skillId", ""), rq.get("requiredLevel", 2),
                rq.get("prevalence", 50), rq.get("essential", False)
            ])
    write_csv(
        "job_descriptions_jds.csv",
        ["jd_id", "job_role_id", "major_id", "job_role_title", "source", "jd_title", "company", "level", "salary", "jd_evidence"],
        jd_rows,
    )
    write_csv(
        "job_role_requirements.csv",
        ["job_role_id", "major_id", "job_role_title", "jd_count", "salary_range", "skill_id", "required_level", "prevalence_pct", "is_essential"],
        req_rows,
    )

    # jd_skill_mappings.csv
    jm_rows = []
    for jm in db.get("jdMappings", []):
        jm_rows.append([
            jm.get("id", ""), jm.get("jdId", ""), jm.get("jobRoleId", ""),
            jm.get("majorId") or "cntt_httt", jm.get("source", ""), jm.get("jobTitle", ""),
            jm.get("sentence", ""), jm.get("skillId", ""), jm.get("level", 2),
            jm.get("confidence", 0.8), jm.get("model", ""), jm.get("status", "approved"),
            jm.get("reason", "")
        ])
    write_csv(
        "jd_skill_mappings.csv",
        ["mapping_id", "jd_id", "job_role_id", "major_id", "source", "job_title", "sentence", "skill_id", "level", "confidence", "ai_model", "status", "reason"],
        jm_rows,
    )

    # rag_chunks.csv (đồng bộ đúng logic server.ps1 để E5 lập chỉ mục ngay)
    chunk_rows = []
    chunk_size = 220
    chunk_overlap = 45

    for c in db.get("courses", []):
        m_id = c.get("majorId") or "cntt_httt"
        for idx, clo in enumerate(c.get("clos", [])):
            tag = f"CLO:{clo['id']}"
            ctx_hdr = f"Học phần {c['code']} - {c['name']} ({c.get('credits', 3)} TC, Mức Bloom: {clo.get('bloom', '')})"
            txt = str(clo.get("text") or "")
            full_txt = f"[{ctx_hdr}] {txt}"
            est_tok = max(len(full_txt.split()), int((len(full_txt) + 4) / 4.2))
            chunk_rows.append([f"{tag}#C0", "CLO", tag, c["code"], m_id, idx, "atomic_proposition_with_context", len(txt), est_tok, ctx_hdr, txt])

    for sk in db.get("skills", []):
        sk_major = sk.get("majorId") or "cntt_httt"
        tag = f"KSA:{sk['id']}"
        ctx_hdr = f"Kỹ năng {sk.get('framework', '')} ({sk['id']}) - {sk.get('nameVi', '')} | {sk.get('nameEn', '')}"
        kws = sk.get("keywords") or []
        kw_txt = (" Từ khóa: " + ", ".join(kws) + ".") if kws else ""
        desc = str(sk.get("description") or "")
        full_txt = f"[{ctx_hdr}] {desc}{kw_txt}"
        est_tok = max(len(full_txt.split()), int((len(full_txt) + 4) / 4.2))
        chunk_rows.append([f"{tag}#C0", "KSA", tag, sk["id"], sk_major, 0, "taxonomy_entity_profile", len(desc), est_tok, ctx_hdr, f"{desc}{kw_txt}"])

    for role in db.get("jobRoles", []):
        rm_id = role.get("majorId") or "cntt_httt"
        for jd in role.get("sampleJDs", []):
            ev = str(jd.get("evidence") or "")
            if len(ev) <= chunk_size:
                slices = [ev] if ev else []
            else:
                units = [u.strip() for u in re.split(r"(?:\r?\n+|[•●▪◦]|\.\s+|;\s+)", ev) if u.strip()]
                slices = []
                buf = ""
                for u in units:
                    cand = u if not buf else f"{buf}. {u}"
                    if len(cand) > chunk_size and buf:
                        slices.append(buf)
                        tail = buf[max(0, len(buf) - chunk_overlap):].strip()
                        buf = f"{tail}. {u}" if tail else u
                    else:
                        buf = cand
                if buf:
                    slices.append(buf)
            strat = "recursive_sliding_window" if len(slices) > 1 else "single_window_jd"
            for ci, sl in enumerate(slices):
                ctx_hdr = f"Tin tuyển dụng {jd['id']} ({jd.get('source', '')}) - Vị trí: {jd.get('title', '')} ({role.get('shortTitle', '')}, {jd.get('company', '')})"
                full_txt = f"[{ctx_hdr}] {sl}"
                est_tok = max(len(full_txt.split()), int((len(full_txt) + 4) / 4.2))
                chunk_rows.append([f"{jd['id']}#C{ci}", "JD", jd["id"], jd["id"], rm_id, ci, strat, len(sl), est_tok, ctx_hdr, sl])

    for jm in db.get("jdMappings", []):
        if jm.get("status") == "rejected" or not jm.get("sentence"):
            continue
        jm_major = jm.get("majorId") or "cntt_httt"
        ctx_hdr = f"Bằng chứng JD {jm['jdId']} ({jm.get('source', '')}) - {jm.get('jobTitle', '')} -> Kỹ năng {jm['skillId']}"
        sent = str(jm["sentence"])
        full_txt = f"[{ctx_hdr}] {sent}"
        est_tok = max(len(full_txt.split()), int((len(full_txt) + 4) / 4.2))
        chunk_rows.append([f"{jm['jdId']}#M_{jm['id']}", "JD", jm["jdId"], jm["jdId"], jm_major, 99, "verified_jd_sentence_chunk", len(sent), est_tok, ctx_hdr, sent])

    write_csv(
        "rag_chunks.csv",
        ["chunk_id", "collection", "citation_tag", "parent_doc_id", "major_id", "chunk_index", "chunk_strategy", "char_length", "est_tokens", "contextual_header", "chunk_text"],
        chunk_rows,
    )
    print(f"[CSV] Synced job_descriptions_jds ({len(jd_rows)}), job_role_requirements ({len(req_rows)}), jd_skill_mappings ({len(jm_rows)}), rag_chunks ({len(chunk_rows)})")


def main():
    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
    existing_roles = db.get("jobRoles", [])
    existing_ids = {r["id"] for r in existing_roles}
    existing_urls = set()
    seen_keys = set()
    for r in existing_roles:
        for jd in r.get("sampleJDs", []):
            if jd.get("url"):
                existing_urls.add(jd["url"])
            seen_keys.add((
                re.sub(r"\s+", " ", str(jd.get("title") or "").lower()),
                re.sub(r"\s+", " ", str(jd.get("company") or "").lower())
            ))

    print(f"Existing jobRoles: {len(existing_roles)} | Existing URLs: {len(existing_urls)}")

    # 1. Crawl real live jobs from TopDev + VietnamWorks
    topdev_jobs = crawl_topdev(existing_urls, seen_keys, limit_take=36)
    vnw_jobs = crawl_vietnamworks(existing_urls, seen_keys, target_count=TARGET_NEW_JOBS - len(topdev_jobs))
    crawled = topdev_jobs + vnw_jobs
    print(f"Total newly crawled REAL market jobs: {len(crawled)} (TopDev={len(topdev_jobs)}, VietnamWorks={len(vnw_jobs)})")

    if len(crawled) < 180:
        raise RuntimeError(f"Chỉ cào được {len(crawled)} việc (< 180). Dừng để kiểm tra.")

    # 2. Map real JD text -> real ESCO/O*NET/IS2020 skills via live E5 service
    e5_results = map_jobs_with_e5(crawled)
    valid_skill_ids = {s["id"] for s in db.get("skills", [])}
    major_by_id = {m["id"]: m for m in db.get("majors", [])}

    new_role_objs = []
    new_jd_mappings = []
    majors_with_jdm = set()

    for jb, hits in zip(crawled, e5_results):
        role_id = f"mkt_{jb['extId']}"
        if role_id in existing_ids:
            continue
        existing_ids.add(role_id)

        # Lọc kỹ năng thật theo điểm cosine từ E5 (giữ 6..10 kỹ năng khớp nhất)
        picked = []
        seen_sk = set()
        for h in (hits or []):
            sid = h.get("skill_id") or h.get("skillId")
            sc = float(h.get("score") or 0)
            if not sid or sid not in valid_skill_ids or sid in seen_sk:
                continue
            if len(picked) >= 6 and sc < 0.78:
                break
            seen_sk.add(sid)
            picked.append((sid, sc))
            if len(picked) >= 10:
                break

        base_lvl = base_level_for_job(jb["levelTags"])
        req_skills = []
        for idx, (sid, sc) in enumerate(picked):
            is_ess = idx < 4 or sc >= 0.84
            prev = min(98, max(35, int(round(sc * 100))))
            lvl = round(min(3.0, max(1.0, base_lvl + (0.2 if is_ess else -0.2))), 1)
            req_skills.append({
                "skillId": sid,
                "requiredLevel": lvl,
                "prevalence": prev,
                "essential": is_ess,
            })

        jd_id = f"JD:{jb['extId']}"
        short_title = jb["title"] if len(jb["title"]) <= 44 else jb["title"][:41].rstrip() + "..."
        desc_clean = (jb["descriptionText"] or jb["evidence"]).replace("\n", " ")
        if len(desc_clean) > 260:
            desc_clean = desc_clean[:257].rstrip() + "..."

        src_key = "topdev" if jb["source"] == "TopDev" else "vietnamworks"
        role_obj = {
            "id": role_id,
            "majorId": jb["majorId"] if jb["majorId"] in major_by_id else "cntt_httt",
            "title": jb["title"],
            "shortTitle": short_title,
            "jdCount": 1,
            "requirementSource": "jd_thi_truong_that",
            "sources": {src_key: 1},
            "levelTags": jb["levelTags"],
            "salaryRange": jb["salary"],
            "description": desc_clean,
            "requiredSkills": req_skills,
            "sampleJDs": [
                {
                    "id": jd_id,
                    "source": jb["source"],
                    "title": jb["title"],
                    "company": jb["company"],
                    "level": jb["levelStr"],
                    "salary": jb["salary"],
                    "url": jb["url"],
                    "evidence": jb["evidence"],
                }
            ],
        }
        new_role_objs.append(role_obj)

        # Tạo 1 mẫu jdMapping chuẩn hóa đại diện cho mỗi ngành (giúp Giảng viên Chủ nhiệm từng ngành có bằng chứng JD thật)
        if req_skills and jb["majorId"] not in majors_with_jdm:
            majors_with_jdm.add(jb["majorId"])
            top_sid, top_cos = picked[0]
            new_jd_mappings.append({
                "id": f"JDM_{jb['extId']}",
                "jdId": jd_id,
                "jobRoleId": role_id,
                "majorId": role_obj["majorId"],
                "source": jb["source"],
                "jobTitle": jb["title"],
                "sentence": extract_key_sentence(jb["evidence"], jb["title"]),
                "skillId": top_sid,
                "level": round(req_skills[0]["requiredLevel"]),
                "confidence": round(top_cos, 3),
                "model": "multilingual-e5-large-instruct",
                "status": "pending" if top_cos < 0.86 else "approved",
                "reason": f"Trích xuất ngữ nghĩa trực tiếp bằng E5 (cosine = {top_cos:.3f}) từ tin tuyển dụng thật {jb['source']} ({jb['company']}).",
            })

    # 3. Lưu bản sao lưu truy xuất nguồn gốc
    archive = {
        "crawledAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "sources": {"TopDev": len(topdev_jobs), "VietnamWorks": len(vnw_jobs)},
        "totalAdded": len(new_role_objs),
        "jobs": crawled,
    }
    ARCHIVE_PATH.write_text(json.dumps(archive, ensure_ascii=False, indent=2), encoding="utf-8")

    # 4. Cập nhật database/vlu_career_db.json (giữ nguyên toàn bộ 14 việc cũ ở đầu, thêm ~210 việc thật mới)
    db["jobRoles"] = existing_roles + new_role_objs
    db["jdMappings"] = (db.get("jdMappings") or []) + new_jd_mappings
    db["_updatedAtTs"] = int(time.time() * 1000)
    db["lastUpdatedAt"] = datetime.now().strftime("%H:%M:%S %d/%m/%Y")
    DB_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")

    # 5. Đồng bộ 4 file CSV liên quan đến JD & RAG chunks
    sync_all_csvs(db)

    # 6. Báo E5 lập chỉ mục lại toàn bộ mảnh RAG mới
    print("[E5] Reindexing RAG chunks with newly crawled real JDs...")
    try:
        reidx = fetch_json(f"{E5_BASE}/reindex?wait=1", method="POST", body=None, timeout=240)
        print("[E5] Reindex result:", reidx)
    except Exception as e:
        print(f"[E5] Reindex warning: {e}")

    # Thống kê phân bổ theo khối ngành
    block_counts = {}
    major_set = set()
    for r in new_role_objs:
        mj = major_by_id.get(r["majorId"], {})
        blk = mj.get("block") or mj.get("faculty") or "Khác"
        block_counts[blk] = block_counts.get(blk, 0) + 1
        major_set.add(r["majorId"])

    total_jds = sum(int(r.get("jdCount") or 0) for r in db["jobRoles"])
    print("\n================ TỔNG KẾT CÀO DỮ LIỆU THẬT ================")
    print(f"Tổng vị trí việc làm (jobRoles): {len(existing_roles)} -> {len(db['jobRoles'])} (+{len(new_role_objs)} việc thật)")
    print(f"Tổng số JD thật trong hệ thống : {total_jds}")
    print(f"Số ngành VLU được phủ thêm việc: {len(major_set)} ngành")
    print(f"Tổng jdMappings HITL           : {len(db['jdMappings'])} (+{len(new_jd_mappings)})")
    for blk, cnt in sorted(block_counts.items(), key=lambda x: -x[1]):
        print(f"  - {blk}: +{cnt} việc")


if __name__ == "__main__":
    main()
