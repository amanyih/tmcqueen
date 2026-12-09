#!/bin/sh
# Nightly dump of both databases from the running stack, kept for 14 days.
# Install as /opt/tmcq/backup.sh and run from cron, e.g.
#   15 3 * * * /opt/tmcq/backup.sh >> /var/log/tmcq-backup.log 2>&1
# Restore one into an empty database:
#   docker compose exec -T site-db pg_restore -U keys -d site --clean --if-exists < site-<stamp>.dump
set -eu

STACK=${STACK:-/opt/tmcq}
DEST=${DEST:-/var/backups/tmcq}
KEEP_DAYS=${KEEP_DAYS:-14}
stamp=$(date -u +%Y%m%dT%H%M%SZ)

umask 077
mkdir -p "$DEST"
cd "$STACK"

dump() { # service user database
	out="$DEST/$3-$stamp.dump"
	docker compose exec -T "$1" pg_dump -U "$2" -d "$3" --format=custom > "$out.part"
	# An empty file means the dump failed even if the pipe didn't say so.
	[ -s "$out.part" ] || { echo "backup of $3 is empty" >&2; rm -f "$out.part"; exit 1; }
	mv "$out.part" "$out"
	echo "$(date -u +%FT%TZ) $out $(du -h "$out" | cut -f1)"
}

dump site-db keys site
dump hudson-db hudson hudson

find "$DEST" -name '*.dump' -mtime +"$KEEP_DAYS" -delete
