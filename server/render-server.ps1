<#
  점검결과서 Word 쪽 배치 서버 (사내 시범 운영용)

  - 사내 Windows PC 한 대에서 실행합니다. 필요한 것: Microsoft Word, Windows PowerShell 5.1 (Windows 기본 포함)
  - 브라우저의 검수 프로그램이 원본·수정본 .docx 를 보내면, Word로 열어 쪽을 나눈 뒤
    문서 안의 숨은 책갈피(_KTQA_n)마다 몇 쪽에서 시작하는지 돌려줍니다. 파일은 처리 후 바로 지웁니다.
  - http://<이 PC 주소>:8765/ 로 접속하면 검수 프로그램 화면도 이 서버에서 바로 열립니다.

  실행: 서버시작.bat (처음 한 번은 설치_관리자로실행.bat 를 관리자 권한으로)
#>
param(
  [int]$Port = 8765,
  [string]$AppFile = (Join-Path $PSScriptRoot '..\dist\결과서_자동검수.html'),
  [int]$MaxMB = 400,
  [int]$IdleMinutes = 3   # 이 시간 동안 요청이 없으면 Word를 끔 (서버 PC에서 사람이 Word를 써도 겹치지 않게)
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$utf8 = New-Object System.Text.UTF8Encoding($false)
$tmpDir = Join-Path $env:TEMP 'ktqa-render'
New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null
# 학습 데이터(승인한 수정안·끈 항목)와 사용 기록(파일 내용·고객사명 없음)을 두는 곳
$dataDir = Join-Path $PSScriptRoot 'data'
$logFile = Join-Path $dataDir 'usage.jsonl'
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

function Log($msg) { Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $msg) }

# ── Word ──
# 서버 PC에서 사람이 Word를 같이 써도 되도록:
#  - Word는 요청이 있을 때만 켜고, $IdleMinutes 분 동안 요청이 없으면 끕니다.
#  - 끌 때 사람이 연 문서가 이 Word에 들어와 있으면 끄지 않고 화면에 보이게 넘겨줍니다 (저장 안 된 작업이 사라지지 않게).
#  - 서버가 연 문서만 닫습니다.
$script:word = $null
$script:lastUse = Get-Date
function Release-Word {
  if ($script:word -eq $null) { return }
  try {
    if ($script:word.Documents.Count -gt 0) {
      $script:word.Visible = $true
      Log '사람이 연 문서가 서버용 Word 안에 있어, 그 Word는 끄지 않고 화면에 보이게 넘겼습니다'
    } else {
      $script:word.Quit(0)
      Log 'Word를 껐습니다 (요청 없음)'
    }
  } catch {}
  try { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($script:word) } catch {}
  $script:word = $null
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
}
function Get-Word {
  if ($script:word -ne $null) {
    try { $null = $script:word.Version; return $script:word } catch { Log 'Word 연결이 끊어져 다시 실행합니다'; $script:word = $null }
  }
  $w = New-Object -ComObject Word.Application
  $w.Visible = $false
  $w.DisplayAlerts = 0            # wdAlertsNone
  try { $w.Options.UpdateFieldsAtPrint = $false } catch {}
  try { $w.Options.CheckGrammarAsYouType = $false; $w.Options.CheckSpellingAsYouType = $false } catch {}
  try { $w.AutomationSecurity = 3 } catch {}   # msoAutomationSecurityForceDisable (매크로 실행 안 함)
  $script:word = $w
  Log ("Word {0} 준비됨" -f $w.Version)
  return $w
}

function Get-Pages([string]$path) {
  $w = Get-Word
  $doc = $null
  $t0 = Get-Date
  try {
    # Open(FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, PasswordDocument, PasswordTemplate, Revert, WritePassword×2, Format, Encoding, Visible)
    $M = [Type]::Missing
    $doc = $w.Documents.Open($path, $false, $true, $false, $M, $M, $false, $M, $M, $M, $M, $false)
    $doc.Repaginate()
    $pages = $doc.ComputeStatistics(2)   # wdStatisticPages
    $doc.Bookmarks.ShowHidden = $true
    $marks = @{}
    foreach ($bm in $doc.Bookmarks) {
      $n = $bm.Name
      if ($n.StartsWith('_KTQA_')) {
        $r = $bm.Range
        # 1 = wdActiveEndAdjustedPageNumber (바닥글에 찍히는 쪽), 3 = wdActiveEndPageNumber (실제 몇 번째 쪽)
        $marks[$n] = @([int]$r.Information(1), [int]$r.Information(3))
      }
    }
    $ms = [int]((Get-Date) - $t0).TotalMilliseconds
    return @{ ok = $true; pages = $pages; marks = $marks; ms = $ms; word = $w.Version }
  } finally {
    if ($doc -ne $null) { try { $doc.Close(0) } catch {}; [void][Runtime.InteropServices.Marshal]::ReleaseComObject($doc) }
    $script:lastUse = Get-Date
    # 처리하는 사이 사람이 연 문서가 이 Word로 들어왔으면 넘겨주고, 다음 요청은 새 Word로
    try { if ($script:word -ne $null -and $script:word.Documents.Count -gt 0) { Release-Word } } catch {}
  }
}

# ── HTTP ──
function Send($ctx, [int]$code, [string]$type, [byte[]]$bytes) {
  $res = $ctx.Response
  $res.StatusCode = $code
  $res.ContentType = $type
  $res.Headers.Add('Access-Control-Allow-Origin', '*')
  $res.Headers.Add('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
  $res.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
  $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
  $res.Headers.Add('Cache-Control', 'no-store')
  if ($bytes -ne $null) { $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length) }
  $res.OutputStream.Close()
}
function ReadBodyText($req) { $sr = New-Object IO.StreamReader($req.InputStream, $utf8); try { return $sr.ReadToEnd() } finally { $sr.Close() } }
function SendRawJson($ctx, [string]$text) { Send $ctx 200 'application/json; charset=utf-8' ($utf8.GetBytes($text)) }
function SendJson($ctx, [int]$code, $obj) { Send $ctx $code 'application/json; charset=utf-8' ($utf8.GetBytes(($obj | ConvertTo-Json -Depth 5 -Compress))) }

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$Port/")
try { $listener.Start() }
catch {
  Log "다른 PC에서 접속받으려면 설치_관리자로실행.bat 를 먼저 관리자 권한으로 실행하세요. 지금은 이 PC(localhost)에서만 받습니다."
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()
}
$null = Get-Word   # 시작할 때 Word가 되는지 확인
Release-Word
$ips = @()
try { $ips = @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | ForEach-Object { $_.IPAddress }) } catch {}
Log "Word 쪽 배치 서버 시작: 포트 $Port"
foreach ($ip in $ips) { Log "  접속 주소: http://${ip}:$Port/" }
Log '끝내려면 이 창을 닫으세요.'

try {
  while ($listener.IsListening) {
    # 요청을 기다리는 동안 $IdleMinutes 분 넘게 한가하면 Word를 끔
    $ar = $listener.BeginGetContext($null, $null)
    while (-not $ar.AsyncWaitHandle.WaitOne(15000)) {
      if ($script:word -ne $null -and ((Get-Date) - $script:lastUse).TotalMinutes -ge $IdleMinutes) { Release-Word }
    }
    $ctx = $listener.EndGetContext($ar)
    $req = $ctx.Request
    $path = $req.Url.AbsolutePath
    try {
      if ($req.HttpMethod -eq 'OPTIONS') { Send $ctx 204 'text/plain' $null; continue }
      if ($req.HttpMethod -eq 'GET' -and $path -eq '/api/health') {
        $w = Get-Word; $script:lastUse = Get-Date
        SendJson $ctx 200 @{ ok = $true; word = $w.Version; server = 'ktqa-render 2' }
        continue
      }
      if ($req.HttpMethod -eq 'GET' -and ($path -eq '/' -or $path -like '/index*')) {
        if (Test-Path $AppFile) { Send $ctx 200 'text/html; charset=utf-8' ([IO.File]::ReadAllBytes($AppFile)) }
        else { Send $ctx 404 'text/plain; charset=utf-8' ($utf8.GetBytes('검수 프로그램 파일이 없습니다: ' + $AppFile)) }
        continue
      }
      if ($req.HttpMethod -eq 'POST' -and $path -eq '/api/pages') {
        if ($req.ContentLength64 -gt ($MaxMB * 1MB)) { SendJson $ctx 413 @{ ok = $false; error = "파일이 너무 큽니다 (최대 $MaxMB MB)" }; continue }
        $file = Join-Path $tmpDir ([Guid]::NewGuid().ToString() + '.docx')
        try {
          $fs = [IO.File]::Create($file)
          try { $req.InputStream.CopyTo($fs) } finally { $fs.Close() }
          $mb = [math]::Round((Get-Item $file).Length / 1MB, 1)
          $r = Get-Pages $file
          Log ("쪽 계산: {0} MB, {1}쪽, 표시 {2}곳, {3:N1}초 ({4})" -f $mb, $r.pages, $r.marks.Count, ($r.ms / 1000), $req.RemoteEndPoint.Address)
          SendJson $ctx 200 $r
        } finally { Remove-Item -Force -ErrorAction SilentlyContinue $file }
        continue
      }
      # 학습 데이터: GET/PUT /api/data/learned (검수 화면이 읽고, 합쳐서 다시 저장)
      if ($path.StartsWith('/api/data/') -or $path -eq '/api/log') { New-Item -ItemType Directory -Force -Path $dataDir | Out-Null }
      if ($path -match '^/api/data/([a-z0-9_-]{1,40})$') {
        $f = Join-Path $dataDir ($Matches[1] + '.json')
        if ($req.HttpMethod -eq 'GET') {
          if (Test-Path $f) { SendRawJson $ctx ([IO.File]::ReadAllText($f, $utf8)) } else { SendRawJson $ctx '{}' }
          continue
        }
        if ($req.HttpMethod -eq 'PUT') {
          if ($req.ContentLength64 -gt 5MB) { SendJson $ctx 413 @{ ok = $false; error = 'too large' }; continue }
          $text = ReadBodyText $req
          $null = $text | ConvertFrom-Json   # JSON이 아니면 오류
          if (Test-Path $f) { Copy-Item -Force $f ($f + '.bak') }
          [IO.File]::WriteAllText($f, $text, $utf8)
          Log ("학습 데이터 저장: {0} ({1} KB, {2})" -f $Matches[1], [math]::Round($text.Length / 1KB, 1), $req.RemoteEndPoint.Address)
          SendJson $ctx 200 @{ ok = $true }
          continue
        }
      }
      # 사용 기록: POST /api/log (한 건), GET /api/log (전체)
      if ($path -eq '/api/log') {
        if ($req.HttpMethod -eq 'POST') {
          if ($req.ContentLength64 -gt 256KB) { SendJson $ctx 413 @{ ok = $false; error = 'too large' }; continue }
          $text = (ReadBodyText $req) -replace "[\r\n]+", ' '
          $null = $text | ConvertFrom-Json
          [IO.File]::AppendAllText($logFile, $text + "`n", $utf8)
          SendJson $ctx 200 @{ ok = $true }
          continue
        }
        if ($req.HttpMethod -eq 'GET') {
          $lines = @()
          if (Test-Path $logFile) { $lines = @([IO.File]::ReadAllLines($logFile, $utf8) | Where-Object { $_.Trim() -ne '' }) }
          SendRawJson $ctx ('[' + ($lines -join ',') + ']')
          continue
        }
      }
      SendJson $ctx 404 @{ ok = $false; error = 'not found' }
    } catch {
      Log ("오류: " + $_.Exception.Message)
      try { SendJson $ctx 500 @{ ok = $false; error = $_.Exception.Message } } catch {}
    }
  }
} finally {
  $listener.Stop()
  Release-Word
}
