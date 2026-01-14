# GitHub Actions Deployment to Google Cloud Run

This guide will help you deploy the solyrix-backend application to Google Cloud Run using GitHub Actions with cost-optimized settings.

## 🚀 Quick Start

Once set up, deployment is automatic:
1. Push code to `main` branch
2. GitHub Actions builds and deploys automatically
3. Your app is live on Cloud Run!

## Prerequisites

1. **Google Cloud Account**: Sign up at [cloud.google.com](https://cloud.google.com)
2. **GitHub Repository**: Your code should be in a GitHub repository
3. **gcloud CLI** (for initial setup): Install from [cloud.google.com/sdk/docs/install](https://cloud.google.com/sdk/docs/install)

## Initial Setup (One-Time)

### Step 1: Create Google Cloud Project

```bash
# Login to gcloud
gcloud auth login

# Create a new project (or use existing)
gcloud projects create YOUR_PROJECT_ID --name="Solyrix Backend"

# Set as active project
gcloud config set project YOUR_PROJECT_ID

# Enable billing (required for Cloud Run)
# Visit: https://console.cloud.google.com/billing
```

### Step 2: Enable Required APIs

```bash
# Enable Cloud Run API
gcloud services enable run.googleapis.com

# Enable Container Registry API
gcloud services enable containerregistry.googleapis.com

# Enable IAM API (for service account)
gcloud services enable iam.googleapis.com
```

### Step 3: Set Up Authentication

You have two options: **Workload Identity Federation** (recommended, more secure) or **Service Account Key** (simpler).

#### Option A: Workload Identity Federation (Recommended)

This is more secure as it doesn't require storing long-lived credentials.

```bash
# Set variables
export PROJECT_ID="YOUR_PROJECT_ID"
export GITHUB_REPO="YOUR_GITHUB_USERNAME/YOUR_REPO_NAME"
export SERVICE_ACCOUNT_NAME="github-actions-deployer"

# Create service account
gcloud iam service-accounts create $SERVICE_ACCOUNT_NAME \
  --display-name="GitHub Actions Deployer"

# Grant necessary permissions
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"

# Create Workload Identity Pool
gcloud iam workload-identity-pools create "github-pool" \
  --location="global" \
  --display-name="GitHub Actions Pool"

# Create Workload Identity Provider
gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --display-name="GitHub Provider" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository" \
  --issuer-uri="https://token.actions.githubusercontent.com"

# Allow GitHub repo to impersonate service account
gcloud iam service-accounts add-iam-policy-binding \
  "${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')/locations/global/workloadIdentityPools/github-pool/attribute.repository/${GITHUB_REPO}"

# Get the Workload Identity Provider resource name (you'll need this for GitHub Secrets)
gcloud iam workload-identity-pools providers describe "github-provider" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --format="value(name)"
```

#### Option B: Service Account Key (Simpler but Less Secure)

```bash
# Set variables
export PROJECT_ID="YOUR_PROJECT_ID"
export SERVICE_ACCOUNT_NAME="github-actions-deployer"

# Create service account
gcloud iam service-accounts create $SERVICE_ACCOUNT_NAME \
  --display-name="GitHub Actions Deployer"

# Grant necessary permissions
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"

# Create and download key
gcloud iam service-accounts keys create key.json \
  --iam-account="${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

# IMPORTANT: Save the content of key.json - you'll add it to GitHub Secrets
cat key.json
```

### Step 4: Configure GitHub Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions → New repository secret

#### For Option A (Workload Identity Federation):

Add these secrets:
- **`GCP_PROJECT_ID`**: Your Google Cloud project ID (e.g., `my-project-123`)
- **`WIF_PROVIDER`**: The full Workload Identity Provider resource name from Step 3
  - Format: `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-pool/providers/github-provider`
- **`WIF_SERVICE_ACCOUNT`**: Your service account email
  - Format: `github-actions-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com`

#### For Option B (Service Account Key):

Add these secrets:
- **`GCP_PROJECT_ID`**: Your Google Cloud project ID
- **`GCP_SA_KEY`**: The entire content of `key.json` file

Also, you need to modify `.github/workflows/deploy.yml`:
- Comment out the `workload_identity_provider` and `service_account` lines
- Uncomment the `credentials_json` line

### Step 5: Add Environment Variables (Optional)

If your app needs environment variables, add them as GitHub Secrets:
- Go to Settings → Secrets and variables → Actions
- Add secrets like `LIVEKIT_API_KEY`, `DATABASE_URL`, etc.

Then update the workflow file to pass them:
```yaml
--set-env-vars "NODE_ENV=production,API_KEY=${{ secrets.API_KEY }}"
```

## How It Works

1. **Trigger**: When you push to `main` branch or manually trigger workflow
2. **Build**: GitHub Actions builds your Docker image
3. **Push**: Image is pushed to Google Container Registry
4. **Deploy**: Cloud Run deploys with cost-optimized settings:
   - 512MB RAM (minimum tier)
   - 1 vCPU
   - 0 min instances (scales to zero - **FREE when idle!**)
   - 10 max instances
   - CPU throttling (billed only during requests)

## Deployment

### Automatic Deployment

Just push to main:
```bash
git add .
git commit -m "Deploy to Cloud Run"
git push origin main
```

GitHub Actions will automatically build and deploy!

### Manual Deployment

Go to your GitHub repository:
1. Click "Actions" tab
2. Select "Deploy to Cloud Run" workflow
3. Click "Run workflow"
4. Select branch and click "Run workflow"

## Monitoring

### View Deployment Logs

1. Go to your GitHub repository
2. Click "Actions" tab
3. Click on the latest workflow run
4. Expand the deployment steps to see logs

### View Cloud Run Service

```bash
# Get service URL
gcloud run services describe solyrix-backend \
  --region us-central1 \
  --format 'value(status.url)'

# View logs
gcloud run services logs read solyrix-backend \
  --region us-central1 \
  --limit 50

# Stream logs
gcloud run services logs tail solyrix-backend \
  --region us-central1
```

Or visit [Google Cloud Console](https://console.cloud.google.com/run) to see your service.

## Cost Optimization

### Features That Save Money:

✅ **Scale to Zero**: `--min-instances 0` = $0 when idle  
✅ **CPU Throttling**: CPU billed only during requests  
✅ **Minimal Resources**: 512MB RAM, 1 vCPU  
✅ **High Concurrency**: 80 requests per instance  
✅ **Cheapest Region**: us-central1  

### Estimated Monthly Cost:

- **0-10K requests/month**: **FREE** (within free tier)
- **100K requests/month**: **~$1-2**
- **1M requests/month**: **~$10-15**

### Free Tier Includes:
- 2 million requests/month
- 360,000 GB-seconds of memory
- 180,000 vCPU-seconds
- 1 GB network egress from North America

## Advanced Configuration

### Adding Secrets Management

Use Google Secret Manager for sensitive data:

```bash
# Create a secret
echo -n "your-api-key" | gcloud secrets create API_KEY --data-file=-

# Grant access to your service account
gcloud secrets add-iam-policy-binding API_KEY \
  --member="serviceAccount:github-actions-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

Update workflow to use secrets:
```yaml
--set-secrets "API_KEY=API_KEY:latest"
```

### Custom Domain

```bash
# Map custom domain
gcloud run domain-mappings create \
  --service solyrix-backend \
  --domain your-domain.com \
  --region us-central1
```

### Require Authentication

Remove `--allow-unauthenticated` from the workflow and add:
```yaml
--no-allow-unauthenticated
```

### Multiple Environments

Create separate workflows for staging and production:
- `.github/workflows/deploy-staging.yml` (deploys from `develop` branch)
- `.github/workflows/deploy-production.yml` (deploys from `main` branch)

## Troubleshooting

### Build Fails

- Check GitHub Actions logs for error messages
- Ensure Dockerfile is correct
- Verify all dependencies are in package.json

### Authentication Fails

- Verify GitHub Secrets are correct
- Check service account has proper permissions
- For WIF: Ensure repository name matches exactly

### Service Won't Start

- Check Cloud Run logs: `gcloud run services logs read solyrix-backend --region us-central1`
- Verify PORT environment variable is used in app.js (it is)
- Check memory limits aren't too low

### Deployment Timeout

- Increase `--timeout` value in workflow
- Check if container builds successfully locally

## Security Best Practices

1. ✅ Use Workload Identity Federation (not service account keys)
2. ✅ Store secrets in Google Secret Manager
3. ✅ Never commit `.env` files
4. ✅ Use least-privilege IAM roles
5. ✅ Enable VPC if needed for private resources
6. ✅ Use HTTPS only (enabled by default)

## Cleanup

To delete the service:
```bash
gcloud run services delete solyrix-backend --region us-central1
```

## Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Cloud Run Pricing](https://cloud.google.com/run/pricing)
- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation)
- [Google Cloud Console](https://console.cloud.google.com)

## Need Help?

- Check [GitHub Actions Logs](../../actions)
- View [Cloud Run Logs](https://console.cloud.google.com/run)
- [Stack Overflow - google-cloud-run](https://stackoverflow.com/questions/tagged/google-cloud-run)
