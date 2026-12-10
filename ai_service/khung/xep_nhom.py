# -*- coding: utf-8 -*-
"""
Phần 3: Chuyển 53 kỹ năng cũ thành nhóm hiển thị (skillGroups) và xếp 1.131 kỹ năng thật
vào nhóm bằng cosine embedding e5 (gọi POST http://localhost:8090/embed).

Quy tắc:
  1. 53 kỹ năng cũ (từ database/vlu_career_db.backup_khung_*.json hoặc vlu_career_db.json)
     được chuyển thành state.skillGroups (giữ id, nameVi, nameEn, description, domain, majorId cũ, thêm isGroup=true).
  2. Tính cosine giữa (nameEn + description) của kỹ năng thật và (nameEn + description) của từng nhóm
     qua POST http://localhost:8090/embed.
  3. Chỉ xếp vào nhóm cùng ngành (group.majorId == skill.majorId) hoặc 'ALL'
     (nếu skill.majorId == 'ALL' thì xét toàn bộ 53 nhóm).
  4. Nếu cosine cao nhất < 0.80 -> xếp vào nhóm "Khác" của domain gần nhất (GRP_OTHER_<domain>).
  5. Cập nhật groupId + domain vào ai_service/khung/out/skills_that.json,
     ghi ai_service/khung/out/skill_groups.json và ai_service/khung/out/xep_nhom.csv (id, nameEn, groupId, cosine).

Chạy (khi service e5 đang bật ở cổng 8090):
  D:\\demo-e5\\.venv\\Scripts\\python.exe ai_service/khung/xep_nhom.py
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import requests

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

KHUNG_DIR = Path(__file__).resolve().parent
ROOT = KHUNG_DIR.parent.parent
DB_DIR = ROOT / "database"

SKILLS_THAT_PATH = KHUNG_DIR / "out" / "skills_that.json"
SKILL_GROUPS_PATH = KHUNG_DIR / "out" / "skill_groups.json"
XEP_NHOM_CSV = KHUNG_DIR / "out" / "xep_nhom.csv"

E5_URL = "http://127.0.0.1:8090"
COSINE_THRESHOLD = 0.80
EMBED_BATCH = 64

DOMAIN_OTHER_META = {
    "web_dev":        ("Khác — Lập trình & Phát triển Web/App", "Other — Web & Software Development"),
    "data_db":        ("Khác — Dữ liệu, CSDL & Phân tích", "Other — Data, Database & Analytics"),
    "ba_process":     ("Khác — Nghiệp vụ, Quy trình & Sản phẩm", "Other — Business Process & Requirements"),
    "sys_cloud":      ("Khác — Hệ thống, Mạng, Cloud & Bảo mật", "Other — Systems, Cloud & Security"),
    "math_analytics": ("Khác — Toán, Thống kê & Chiến lược", "Other — Math, Statistics & Quantitative"),
    "soft_skills":    ("Khác — Kỹ năng mềm & Năng lực chung", "Other — Soft & Transversal Skills"),
}


def tim_db_goc_53_ky_nang():
    """Tìm bản sao lưu backup_khung_*.json có 53 kỹ năng cũ (hoặc fallback vlu_career_db.json)."""
    backups = sorted(DB_DIR.glob("vlu_career_db.backup_khung_*.json"))
    for p in backups:
        db = json.loads(p.read_text(encoding="utf-8"))
        if len(db.get("skills", [])) <= 80:
            return p, db
    db = json.loads((DB_DIR / "vlu_career_db.json").read_text(encoding="utf-8"))
    if db.get("skillGroups"):
        return DB_DIR / "vlu_career_db.json", db
    return DB_DIR / "vlu_career_db.json", db


def embed_texts(texts):
    """Gọi POST http://localhost:8090/embed theo lô (kind='passage' cho cả 2 vế để cosine đối xứng)."""
    vecs = []
    for i in range(0, len(texts), EMBED_BATCH):
        lo = texts[i:i + EMBED_BATCH]
        r = requests.post(
            f"{E5_URL}/embed",
            json={"texts": lo, "kind": "passage"},
            timeout=180,
        )
        r.raise_for_status()
        data = r.json()
        vecs.append(np.array(data["vectors"], dtype=np.float32))
        print(f"  [embed] {min(i + EMBED_BATCH, len(texts))}/{len(texts)}", flush=True)
    return np.vstack(vecs) if vecs else np.zeros((0, 0), dtype=np.float32)


def main():
    # Kiểm tra service e5 đang chạy
    try:
        h = requests.get(f"{E5_URL}/health", timeout=3).json()
        if not h.get("ok"):
            raise SystemExit(f"[LỖI] Service e5 chưa sẵn sàng: {h}")
        print(f"[e5] Sẵn sàng: {h.get('model')} (dim={h.get('dim')})", flush=True)
    except Exception as e:  # noqa: BLE001
        raise SystemExit(f"[LỖI] Không kết nối được service e5 tại {E5_URL}: {e}")

    src_db_path, src_db = tim_db_goc_53_ky_nang()
    raw_old_skills = src_db.get("skillGroups") or src_db.get("skills") or []
    # Lọc đúng 53 nhóm gốc (không tính các nhóm GRP_OTHER_ nếu chạy lại)
    base_groups = []
    for s in raw_old_skills:
        if str(s.get("id", "")).startswith("GRP_OTHER_"):
            continue
        base_groups.append({
            "id": s["id"],
            "nameVi": s.get("nameVi", ""),
            "nameEn": s.get("nameEn", ""),
            "description": s.get("description", ""),
            "domain": s.get("domain", "soft_skills"),
            "majorId": s.get("majorId", "cntt_httt"),
            "framework": s.get("framework", "GROUP"),
            "isGroup": True,
        })
    print(f"Đã đọc {len(base_groups)} nhóm hiển thị gốc từ {src_db_path.name}", flush=True)

    skills = json.loads(SKILLS_THAT_PATH.read_text(encoding="utf-8"))
    print(f"Đã đọc {len(skills)} kỹ năng thật từ {SKILLS_THAT_PATH.name}", flush=True)

    # Chuẩn bị văn bản (nameEn + description) cho 53 nhóm và 1.131 kỹ năng thật
    group_texts = [f"{g['nameEn']}. {g['description']}".strip() for g in base_groups]
    skill_texts = [f"{s['nameEn']}. {s['description']}".strip() for s in skills]

    print("Đang gọi POST /embed cho 53 nhóm hiển thị...", flush=True)
    g_vecs = embed_texts(group_texts)
    print(f"Đang gọi POST /embed cho {len(skills)} kỹ năng thật...", flush=True)
    s_vecs = embed_texts(skill_texts)

    # Ma trận cosine (1131 x 53) vì e5 đã normalize_embeddings=True
    sim = s_vecs @ g_vecs.T

    used_other_domains = set()
    rows_csv = []
    other_count = 0
    matched_count = 0

    for idx, sk in enumerate(skills):
        sk_major = sk.get("majorId") or "ALL"
        # Chỉ xét nhóm cùng ngành hoặc 'ALL' (nếu skill thuộc 'ALL' thì xét mọi nhóm)
        valid_indices = [
            gi for gi, g in enumerate(base_groups)
            if sk_major == "ALL" or g["majorId"] == sk_major or g["majorId"] == "ALL"
        ]
        if not valid_indices:
            valid_indices = list(range(len(base_groups)))

        best_gi = max(valid_indices, key=lambda gi: float(sim[idx, gi]))
        best_cos = float(sim[idx, best_gi])
        best_group = base_groups[best_gi]
        domain = best_group["domain"]

        if best_cos >= COSINE_THRESHOLD:
            group_id = best_group["id"]
            matched_count += 1
        else:
            group_id = f"GRP_OTHER_{domain}"
            used_other_domains.add(domain)
            other_count += 1

        sk["groupId"] = group_id
        sk["domain"] = domain
        rows_csv.append({
            "id": sk["id"],
            "nameEn": sk["nameEn"],
            "groupId": group_id,
            "cosine": f"{best_cos:.4f}",
        })

    # Tạo danh sách skillGroups đầy đủ (53 nhóm gốc + các nhóm "Khác" có kỹ năng rơi vào)
    all_groups = list(base_groups)
    for dom in sorted(used_other_domains):
        vi, en = DOMAIN_OTHER_META.get(dom, (f"Khác — {dom}", f"Other — {dom}"))
        all_groups.append({
            "id": f"GRP_OTHER_{dom}",
            "nameVi": vi,
            "nameEn": en,
            "description": f"Nhóm các kỹ năng thật thuộc lĩnh vực {vi} có độ tương đồng < {COSINE_THRESHOLD} với các nhóm chuyên biệt.",
            "domain": dom,
            "majorId": "ALL",
            "framework": "GROUP",
            "isGroup": True,
            "isOther": True,
        })

    SKILLS_THAT_PATH.write_text(json.dumps(skills, ensure_ascii=False, indent=2), encoding="utf-8")
    SKILL_GROUPS_PATH.write_text(json.dumps(all_groups, ensure_ascii=False, indent=2), encoding="utf-8")
    with open(XEP_NHOM_CSV, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["id", "nameEn", "groupId", "cosine"])
        w.writeheader()
        w.writerows(rows_csv)

    by_group = Counter(s["groupId"] for s in skills)
    by_domain = Counter(s["domain"] for s in skills)
    print("\n" + "=" * 68)
    print("  THỐNG KÊ XẾP NHÓM HIỂN THỊ BẰNG E5 (PHẦN 3)")
    print("=" * 68)
    print(f"  Tổng kỹ năng thật    : {len(skills)}")
    print(f"  Khớp nhóm chính (>= {COSINE_THRESHOLD}): {matched_count}")
    print(f"  Vào nhóm Khác   (<  {COSINE_THRESHOLD}): {other_count} (trên {len(used_other_domains)} domain)")
    print(f"  Tổng số skillGroups  : {len(all_groups)} (53 nhóm gốc + {len(used_other_domains)} nhóm Khác)")
    print("\n  Phân bố theo 6 domain (dùng cho Radar):")
    for d, c in sorted(by_domain.items(), key=lambda x: -x[1]):
        print(f"    - {d:16s}: {c}")
    print("\n  Top 10 nhóm có nhiều kỹ năng nhất:")
    for gid, c in by_group.most_common(10):
        print(f"    - {gid:24s}: {c}")
    print(f"\n  File đầu ra: {XEP_NHOM_CSV}")
    print(f"  Nhóm hiển thị: {SKILL_GROUPS_PATH}")


if __name__ == "__main__":
    main()
