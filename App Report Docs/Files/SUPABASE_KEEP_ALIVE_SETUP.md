# Supabase Keep-Alive Setup for Finmate

## 🎯 Purpose
Automatically ping the Finmate Supabase database every 6 hours to prevent it from pausing due to inactivity on the free tier.

## 📁 Files Created

### 1. GitHub Actions Workflow
**Location:** `.github/workflows/supabase-keep-alive.yml`
- **Schedule:** Runs every 6 hours (00:00, 06:00, 12:00, 18:00 UTC)
- **Manual Trigger:** Can be triggered manually via GitHub Actions UI
- **Credentials:** Hardcoded in the workflow file

### 2. Ping Script
**Location:** `database/simple-ping.js`
- Pings Supabase health endpoint
- Falls back to REST API if health check fails
- Provides detailed logging

## 🔧 Configuration

### Hardcoded Credentials (Already Set)
```yaml
EXPO_PUBLIC_SUPABASE_URL: 'https://cipzicduwvafplhlpprr.supabase.co'
EXPO_PUBLIC_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
```

These are hardcoded directly in the workflow file, so no GitHub Secrets setup is required.

## 🚀 How to Enable

### Step 1: Push to GitHub
```powershell
cd "D:\Ai-Projects\Project-Finmate\finmate-7\Finmate"
git add .github/workflows/supabase-keep-alive.yml
git add database/simple-ping.js
git commit -m "Add GitHub Actions workflow for Supabase keep-alive"
git push origin main
```

### Step 2: Verify Workflow
1. Go to your GitHub repository
2. Click on **"Actions"** tab
3. You should see **"Supabase Keep Alive - Finmate"** workflow listed
4. Click on it to see the schedule and status

### Step 3: Test Manually (Optional)
1. In the Actions tab, select the workflow
2. Click **"Run workflow"** dropdown
3. Click the **"Run workflow"** button
4. Wait a few seconds and refresh to see the run
5. Click on the run to see detailed logs

## 🧪 Local Testing

Before pushing to GitHub, you can test the ping script locally:

### Test Command
```powershell
cd "D:\Ai-Projects\Project-Finmate\finmate-7\Finmate"

# Set environment variables
$env:EXPO_PUBLIC_SUPABASE_URL = 'https://cipzicduwvafplhlpprr.supabase.co'
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNpcHppY2R1d3ZhZnBsaGxwcHJyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM2ODA5ODMsImV4cCI6MjA2OTI1Njk4M30.1bwFkOcb-L1GkQdAyh-dEG_o-qg2WPSvEPOdk3XLeuY'

# Run the ping script
node database/simple-ping.js
```

### Expected Output
```
🚀 Starting Finmate Supabase Keep-Alive Ping...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏓 Finmate: Simple ping to cipzicduwvafplhlpprr.supabase.co
⏰ Time: 2025-10-15T...
✅ Health check response: 200
💚 Database is active and healthy
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎉 Ping completed successfully
💾 Database will remain active
```

## 📅 Schedule Details

The workflow runs automatically:
- **Frequency:** Every 6 hours
- **Times (UTC):**
  - 00:00 (12:00 AM)
  - 06:00 (6:00 AM)
  - 12:00 (12:00 PM)
  - 18:00 (6:00 PM)

**Why 6 hours?**
- Supabase free tier pauses after 7 days of inactivity
- Running every 6 hours ensures database stays active
- Balances between keeping database alive and not overusing GitHub Actions

## ✅ Benefits

1. **Prevents Database Pausing**: Keeps your Supabase database active 24/7
2. **Zero Maintenance**: Runs automatically without manual intervention
3. **No User Impact**: Runs in background, users never notice
4. **Cost-Free**: Uses GitHub Actions free tier (2000 minutes/month)
5. **Monitoring**: GitHub Actions provides logs and notifications

## 🔍 Monitoring

### Check Workflow Status
1. Go to GitHub → Actions tab
2. View recent workflow runs
3. Green checkmark ✅ = Success
4. Red X ❌ = Failure (check logs)

### View Logs
1. Click on any workflow run
2. Click on "keep-alive" job
3. Expand steps to see detailed logs
4. Look for "Ping Supabase Database" step

## 🐛 Troubleshooting

### Workflow Not Running
**Possible Causes:**
- GitHub Actions not enabled in repository settings
- Invalid cron syntax (unlikely, already tested)
- Repository needs to be public or have Actions enabled

**Solution:**
1. Go to repository Settings → Actions → General
2. Ensure "Allow all actions and reusable workflows" is selected
3. Save changes

### Ping Script Fails
**Possible Causes:**
- Invalid Supabase credentials
- Supabase service is down
- Network issues

**Solution:**
1. Check workflow logs for error messages
2. Verify credentials are correct
3. Test locally using the test command above
4. Check Supabase status: https://status.supabase.com/

### Environment Variables Not Set
**Error Message:**
```
❌ Missing environment variables
```

**Solution:**
The variables are hardcoded in the workflow, so this shouldn't happen. If it does:
1. Check the workflow file has the env section
2. Ensure no typos in variable names
3. Verify the workflow file is in the correct location

## 🔐 Security Notes

### Hardcoded Credentials
- **Anon Key**: Safe to expose publicly (read-only, limited access)
- **URL**: Public endpoint, safe to share
- **No Secrets**: Service role key is NOT included (more secure)

### Best Practices
- ✅ Using anon key (read-only access)
- ✅ No service role key exposed
- ✅ Credentials in public repo are acceptable for anon keys
- ⚠️  Never commit service role keys

## 📊 Resource Usage

### GitHub Actions
- **Minutes per run:** ~1-2 minutes
- **Runs per day:** 4 runs
- **Monthly usage:** ~240 minutes
- **Free tier limit:** 2000 minutes/month
- **Usage:** ~12% of free tier

### Supabase
- **Requests:** 4 per day (120 per month)
- **Impact:** Negligible (well within free tier limits)
- **Bandwidth:** <1KB per request

## 🎉 Comparison with SeaFood App

Both apps now have identical keep-alive setups:

| Feature | SeaFood App | Finmate App |
|---------|-------------|-------------|
| **Workflow File** | ✅ Yes | ✅ Yes |
| **Ping Script** | ✅ Yes | ✅ Yes |
| **Schedule** | Every 6 hours | Every 6 hours |
| **Credentials** | GitHub Variables | Hardcoded |
| **Manual Trigger** | ✅ Yes | ✅ Yes |

**Difference:** Finmate uses hardcoded credentials for simplicity, while SeaFood uses GitHub Variables.

## 📝 Next Steps

1. **Test Locally** (Optional but recommended)
   ```powershell
   node database/simple-ping.js
   ```

2. **Push to GitHub**
   ```powershell
   git add .github/workflows/supabase-keep-alive.yml database/simple-ping.js
   git commit -m "Add Supabase keep-alive automation"
   git push origin main
   ```

3. **Verify on GitHub**
   - Check Actions tab
   - Run workflow manually to test
   - Monitor first automated run

4. **Done!**
   - Your database will stay alive automatically
   - No further action required

## 🆘 Support

If you encounter any issues:
1. Check GitHub Actions logs
2. Test locally with the test command
3. Verify Supabase is operational
4. Review troubleshooting section above

---

**Status:** ✅ Ready to Deploy
**Last Updated:** October 15, 2025
