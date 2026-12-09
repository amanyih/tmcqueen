#!/bin/sh
# Deploys one service of the stack at an image tag, and puts the previous tag
# back if the new one doesn't become healthy. GitHub Actions runs it over SSH
# with a key that can run nothing else (~ubuntu/.ssh/authorized_keys):
#   command="/opt/tmcq/deploy.sh site",restrict ssh-ed25519 AAAA… deploy-site
# The service is fixed by the key; the tag is what the client asks to run
# (SSH_ORIGINAL_COMMAND). By hand:  /opt/tmcq/deploy.sh hudson sha-1234567
set -eu

STACK=${STACK:-/opt/tmcq}
service=${1:-}
tag=${SSH_ORIGINAL_COMMAND:-${2:-}}

case "$service" in
	site) var=SITE_TAG ;;
	hudson) var=HUDSON_TAG ;;
	*) echo "unknown service: '$service'" >&2; exit 2 ;;
esac
# Only the tags the image workflow publishes (sha-<commit>).
printf '%s' "$tag" | grep -Eqx 'sha-[0-9a-f]{7,40}' ||
	{ echo "not an image tag: '$tag'" >&2; exit 2; }

cd "$STACK"
# One deploy at a time: the site and Hudson share this .env.
exec 9>.deploy.lock
flock -w 600 9 || { echo "another deploy is still running" >&2; exit 1; }

previous=$(sed -n "s/^$var=//p" .env)
set_tag() { sed -i "s/^$var=.*/$var=$1/" .env; }
start() { docker compose up -d --wait --wait-timeout 180 "$service"; }

echo "$service: $previous -> $tag"
set_tag "$tag"
if ! docker compose pull --quiet "$service"; then
	set_tag "$previous"
	echo "could not pull $service:$tag; nothing changed" >&2
	exit 1
fi
if start; then
	echo "$service is healthy on $tag"
	# Unused images older than a week (a rollback can pull again).
	docker image prune -af --filter until=168h >/dev/null
	exit 0
fi

echo "$service did not become healthy on $tag; back to $previous" >&2
docker compose logs --no-log-prefix --tail 60 "$service" >&2 || true
set_tag "$previous"
start || echo "$service is not healthy on $previous either" >&2
exit 1
