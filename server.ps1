param(
  [int]$Port = 8080,
  [string]$Root = $PSScriptRoot,
  [switch]$OpenBrowser
)

$listener = $null
$activePort = $Port
$prefix = ""
$maxAttempts = 20

for ($attempt = 0; $attempt -lt $maxAttempts; $attempt++) {
  $tryPort = $Port + $attempt
  $tryPrefix = "http://localhost:$tryPort/"
  $candidateListener = $null
  try {
    $candidateListener = New-Object System.Net.HttpListener
    $candidateListener.Prefixes.Add($tryPrefix)
    $candidateListener.Start()
    $listener = $candidateListener
    $activePort = $tryPort
    $prefix = $tryPrefix
    if ($attempt -gt 0) {
      Write-Host "  [Thong bao] Port $Port dang duoc su dung, da tu dong chuyen sang port $activePort." -ForegroundColor Yellow
    }
    break
  } catch {
    if ($candidateListener) {
      try { $candidateListener.Close() } catch {}
    }
    if ($attempt -eq ($maxAttempts - 1)) {
      Write-Host "Khong the khoi dong server (da thu port $Port..$tryPort): $($_.Exception.Message)" -ForegroundColor Yellow
      exit 1
    }
  }
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  VLU CareerAI - Nang Luc Nghe (Dai hoc Van Lang)" -ForegroundColor Yellow
Write-Host "  Server running at: $prefix" -ForegroundColor Green
Write-Host "  E5 Proxy route   : ${prefix}api/e5/* -> http://127.0.0.1:8090/*" -ForegroundColor Green
Write-Host "  (Dung chung 1 cong $activePort cho Web + E5, tuong thich ngrok/tunnel)" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

if ($OpenBrowser) {
  Start-Process $prefix
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".csv"  = "text/csv; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
}

$fullRoot = [System.IO.Path]::GetFullPath($Root)
$dbDir = Join-Path $fullRoot "database"
$dbFile = Join-Path $dbDir "vlu_career_db.json"
$csvDir = Join-Path $fullRoot "src\data\csv"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$utf8Bom = New-Object System.Text.UTF8Encoding($true)

# === TÁCH KHÓA GEMINI KHỎI CSDL ===
# Khóa Gemini KHÔNG được lưu trong database/vlu_career_db.json (file này được commit lên GitHub).
# Khi trình duyệt POST trạng thái: khóa được tách ra và ghi vào database/secret.local.json (bị .gitignore).
# Khi trình duyệt GET trạng thái: khóa được ghép lại vào config.geminiApiKey trước khi trả về.
$secretFile = Join-Path $dbDir "secret.local.json"
$geminiKeyPattern = '"geminiApiKey"\s*:\s*"((?:[^"\\]|\\.)*)"'

function Read-GeminiSecret {
  if (-not (Test-Path $secretFile -PathType Leaf)) { return "" }
  try {
    $obj = [System.IO.File]::ReadAllText($secretFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    if ($obj -and $obj.geminiApiKey) { return [string]$obj.geminiApiKey }
  } catch {}
  return ""
}

function Split-GeminiSecret([string]$jsonStr) {
  # Trả về JSON đã xóa khóa; đồng thời cập nhật file secret.local.json theo khóa mới nhất
  $m = [regex]::Match($jsonStr, $geminiKeyPattern)
  if (-not $m.Success) { return $jsonStr }
  $key = $m.Groups[1].Value
  try {
    if ($key) {
      $secretJson = '{ "geminiApiKey": "' + $key + '" }'
      [System.IO.File]::WriteAllText($secretFile, $secretJson, $utf8NoBom)
    } elseif (Test-Path $secretFile -PathType Leaf) {
      # Admin đã xóa khóa trên giao diện -> xóa luôn file bí mật
      Remove-Item -Path $secretFile -Force -ErrorAction SilentlyContinue
    }
  } catch {}
  return [regex]::Replace($jsonStr, $geminiKeyPattern, '"geminiApiKey": ""')
}

function Strip-SessionUserId([string]$jsonStr) {
  # Không lưu currentUserId của từng phiên đăng nhập trình duyệt vào file CSDL chung trên Git
  return [regex]::Replace($jsonStr, '"currentUserId"\s*:\s*(?:"(?:[^"\\]|\\.)*"|null)', '"currentUserId": null')
}

function Join-GeminiSecret([string]$jsonStr) {
  $key = Read-GeminiSecret
  if (-not $key) { return $jsonStr }
  # Khóa chỉ gồm ký tự an toàn (AQ..., AIza...) nhưng vẫn escape ký tự đặc biệt cho chắc chắn
  $safeKey = $key.Replace('\', '\\').Replace('"', '\"').Replace('$', '$$')
  return [regex]::Replace($jsonStr, $geminiKeyPattern, ('"geminiApiKey": "' + $safeKey + '"'))
}

# === BÁO SERVICE E5 (PYTHON, CỔNG 8090) INDEX LẠI KHO RAG ===
# Gửi POST /reindex?wait=0 (service tự chạy nền và trả lời ngay). Nếu service tắt thì bỏ qua, không chờ quá 2 giây.
function Request-E5Reindex {
  try {
    $wr = [System.Net.WebRequest]::Create("http://127.0.0.1:8090/reindex?wait=0")
    $wr.Method = "POST"
    $wr.Timeout = 2000
    $wr.ReadWriteTimeout = 2000
    $wr.Proxy = $null
    $wr.ContentLength = 0
    $resp = $wr.GetResponse()
    $resp.Close()
  } catch {
    # Service e5 chưa bật -> web vẫn chạy bình thường bằng BM25
  }
}

# === REVERSE PROXY ĐA LUỒNG CHO SERVICE E5 (/api/e5/* -> http://127.0.0.1:8090/*) ===
# Chạy trên RunspacePool riêng (tối đa 16 luồng) để mọi lời gọi /api/e5/health, /api/e5/search...
# KHÔNG BAO GIỜ bị nghẽn chờ khi trình duyệt đồng thời gửi POST /api/state hoặc tải trang,
# và đảm bảo hoạt động ổn định qua 1 cổng 8080 duy nhất (localhost, LAN, ngrok HTTPS).
$e5ProxyScriptBlock = {
  param($ctx, [string]$urlPath)
  $req = $ctx.Request
  $res = $ctx.Response
  $enc = New-Object System.Text.UTF8Encoding($false)

  try {
    $res.Headers.Add("Cache-Control", "no-store")
    $res.ContentType = "application/json; charset=utf-8"

    if ($req.HttpMethod -eq "OPTIONS") {
      $res.StatusCode = 204
      $res.Close()
      return
    }

    $subPath = $urlPath.Substring("/api/e5".Length)
    if ([string]::IsNullOrEmpty($subPath)) { $subPath = "/" }
    $query = if ($req.Url.Query) { $req.Url.Query } else { "" }
    $targetUrl = "http://127.0.0.1:8090$subPath$query"

    # Timeout phù hợp từng endpoint
    $timeoutMs = 20000
    if ($subPath -eq "/health") { $timeoutMs = 3000 }
    elseif ($subPath -like "/suggest_clo_skills_batch*" -or $subPath -like "/reindex*") { $timeoutMs = 190000 }
    elseif ($subPath -like "/rebuild_equivalences*") { $timeoutMs = 310000 }
    elseif ($subPath -like "/suggest_*") { $timeoutMs = 50000 }

    $wr = [System.Net.HttpWebRequest]::Create($targetUrl)
    $wr.Method = $req.HttpMethod
    $wr.Timeout = $timeoutMs
    $wr.ReadWriteTimeout = $timeoutMs
    $wr.Proxy = $null
    $wr.KeepAlive = $false

    if ($req.HttpMethod -eq "POST" -or $req.HttpMethod -eq "PUT" -or $req.HttpMethod -eq "PATCH") {
      $ms = New-Object System.IO.MemoryStream
      $req.InputStream.CopyTo($ms)
      $reqBytes = $ms.ToArray()
      $ms.Dispose()
      $wr.ContentType = if ($req.ContentType) { $req.ContentType } else { "application/json; charset=utf-8" }
      $wr.ContentLength = $reqBytes.Length
      if ($reqBytes.Length -gt 0) {
        $reqStream = $wr.GetRequestStream()
        $reqStream.Write($reqBytes, 0, $reqBytes.Length)
        $reqStream.Close()
      }
    }

    $statusCode = 200
    $respBytes = [byte[]]@()
    $respContentType = "application/json; charset=utf-8"

    try {
      $upstreamResp = $wr.GetResponse()
      $statusCode = [int]$upstreamResp.StatusCode
      if ($upstreamResp.ContentType) { $respContentType = $upstreamResp.ContentType }
      $outMs = New-Object System.IO.MemoryStream
      $upstreamResp.GetResponseStream().CopyTo($outMs)
      $respBytes = $outMs.ToArray()
      $outMs.Dispose()
      $upstreamResp.Close()
    } catch [System.Net.WebException] {
      $errResp = $_.Exception.Response
      if ($errResp) {
        $statusCode = [int]$errResp.StatusCode
        if ($errResp.ContentType) { $respContentType = $errResp.ContentType }
        $outMs = New-Object System.IO.MemoryStream
        $errResp.GetResponseStream().CopyTo($outMs)
        $respBytes = $outMs.ToArray()
        $outMs.Dispose()
        $errResp.Close()
      } else {
        $statusCode = 503
        $respBytes = $enc.GetBytes('{"ok":false,"phase":"offline","chunks":0,"skills":0,"error":"Service e5 chua bat tren cong 8090"}')
      }
    }

    $res.StatusCode = $statusCode
    $res.ContentType = $respContentType
    $res.ContentLength64 = $respBytes.Length
    if ($respBytes.Length -gt 0) {
      $res.OutputStream.Write($respBytes, 0, $respBytes.Length)
    }
    $res.Close()
  } catch {
    try {
      $errBytes = $enc.GetBytes('{"ok":false,"phase":"offline","chunks":0,"skills":0,"error":"Loi proxy ket noi service e5"}')
      $res.StatusCode = 502
      $res.ContentType = "application/json; charset=utf-8"
      $res.ContentLength64 = $errBytes.Length
      $res.OutputStream.Write($errBytes, 0, $errBytes.Length)
      $res.Close()
    } catch {
      try { $res.Abort() } catch {}
    }
  }
}

function Format-CsvCell([object]$val) {
  if ($null -eq $val) { return "" }
  $s = [string]$val
  if ($s -match '[",\r\n]') {
    return '"' + ($s -replace '"', '""') + '"'
  }
  return $s
}

function Write-CsvDataset([string]$filePath, [string[]]$headers, [System.Collections.Generic.List[object[]]]$rows) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine(($headers | ForEach-Object { Format-CsvCell $_ }) -join ",")
  foreach ($r in $rows) {
    [void]$sb.AppendLine(($r | ForEach-Object { Format-CsvCell $_ }) -join ",")
  }
  [System.IO.File]::WriteAllText($filePath, $sb.ToString(), $utf8Bom)
}

function Sync-CsvDatasetsFromJson([string]$jsonStr) {
  try {
    $st = $jsonStr | ConvertFrom-Json
    if (-not $st) { return }
    if (-not (Test-Path $csvDir)) {
      New-Item -ItemType Directory -Path $csvDir -Force | Out-Null
    }

    # 1. clos_curriculum.csv (Học phần & Chuẩn đầu ra CLO)
    if ($st.courses) {
      $cloRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($c in $st.courses) {
        $mId = if ($c.majorId) { $c.majorId } else { "cntt_httt" }
        foreach ($clo in $c.clos) {
          $cloRows.Add(@($c.code, $mId, $c.name, $c.credits, $c.semester, $c.group, $clo.id, $clo.bloom, $clo.text))
        }
      }
      Write-CsvDataset (Join-Path $csvDir "clos_curriculum.csv") @("course_code","major_id","course_name","credits","semester","course_group","clo_id","bloom_level","clo_text") $cloRows
    }

    # 2. clo_skill_mappings.csv (Ánh xạ CLO -> Kỹ năng chuẩn)
    if ($st.cloMappings) {
      $cmRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($m in $st.cloMappings) {
        $cmRows.Add(@($m.id, $m.cloId, $m.skillId, $m.level, $m.confidence, $m.model, $m.status, $m.reason))
      }
      Write-CsvDataset (Join-Path $csvDir "clo_skill_mappings.csv") @("mapping_id","clo_id","skill_id","proficiency_level","confidence","ai_model","status","reason") $cmRows
    }

    # 3. job_descriptions_jds.csv & 4. job_role_requirements.csv (Kho JD thực tế & Yêu cầu kỹ năng nghề)
    if ($st.jobRoles) {
      $jdRows = New-Object 'System.Collections.Generic.List[object[]]'
      $reqRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($role in $st.jobRoles) {
        $rmId = if ($role.majorId) { $role.majorId } else { "cntt_httt" }
        if ($role.sampleJDs) {
          foreach ($jd in $role.sampleJDs) {
            $jdRows.Add(@($jd.id, $role.id, $rmId, $role.title, $jd.source, $jd.title, $jd.company, $jd.level, $jd.salary, $jd.evidence))
          }
        }
        if ($role.requiredSkills) {
          foreach ($rq in $role.requiredSkills) {
            $reqRows.Add(@($role.id, $rmId, $role.title, $role.jdCount, $role.salaryRange, $rq.skillId, $rq.requiredLevel, $rq.prevalence, $rq.essential))
          }
        }
      }
      Write-CsvDataset (Join-Path $csvDir "job_descriptions_jds.csv") @("jd_id","job_role_id","major_id","job_role_title","source","jd_title","company","level","salary","jd_evidence") $jdRows
      Write-CsvDataset (Join-Path $csvDir "job_role_requirements.csv") @("job_role_id","major_id","job_role_title","jd_count","salary_range","skill_id","required_level","prevalence_pct","is_essential") $reqRows
    }

    # 5. jd_skill_mappings.csv (Cặp câu bằng chứng JD -> Kỹ năng kiểm duyệt HITL)
    if ($st.jdMappings) {
      $jmRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($jm in $st.jdMappings) {
        $jmMajor = if ($jm.majorId) { $jm.majorId } else { "cntt_httt" }
        $jmRows.Add(@($jm.id, $jm.jdId, $jm.jobRoleId, $jmMajor, $jm.source, $jm.jobTitle, $jm.sentence, $jm.skillId, $jm.level, $jm.confidence, $jm.model, $jm.status, $jm.reason))
      }
      Write-CsvDataset (Join-Path $csvDir "jd_skill_mappings.csv") @("mapping_id","jd_id","job_role_id","major_id","source","job_title","sentence","skill_id","level","confidence","ai_model","status","reason") $jmRows
    }

    # 6. skills_taxonomy.csv (Khung năng lực chuẩn quốc tế ESCO / O*NET / IS2020)
    if ($st.skills) {
      $skRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($sk in $st.skills) {
        $skMajor = if ($sk.majorId) { $sk.majorId } else { "cntt_httt" }
        $kws = if ($sk.keywords) { ($sk.keywords -join "|") } else { "" }
        $skRows.Add(@($sk.id, $skMajor, $sk.framework, $sk.domain, $sk.nameVi, $sk.nameEn, $sk.marketDemandPct, $kws, $sk.description))
      }
      Write-CsvDataset (Join-Path $csvDir "skills_taxonomy.csv") @("skill_id","major_id","framework","domain","name_vi","name_en","market_demand_pct","keywords","description") $skRows
    }

    # 7. learning_resources.csv (Tài nguyên lộ trình học tập)
    if ($st.resources) {
      $rsRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($rs in $st.resources) {
        $rsRows.Add(@($rs.id, $rs.skillId, $rs.title, $rs.type, $rs.provider, $rs.duration, $rs.vluElective, $rs.approvedBy, $rs.url))
      }
      Write-CsvDataset (Join-Path $csvDir "learning_resources.csv") @("resource_id","skill_id","title","type","provider","duration","vlu_elective","approved_by","url") $rsRows
    }

    # 8. rag_chunks.csv (Kho mảnh văn bản đã qua Hybrid Chunking & Sliding-Window Overlap cho RAG)
    $chunkRows = New-Object 'System.Collections.Generic.List[object[]]'
    $chunkSize = 220
    $chunkOverlap = 45

    if ($st.courses) {
      foreach ($c in $st.courses) {
        $mId = if ($c.majorId) { $c.majorId } else { "cntt_httt" }
        $idx = 0
        foreach ($clo in $c.clos) {
          $tag = "CLO:$($clo.id)"
          $ctxHdr = "Học phần $($c.code) - $($c.name) ($($c.credits) TC, Mức Bloom: $($clo.bloom))"
          $fullTxt = "[$ctxHdr] $($clo.text)"
          $estTok = [Math]::Max(($fullTxt -split '\s+').Count, [Math]::Ceiling($fullTxt.Length / 4.2))
          $chunkRows.Add(@("$tag#C0", "CLO", $tag, $c.code, $mId, $idx, "atomic_proposition_with_context", $clo.text.Length, $estTok, $ctxHdr, $clo.text))
          $idx++
        }
      }
    }

    if ($st.skills) {
      foreach ($sk in $st.skills) {
        $skMajor = if ($sk.majorId) { $sk.majorId } else { "cntt_httt" }
        $tag = "KSA:$($sk.id)"
        $ctxHdr = "Kỹ năng $($sk.framework) ($($sk.id)) - $($sk.nameVi) | $($sk.nameEn)"
        $kwTxt = if ($sk.keywords) { " Từ khóa: " + ($sk.keywords -join ", ") + "." } else { "" }
        $fullTxt = "[$ctxHdr] $($sk.description)$kwTxt"
        $estTok = [Math]::Max(($fullTxt -split '\s+').Count, [Math]::Ceiling($fullTxt.Length / 4.2))
        $chunkRows.Add(@("$tag#C0", "KSA", $tag, $sk.id, $skMajor, 0, "taxonomy_entity_profile", $sk.description.Length, $estTok, $ctxHdr, "$($sk.description)$kwTxt"))
      }
    }

    if ($st.jobRoles) {
      foreach ($role in $st.jobRoles) {
        $rmId = if ($role.majorId) { $role.majorId } else { "cntt_httt" }
        if ($role.sampleJDs) {
          foreach ($jd in $role.sampleJDs) {
            $ev = [string]$jd.evidence
            $slices = New-Object 'System.Collections.Generic.List[string]'
            if ($ev.Length -le $chunkSize) {
              $slices.Add($ev)
            } else {
              $units = $ev -split '(?:\r?\n+|[•●▪◦]|\.\s+|;\s+)' | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' }
              $buf = ""
              foreach ($u in $units) {
                $cand = if ($buf -eq "") { $u } else { "$buf. $u" }
                if ($cand.Length -gt $chunkSize -and $buf -ne "") {
                  $slices.Add($buf)
                  $tailStart = [Math]::Max(0, $buf.Length - $chunkOverlap)
                  $overlapStr = $buf.Substring($tailStart).Trim()
                  $buf = if ($overlapStr -ne "") { "$overlapStr. $u" } else { $u }
                } else {
                  $buf = $cand
                }
              }
              if ($buf -ne "") { $slices.Add($buf) }
            }
            $strat = if ($slices.Count -gt 1) { "recursive_sliding_window" } else { "single_window_jd" }
            for ($ci = 0; $ci -lt $slices.Count; $ci++) {
              $sl = $slices[$ci]
              $ctxHdr = "Tin tuyển dụng $($jd.id) ($($jd.source)) - Vị trí: $($jd.title) ($($role.shortTitle), $($jd.company))"
              $fullTxt = "[$ctxHdr] $sl"
              $estTok = [Math]::Max(($fullTxt -split '\s+').Count, [Math]::Ceiling($fullTxt.Length / 4.2))
              $chunkRows.Add(@("$($jd.id)#C$ci", "JD", $jd.id, $jd.id, $rmId, $ci, $strat, $sl.Length, $estTok, $ctxHdr, $sl))
            }
          }
        }
      }
    }

    if ($st.jdMappings) {
      foreach ($jm in $st.jdMappings) {
        if ($jm.status -eq "rejected" -or -not $jm.sentence) { continue }
        $jmMajor = if ($jm.majorId) { $jm.majorId } else { "cntt_httt" }
        $ctxHdr = "Bằng chứng JD $($jm.jdId) ($($jm.source)) - $($jm.jobTitle) -> Kỹ năng $($jm.skillId)"
        $fullTxt = "[$ctxHdr] $($jm.sentence)"
        $estTok = [Math]::Max(($fullTxt -split '\s+').Count, [Math]::Ceiling($fullTxt.Length / 4.2))
        $chunkRows.Add(@("$($jm.jdId)#M_$($jm.id)", "JD", $jm.jdId, $jm.jdId, $jmMajor, 99, "verified_jd_sentence_chunk", $jm.sentence.Length, $estTok, $ctxHdr, $jm.sentence))
      }
    }

    Write-CsvDataset (Join-Path $csvDir "rag_chunks.csv") @("chunk_id","collection","citation_tag","parent_doc_id","major_id","chunk_index","chunk_strategy","char_length","est_tokens","contextual_header","chunk_text") $chunkRows

    # 9. vlu_majors.csv (Danh mục 64 Ngành đào tạo & 9 Khối ngành chính thức VLU)
    if ($st.majors) {
      $mjRows = New-Object 'System.Collections.Generic.List[object[]]'
      foreach ($m in $st.majors) {
        $mjRows.Add(@(
          $m.id,
          $(if ($m.majorCode) { $m.majorCode } else { "" }),
          $(if ($m.block) { $m.block } else { $m.faculty }),
          $m.faculty,
          $m.name,
          $m.shortName,
          $(if ($m.codePrefix) { $m.codePrefix } else { "" }),
          $(if ($m.seedGroupId) { $m.seedGroupId } else { "" }),
          $(if ($m.standardProgram) { "true" } else { "false" }),
          $(if ($m.specialProgram) { "true" } else { "false" }),
          $(if ($m.url) { $m.url } else { "" })
        ))
      }
      Write-CsvDataset (Join-Path $csvDir "vlu_majors.csv") @("major_id","major_code","block","faculty","major_name","short_name","code_prefix","seed_group_id","standard_program","special_program","url") $mjRows
    }
  } catch {
    # Giữ an toàn luồng HTTP nếu JSON không đầy đủ
  }
}

# === KHỞI TẠO RUNSPACE POOL NỀN (CHỐNG NGHẼN HTTP) ===
# 1. $proxyPool (1..16 luồng): xử lý song song mọi request /api/e5/* không chặn luồng web.
# 2. $csvPool (1 luồng tuần tự): đồng bộ 9 file CSV & báo E5 reindex chạy nền sau POST /api/state
#    (tránh giữ luồng HTTP 6-10 giây khi lưu JSON 1.2MB khiến /api/e5/health bị timeout).
$proxyPool = [runspacefactory]::CreateRunspacePool(1, 16)
$proxyPool.Open()

$csvIss = [System.Management.Automation.Runspaces.InitialSessionState]::CreateDefault()
foreach ($fnName in @("Format-CsvCell", "Write-CsvDataset", "Sync-CsvDatasetsFromJson", "Request-E5Reindex")) {
  $fnDef = (Get-Item ("function:\" + $fnName)).Definition
  $csvIss.Commands.Add((New-Object System.Management.Automation.Runspaces.SessionStateFunctionEntry($fnName, $fnDef)))
}
$csvIss.Variables.Add((New-Object System.Management.Automation.Runspaces.SessionStateVariableEntry("csvDir", $csvDir, "")))
$csvIss.Variables.Add((New-Object System.Management.Automation.Runspaces.SessionStateVariableEntry("utf8Bom", $utf8Bom, "")))
$csvPool = [runspacefactory]::CreateRunspacePool(1, 1, $csvIss, $Host)
$csvPool.Open()

$csvWorkerScriptBlock = {
  param([string]$jsonBody)
  Sync-CsvDatasetsFromJson $jsonBody
  Request-E5Reindex
}

$activeBgJobs = New-Object 'System.Collections.Generic.List[object]'

function Clear-CompletedBgJobs {
  for ($i = $activeBgJobs.Count - 1; $i -ge 0; $i--) {
    $job = $activeBgJobs[$i]
    if ($job.AsyncResult.IsCompleted) {
      try { $job.PS.EndInvoke($job.AsyncResult) | Out-Null } catch {}
      try { $job.PS.Dispose() } catch {}
      $activeBgJobs.RemoveAt($i)
    }
  }
}

try {
  while ($listener -and $listener.IsListening) {
    Clear-CompletedBgJobs
    try {
      $ctx = $listener.GetContext()
    } catch {
      break
    }

    $req = $ctx.Request
    $res = $ctx.Response

    try {
      $urlPath = $req.Url.AbsolutePath

      # === REVERSE PROXY ĐA LUỒNG CHO SERVICE E5 (/api/e5/* -> http://127.0.0.1:8090/*) ===
      if ($urlPath -eq "/api/e5" -or $urlPath.StartsWith("/api/e5/")) {
        $psProxy = [powershell]::Create()
        $psProxy.RunspacePool = $proxyPool
        [void]$psProxy.AddScript($e5ProxyScriptBlock).AddArgument($ctx).AddArgument($urlPath)
        $arProxy = $psProxy.BeginInvoke()
        $activeBgJobs.Add([pscustomobject]@{ PS = $psProxy; AsyncResult = $arProxy })
        continue
      }

      # === API LƯU TRỮ CSDL THẬT RA FILE database/vlu_career_db.json ===
      if ($urlPath -eq "/api/state") {
        $res.ContentType = "application/json; charset=utf-8"
        $res.Headers.Add("Cache-Control", "no-cache")

        if ($req.HttpMethod -eq "GET") {
          if (Test-Path $dbFile -PathType Leaf) {
            $dbText = [System.IO.File]::ReadAllText($dbFile, [System.Text.Encoding]::UTF8)
            $bytes = $utf8NoBom.GetBytes((Join-GeminiSecret $dbText))
            $res.StatusCode = 200
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          } else {
            $emptyBytes = $utf8NoBom.GetBytes('{"exists":false}')
            $res.StatusCode = 200
            $res.ContentLength64 = $emptyBytes.Length
            $res.OutputStream.Write($emptyBytes, 0, $emptyBytes.Length)
          }
          $res.Close()
          continue
        }

        if ($req.HttpMethod -eq "POST") {
          $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
          $body = $reader.ReadToEnd()
          $reader.Close()
          if (-not (Test-Path $dbDir)) {
            New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
          }
          $body = Split-GeminiSecret $body
          $body = Strip-SessionUserId $body
          [System.IO.File]::WriteAllText($dbFile, $body, $utf8NoBom)
          $skipCsv = ($req.Url.Query -match '(?:^|[?&])skipCsv=1(?:&|$)')
          $okBytes = $utf8NoBom.GetBytes('{"ok":true,"file":"database/vlu_career_db.json","csvSynced":true}')
          $res.StatusCode = 200
          $res.ContentLength64 = $okBytes.Length
          $res.OutputStream.Write($okBytes, 0, $okBytes.Length)
          $res.Close()

          # Đồng bộ 9 file CSV & báo E5 index lại hoàn toàn CHẠY NỀN (không chặn các request tiếp theo)
          if (-not $skipCsv) {
            $psCsv = [powershell]::Create()
            $psCsv.RunspacePool = $csvPool
            [void]$psCsv.AddScript($csvWorkerScriptBlock).AddArgument($body)
            $arCsv = $psCsv.BeginInvoke()
            $activeBgJobs.Add([pscustomobject]@{ PS = $psCsv; AsyncResult = $arCsv })
          }
          continue
        }

        if ($req.HttpMethod -eq "DELETE") {
          if (Test-Path $dbFile -PathType Leaf) {
            Remove-Item -Path $dbFile -Force -ErrorAction SilentlyContinue
          }
          $okBytes = $utf8NoBom.GetBytes('{"ok":true,"reset":true}')
          $res.StatusCode = 200
          $res.ContentLength64 = $okBytes.Length
          $res.OutputStream.Write($okBytes, 0, $okBytes.Length)
          $res.Close()
          continue
        }
      }

      $relPath = [System.Uri]::UnescapeDataString($urlPath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }

      # Security: keep strictly inside $Root
      $candidate = [System.IO.Path]::GetFullPath((Join-Path $fullRoot $relPath))

      if (-not $candidate.StartsWith($fullRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $res.StatusCode = 403
        $res.Close()
        continue
      }

      if (-not (Test-Path $candidate -PathType Leaf)) {
        # SPA fallback to index.html for client-side paths
        $candidate = Join-Path $fullRoot "index.html"
      }

      $ext = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
      $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
      $res.Headers.Add("Cache-Control", "no-cache")

      $bytes = [System.IO.File]::ReadAllBytes($candidate)
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      $res.Close()
    } catch {
      # Bo qua loi khi trinh duyet tu dong ngat ket noi giua chung
      try { $res.Abort() } catch {}
    }
  }
} finally {
  if ($listener) {
    try {
      if ($listener.IsListening) { $listener.Stop() }
    } catch {}
    try { $listener.Close() } catch {}
  }
  if ($proxyPool) { try { $proxyPool.Close(); $proxyPool.Dispose() } catch {} }
  if ($csvPool) { try { $csvPool.Close(); $csvPool.Dispose() } catch {} }
}
