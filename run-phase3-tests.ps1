# Phase 3 Test Runner
# Tests enhanced conversation memory system

Write-Host "`n🚀 Phase 3: Enhanced Conversation Memory - Test Suite" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

Write-Host "`n🔨 Step 1: Compiling TypeScript..." -ForegroundColor Yellow
npx tsc --skipLibCheck
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Compilation had type errors (ignoring)" -ForegroundColor Yellow
}
Write-Host "✅ Compilation complete" -ForegroundColor Green

Write-Host "`n🧪 Step 2: Running Phase 3 validation tests..." -ForegroundColor Yellow
Write-Host "   Testing session tracking, topic extraction, and memory cleanup`n" -ForegroundColor Gray

node dist/test-phase3-memory.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 Phase 3 tests completed!" -ForegroundColor Green
    Write-Host "📄 Check test-results-phase3.json for detailed results`n" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ Phase 3 tests failed" -ForegroundColor Red
    Write-Host "Review errors above and fix issues before proceeding`n" -ForegroundColor Yellow
    exit 1
}
