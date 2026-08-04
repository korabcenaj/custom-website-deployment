#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# trigger-gitea-pipeline.sh
# Triggers the Gitea Actions CI/CD pipeline for portfolio-site
# via the Gitea workflow dispatch API.
#
# Supports dev, main, and feature branches.
# Falls back to an empty git push if the API dispatch fails.
#
# Usage:
#   GITEA_TOKEN="your-token" ./trigger-gitea-pipeline.sh
#   GITEA_TOKEN="your-token" ./trigger-gitea-pipeline.sh --ref main
#   GITEA_TOKEN="your-token" ./trigger-gitea-pipeline.sh --ref dev
# ─────────────────────────────────────────────────────────────
set -euo pipefail

# ── Config ──────────────────────────────────────────────────
GITEA_HOST="${GITEA_HOST:-git.local.lan}"
GITEA_OWNER="${GITEA_OWNER:-git}"
GITEA_REPO="${GITEA_REPO:-portfolio-site}"
GITEA_TOKEN="${GITEA_TOKEN:-}"

# ── Parse arguments ─────────────────────────────────────────
REF="main"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --ref)
      REF="$2"
      shift 2
      ;;
    --ref=*)
      REF="${1#*=}"
      shift
      ;;
    dev|main)
      REF="$1"
      shift
      ;;
    *)
      echo "⚠️  Unknown argument: $1 (defaulting ref to 'main')" >&2
      shift
      ;;
  esac
done

# Validate ref
if [[ ! "${REF}" =~ ^(main|master|dev)$ ]]; then
  echo "⚠️  Ref '${REF}' is not a protected branch (main/dev)." >&2
  echo "   Triggering anyway — CI will build+push only, no deploy." >&2
fi

# ── Guard ───────────────────────────────────────────────────
if [[ -z "${GITEA_TOKEN}" ]]; then
  echo "❌ Set GITEA_TOKEN with a Gitea access token." >&2
  echo "   Create one at: https://${GITEA_HOST}/user/settings/applications" >&2
  exit 1
fi

# ── Self-signed cert handling ───────────────────────────────
# Gitea is self-hosted with a self-signed certificate.
# We disable SSL verification for both curl and git.
# Remove these if you configure a proper CA.
export GIT_SSL_NO_VERIFY=1
export GIT_HTTP_USER_AGENT="git/trigger-gitea-pipeline"

_curl() {
  curl -sSk "$@"
}

# ── Auth URLs ───────────────────────────────────────────────
# Embed the token into the remote URL so git commands are
# authenticated without prompting for username/password.
API_BASE="https://${GITEA_HOST}/api/v1"
GIT_REMOTE_AUTH="https://${GITEA_OWNER}:${GITEA_TOKEN}@${GITEA_HOST}/${GITEA_OWNER}/${GITEA_REPO}.git"
GIT_REMOTE_PUBLIC="https://${GITEA_HOST}/${GITEA_OWNER}/${GITEA_REPO}.git"

echo "🚀 Triggering CI/CD for ${GITEA_OWNER}/${GITEA_REPO} on ref: ${REF}"

# ── Git helper (authenticated, non-interactive) ─────────────
# All git commands use the auth URL and never prompt.
_git() {
  git -c "credential.helper=" -c "url.${GIT_REMOTE_AUTH}.insteadOf=${GIT_REMOTE_PUBLIC}" "$@"
}

# Set up the remote with the public URL (git will rewrite via
# insteadOf to the auth URL automatically).
_setup_remote() {
  if ! git remote get-url origin &>/dev/null; then
    echo "⚙️  Adding git remote origin → ${GIT_REMOTE_PUBLIC}"
    git remote add origin "${GIT_REMOTE_PUBLIC}"
  else
    CURRENT_URL=$(git remote get-url origin)
    # Accept the public URL or the SSH variant
    if [[ "${CURRENT_URL}" != "${GIT_REMOTE_PUBLIC}" ]] && \
       [[ "${CURRENT_URL}" != "${GIT_REMOTE_AUTH}" ]] && \
       [[ "${CURRENT_URL}" != "git@${GITEA_HOST}:${GITEA_OWNER}/${GITEA_REPO}.git" ]]; then
      echo "⚙️  Updating git remote origin → ${GIT_REMOTE_PUBLIC}"
      git remote set-url origin "${GIT_REMOTE_PUBLIC}"
    fi
  fi
}
_setup_remote

# ── Ensure the repo exists on Gitea ─────────────────────────
echo "📋 Checking repo existence..."
REPO_CHECK=$(_curl -o /dev/null -w "%{http_code}" \
  -H "Authorization: token ${GITEA_TOKEN}" \
  "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}")

if [[ "${REPO_CHECK}" == "404" ]]; then
  echo "🆕 Repo not found. Creating ${GITEA_OWNER}/${GITEA_REPO}..."
  _curl -sS \
    -X POST \
    -H "Authorization: token ${GITEA_TOKEN}" \
    -H "Content-Type: application/json" \
    "${API_BASE}/orgs/${GITEA_OWNER}/repos" \
    -d '{
      "name": "'"${GITEA_REPO}"'",
      "description": "Portfolio container — multi-environment CI/CD",
      "private": false,
      "default_branch": "main",
      "auto_init": true
    }' > /dev/null
  echo "✅ Repo created."
elif [[ "${REPO_CHECK}" == "200" ]]; then
  echo "✅ Repo exists."
else
  echo "⚠️  Repo check returned HTTP ${REPO_CHECK} — continuing anyway."
fi

# ── Ensure dev and main branches exist remotely ─────────────
# Uses the Gitea API for branch creation (fast, reliable, no
# git credential prompt).  Falls back to an authenticated git
# push only if the API method is unavailable.
_ensure_branch() {
  local branch="$1"
  local branch_check

  branch_check=$(_curl -o /dev/null -w "%{http_code}" \
    -H "Authorization: token ${GITEA_TOKEN}" \
    "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}/branches/${branch}")

  if [[ "${branch_check}" == "200" ]]; then
    echo "✅ Branch '${branch}' exists remotely."
    return 0
  fi

  echo "🌿 Branch '${branch}' not found remotely. Creating..."

  # ── Method 1: Gitea API branch creation ──────────────────
  # Determine the source branch — for 'dev' we branch off
  # 'main'; for 'main' it should already exist from auto_init.
  local source_branch="main"
  if [[ "${branch}" == "main" ]]; then
    # 'main' should exist from auto_init=true.  If the branches
    # API returned non-200 but the repo is new, Gitea may still
    # be initialising — try again after a short pause.
    sleep 2
    branch_check=$(_curl -o /dev/null -w "%{http_code}" \
      -H "Authorization: token ${GITEA_TOKEN}" \
      "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}/branches/main")
    if [[ "${branch_check}" == "200" ]]; then
      echo "   → 'main' became available after initialisation."
      return 0
    fi
    source_branch=""  # can't branch from itself
  fi

  if [[ -n "${source_branch}" ]]; then
    echo "   → Creating '${branch}' from '${source_branch}' via API..."
    local create_resp
    create_resp=$(_curl -o /dev/null -w "%{http_code}" \
      -X POST \
      -H "Authorization: token ${GITEA_TOKEN}" \
      -H "Content-Type: application/json" \
      "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}/branches" \
      -d '{"old_branch_name":"'"${source_branch}"'","new_branch_name":"'"${branch}"'"}')
    if [[ "${create_resp}" == "201" ]] || [[ "${create_resp}" == "200" ]]; then
      echo "   ✅ Branch '${branch}' created via API."
      return 0
    fi
    echo "   ⚠️  API branch creation returned HTTP ${create_resp}."
  fi

  # ── Method 2: Authenticated git push ─────────────────────
  echo "   → Falling back to authenticated git push..."

  # Make sure we have at least one commit to push
  if ! git rev-parse HEAD &>/dev/null; then
    echo "   → No commits yet — creating initial empty commit..."
    git add -A
    git commit -m "ci: initial commit for branch setup" || true
  fi

  # Create the branch locally and push with auth
  local current_branch
  current_branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "HEAD")

  # Stash any dirty working tree
  if ! git diff --quiet 2>/dev/null || ! git diff --cached --quiet 2>/dev/null; then
    git stash push -m "trigger-gitea-pipeline: auto-stash before branch '${branch}' creation"
  fi

  if git rev-parse --verify "${branch}" &>/dev/null; then
    git checkout "${branch}"
  else
    git checkout -b "${branch}"
  fi

  _git push -u origin "${branch}" && {
    echo "   ✅ Branch '${branch}' pushed."
    git checkout "${current_branch}"
    if git stash list 2>/dev/null | grep -q "auto-stash before branch"; then
      git stash pop || true
    fi
    return 0
  }

  echo "   ❌ Failed to create branch '${branch}'." >&2
  git checkout "${current_branch}" 2>/dev/null || true
  if git stash list 2>/dev/null | grep -q "auto-stash before branch"; then
    git stash pop || true
  fi
  return 1
}

echo "🌿 Ensuring protected branches exist..."
_ensure_branch "main" || true
_ensure_branch "dev"  || true

# ── Push local code to the repo (first-time seed) ───────────
echo "📤 Pushing local code to origin..."
if git rev-parse HEAD &>/dev/null; then
  _git push origin --all 2>/dev/null && echo "   ✅ All branches pushed." || {
    echo "   ⚠️  Push --all had issues — pushing current branch..."
    _git push origin HEAD:"${REF}" 2>/dev/null || \
      echo "   ⚠️  Could not push (repo may already be up-to-date)."
  }
  # Push tags if any
  _git push origin --tags 2>/dev/null || true
else
  echo "   ⚠️  No commits in this repo — nothing to push."
  echo "   → Add files and commit, then re-run this script."
fi

# ── Fetch workflow list ─────────────────────────────────────
echo "📋 Fetching workflow list..."
workflows_json=$(_curl -sS \
  -H "Authorization: token ${GITEA_TOKEN}" \
  "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}/actions/workflows")

# Find the ci-cd workflow ID
WORKFLOW_ID=$(echo "${workflows_json}" | python3 -c "
import json, sys
data = json.load(sys.stdin)
wf = next((w for w in data.get('workflows', []) if 'Portfolio CI/CD' in w.get('name','')), None)
if wf:
    print(wf['id'])
else:
    # Try any workflow
    if data.get('workflows'):
        print(data['workflows'][0]['id'])
    else:
        print('')
" 2>/dev/null)

if [[ -z "${WORKFLOW_ID}" ]]; then
  echo "⚠️  Could not find workflow ID. Trying alternative method..."

  # Alternative: push an empty commit to trigger the pipeline
  echo "🔄 Creating empty trigger commit on ref: ${REF}..."
  _git fetch origin

  # Ensure we're on the right branch locally
  if ! git rev-parse --verify "${REF}" &>/dev/null; then
    git checkout -b "${REF}" "origin/${REF}" 2>/dev/null || {
      echo "   → Branch '${REF}' doesn't exist locally or remotely."
      echo "   → Creating from current HEAD..."
      git checkout -b "${REF}"
    }
  else
    git checkout "${REF}"
  fi

  _git pull origin "${REF}" 2>/dev/null || true
  git commit --allow-empty -m "ci: manual trigger [skip ci]"
  _git push origin "${REF}"
  echo "✅ Push triggered. Gitea Actions should pick it up."
  exit 0
fi

# ── Dispatch the workflow ───────────────────────────────────
echo "🎯 Triggering workflow ID: ${WORKFLOW_ID} on ref: ${REF}"

dispatch_payload='{"ref":"'"${REF}"'"}'

http_status=$(_curl -o /dev/null -w "%{http_code}" \
  -X POST \
  -H "Authorization: token ${GITEA_TOKEN}" \
  -H "Content-Type: application/json" \
  "${API_BASE}/repos/${GITEA_OWNER}/${GITEA_REPO}/actions/workflows/${WORKFLOW_ID}/dispatches" \
  -d "${dispatch_payload}")

if [[ "${http_status}" == "204" ]] || [[ "${http_status}" == "200" ]]; then
  echo "✅ Pipeline triggered successfully!"
  echo "🔗 View at: https://${GITEA_HOST}/${GITEA_OWNER}/${GITEA_REPO}/actions"
else
  echo "❌ Trigger failed. HTTP status: ${http_status}" >&2
  echo "   Falling back to empty-commit push..."
  _git fetch origin
  git checkout "${REF}" 2>/dev/null || git checkout -b "${REF}"
  _git pull origin "${REF}" 2>/dev/null || true
  git commit --allow-empty -m "ci: manual trigger [skip ci]"
  _git push origin "${REF}"
  echo "✅ Push triggered (fallback). Gitea Actions should pick it up."
fi
