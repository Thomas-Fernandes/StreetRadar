#!/usr/bin/env bash
#
# Merges a Dependabot pull request if it fixes a critical security flaw.
#
# Run by .github/workflows/merge-critical-fix.yml once CI has passed on the pull
# request. Needs GH_TOKEN, REPO, BRANCH and HEAD_SHA. Any other pull request is
# left alone, for a person to review.

set -euo pipefail
shopt -s inherit_errexit

skip() {
    echo "Not merged: $1"
    exit 0
}

# Prints the critical advisories that affect the lock file at a commit.
criticals() {
    local dir file
    dir=$(mktemp -d)
    for file in package.json package-lock.json; do
        gh api "repos/$REPO/contents/$file?ref=$1" -H 'Accept: application/vnd.github.raw+json' >"$dir/$file"
    done
    # npm exits with 1 when it finds flaws. A failed audit has no `vulnerabilities`,
    # so jq stops the script instead of reading it as "no flaw".
    (cd "$dir" && npm audit --package-lock-only --json || true) |
        jq -r '.vulnerabilities | to_entries[].value.via[] | objects | select(.severity == "critical") | .url' |
        sort -u
}

pr=$(gh api -X GET "repos/$REPO/pulls" -f state=open -f base=main -f head="${REPO%%/*}:$BRANCH" --jq '.[0] // empty')
[ -n "$pr" ] || skip 'no open pull request for this branch'
number=$(jq -r .number <<<"$pr")

[ "$(jq -r .user.login <<<"$pr")" = 'dependabot[bot]' ] || skip 'not opened by Dependabot'
[ "$(jq -r .head.sha <<<"$pr")" = "$HEAD_SHA" ] || skip 'it changed since CI ran'

files=$(gh api --paginate "repos/$REPO/pulls/$number/files" --jq '.[].filename')
other=$(grep -vxE 'package(-lock)?\.json' <<<"$files" || true)
[ -z "$other" ] || skip "it changes more than the npm packages: $other"

before=$(criticals main)
after=$(criticals "$HEAD_SHA")
fixed=$(comm -23 <(echo "$before") <(echo "$after"))
added=$(comm -13 <(echo "$before") <(echo "$after"))
[ -n "$fixed" ] || skip 'it fixes no critical flaw'
[ -z "$added" ] || skip "it brings in a critical flaw: $added"

echo "Fixes: $fixed"
gh pr merge "$number" --repo "$REPO" --merge --delete-branch --match-head-commit "$HEAD_SHA"

# Vercel deploys main on its own. Wait for the result, since nobody is watching.
sha=$(gh pr view "$number" --repo "$REPO" --json mergeCommit --jq .mergeCommit.oid)
state=pending
for _ in {1..40}; do
    state=$(gh api "repos/$REPO/commits/$sha/status" --jq '[.statuses[] | select(.context == "Vercel") | .state][0] // "pending"')
    [ "$state" = pending ] || break
    sleep "${POLL_SECONDS:-15}"
done

if [ "$state" = success ]; then
    result='It is live.'
else
    result="**It is not live:** the Vercel deployment is \`$state\`."
fi
gh pr comment "$number" --repo "$REPO" --body "@${REPO%%/*} merged automatically, because CI passed and this fixes a critical flaw. $result

$fixed"
