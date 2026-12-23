@echo off
cd /d "%~dp0"
start "2026 wrapped dev server" cmd /k "npm run dev"
powershell -NoProfile -Command "$ready = $false; for ($i = 0; $i -lt 30 -and -not $ready; $i++) { try { Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3000' -TimeoutSec 1 | Out-Null; $ready = $true } catch { Start-Sleep -Seconds 1 } }; if ($ready) { Start-Process 'http://localhost:3000' } else { Write-Host 'The server did not start. Check the dev server window for an error.'; Read-Host 'Press Enter to close' }"
