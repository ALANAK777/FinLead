# Test Supabase Keep-Alive Ping - Finmate
# Run this script to verify the ping works before pushing to GitHub

Write-Host "`n🧪 Testing Finmate Supabase Keep-Alive Ping" -ForegroundColor Cyan
Write-Host "==========================================`n" -ForegroundColor Cyan

# Set environment variables
$env:EXPO_PUBLIC_SUPABASE_URL = 'https://cipzicduwvafplhlpprr.supabase.co'
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNpcHppY2R1d3ZhZnBsaGxwcHJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM2ODA5ODMsImV4cCI6MjA2OTI1Njk4M30.1bwFkOcb-L1GkQdAyh-dEG_o-qg2WPSvEPOdk3XLeuY'

Write-Host "📋 Configuration:" -ForegroundColor Yellow
Write-Host "  Supabase URL: $env:EXPO_PUBLIC_SUPABASE_URL" -ForegroundColor White
Write-Host "  Anon Key: $(($env:EXPO_PUBLIC_SUPABASE_ANON_KEY).Substring(0, 30))...`n" -ForegroundColor White

Write-Host "🚀 Running ping script...`n" -ForegroundColor Green

# Run the ping script
node database/simple-ping.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ SUCCESS! Ping test completed successfully" -ForegroundColor Green
    Write-Host "`n📝 Next Steps:" -ForegroundColor Cyan
    Write-Host "  1. Review the output above" -ForegroundColor White
    Write-Host "  2. If successful, push to GitHub:" -ForegroundColor White
    Write-Host "     git add .github/workflows/supabase-keep-alive.yml database/simple-ping.js" -ForegroundColor Yellow
    Write-Host "     git commit -m 'Add Supabase keep-alive automation'" -ForegroundColor Yellow
    Write-Host "     git push origin main" -ForegroundColor Yellow
    Write-Host "  3. Check GitHub Actions tab to verify workflow is scheduled`n" -ForegroundColor White
} else {
    Write-Host "`n❌ FAILED! Ping test encountered an error" -ForegroundColor Red
    Write-Host "`n🐛 Troubleshooting:" -ForegroundColor Yellow
    Write-Host "  1. Check if Node.js is installed: node --version" -ForegroundColor White
    Write-Host "  2. Verify Supabase URL is correct" -ForegroundColor White
    Write-Host "  3. Check internet connection" -ForegroundColor White
    Write-Host "  4. Review error messages above`n" -ForegroundColor White
}

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
