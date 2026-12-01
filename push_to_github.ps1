param(
    [Parameter(Mandatory=$true)]
    [string]$RepoUrl
)

$ErrorActionPreference = "Stop"

Write-Host "=== Chuan bi day VIETSCAM-LITE len GitHub ===" -ForegroundColor Cyan
Set-Location $PSScriptRoot

if (-not (Test-Path ".git")) {
    git init
}

git add .
git commit -m "feat: VIETSCAM-LITE Edge AI scam detection demo for MoMo TechDay"
git branch -M main

$existingOrigin = git remote get-url origin 2>$null
if ($existingOrigin) {
    git remote set-url origin $RepoUrl
} else {
    git remote add origin $RepoUrl
}

Write-Host "Dang push len $RepoUrl ..." -ForegroundColor Yellow
git push -u origin main
Write-Host "Hoan tat! Bay gio ban co the ket noi repo nay voi Render.com hoac Railway.app de lay link online." -ForegroundColor Green
