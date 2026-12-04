#!/usr/bin/env bash
# First publish of brand-new @edv4h packages, then their npm trusted publisher.
#
# Trusted Publishing (release.yml) can only publish a package that already
# exists on npm, so each new package needs one publish by hand. This runs every
# step for the packages you name; only npm's browser / 2FA prompt is left to you.
#
# Run LOCALLY on your machine, from anywhere inside this repo:
#   scripts/first-publish.sh @edv4h/usketch-plugin-foo [@edv4h/usketch-plugin-bar ...]
#
# What it does, per package:
#   1. skip it if it already exists on npm
#   2. pnpm build + pnpm pack (pack resolves workspace:* to real versions)
#   3. npm publish <tgz> to registry.npmjs.org (npm asks for login / 2FA here)
#   4. scripts/setup-npm-trusted-publishers.sh <pkg> (trust for release.yml)
# Always targets https://registry.npmjs.org/, so a private registry for @edv4h
# in ~/.npmrc (e.g. npm.flatt.tech) does not get in the way.
set -euo pipefail

REGISTRY="https://registry.npmjs.org/"

if [ "$#" -eq 0 ]; then
	echo "usage: $0 <package-name> [...]" >&2
	exit 2
fi

cd "$(git rev-parse --show-toplevel)"

# Work from a scratch directory outside any package, so the npm CLI does not
# pick up a package's devEngines (EBADDEVENGINES) while publishing the tarball.
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

find_dir() {
	local want="$1" f
	for f in apps/*/package.json packages/*/package.json plugins/*/package.json; do
		if [ "$(node -p "require('./$f').name" 2>/dev/null)" = "$want" ]; then
			dirname "$f"
			return 0
		fi
	done
	return 1
}

published=()
for name in "$@"; do
	if npm view "$name" version --registry "$REGISTRY" >/dev/null 2>&1; then
		echo "• $name is already on npm — skipping publish"
		published+=("$name")
		continue
	fi
	dir="$(find_dir "$name")" || { echo "✗ no workspace package named $name" >&2; exit 1; }

	echo "• building $name ($dir)"
	pnpm --filter "$name" build
	rm -f "$dir"/*.tgz
	(cd "$dir" && pnpm pack --pack-destination "$work" >/dev/null)
	tgz="$(ls "$work"/*.tgz)"

	echo "• publishing $(basename "$tgz") — npm may open the browser or ask for a 2FA code"
	(cd "$work" && npm publish "$tgz" --registry "$REGISTRY" --access public --allow-file=all)
	rm -f "$tgz"
	published+=("$name")
done

echo "• configuring trusted publishers"
scripts/setup-npm-trusted-publishers.sh "${published[@]}"
echo "✓ done: ${published[*]}"
