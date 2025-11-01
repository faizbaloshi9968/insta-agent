# Phase 2 Test Runner
# Tests knowledge base intelligence upgrade

Write-Host "`n🚀 Phase 2: Knowledge Base Intelligence - Test Suite" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

Write-Host "`n🔨 Step 1: Compiling TypeScript..." -ForegroundColor Yellow
npx tsc --skipLibCheck
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Compilation had type errors (ignoring)" -ForegroundColor Yellow
}
Write-Host "✅ Compilation complete" -ForegroundColor Green

Write-Host "`n🧪 Step 2: Running Phase 2 validation tests..." -ForegroundColor Yellow
Write-Host "   Testing semantic search and KB intelligence`n" -ForegroundColor Gray

node dist/test-phase2-kb.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 Phase 2 tests completed!" -ForegroundColor Green
    Write-Host "📄 Check test-results-phase2.json for detailed results`n" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ Phase 2 tests failed" -ForegroundColor Red
    Write-Host "Review errors above and fix issues before proceeding`n" -ForegroundColor Yellow
    exit 1
}
