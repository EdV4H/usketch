#!/usr/bin/env node
// Fail when a publishable workspace package has never been published to npm.
//
// Run on the "Version Packages" PR (see .github/workflows/check-release-pr.yml).
// Merging that PR runs `changeset publish` under npm Trusted Publishing (OIDC),
// and a package that does not exist on npm yet cannot have a Trusted Publisher,
// so its publish 404s and the Release job stops halfway. The first publish has
// to be done by hand (docs/npm-trusted-publishing.md); this check makes the PR
// red until it is, so the PR cannot be merged in the wrong order.
//
// Usage: node scripts/check-unpublished-packages.mjs
import { readdirSync, readFileSync, existsSync, appendFileSync } from "node:fs";
import { join } from "node:path";

const REGISTRY = "https://registry.npmjs.org";
const GROUPS = ["apps", "packages", "plugins", "examples"];

const changesetConfig = JSON.parse(readFileSync(".changeset/config.json", "utf8"));
const ignored = new Set(changesetConfig.ignore ?? []);

const names = [];
for (const group of GROUPS) {
	if (!existsSync(group)) continue;
	for (const dir of readdirSync(group)) {
		const file = join(group, dir, "package.json");
		if (!existsSync(file)) continue;
		const pkg = JSON.parse(readFileSync(file, "utf8"));
		if (pkg.private || !pkg.name || ignored.has(pkg.name)) continue;
		names.push(pkg.name);
	}
}

async function existsOnNpm(name) {
	const url = `${REGISTRY}/${name.replace("/", "%2f")}`;
	for (let attempt = 1; ; attempt++) {
		const res = await fetch(url, { headers: { accept: "application/vnd.npm.install-v1+json" } });
		if (res.status === 200) return true;
		if (res.status === 404) return false;
		if (attempt >= 3) throw new Error(`${name}: registry answered ${res.status}`);
		await new Promise((r) => setTimeout(r, attempt * 2000));
	}
}

// Ask the registry 10 packages at a time (100+ one by one takes ~30s).
const missing = [];
for (let i = 0; i < names.length; i += 10) {
	const batch = names.slice(i, i + 10);
	const found = await Promise.all(batch.map(existsOnNpm));
	batch.forEach((name, j) => {
		if (!found[j]) missing.push(name);
	});
}

if (missing.length === 0) {
	console.log(`All ${names.length} publishable packages already exist on npm.`);
	process.exit(0);
}

const lines = [
	"### ❌ First publish needed before merging",
	"",
	`Not on npm yet (${missing.length}):`,
	"",
	...missing.map((n) => `- \`${n}\``),
	"",
	"Trusted Publishing can only publish a package that already exists on npm.",
	"Publish each one once by hand, then run",
	`\`scripts/setup-npm-trusted-publishers.sh ${missing.join(" ")}\`,`,
	"and re-run this check (docs/npm-trusted-publishing.md).",
];
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
console.error(lines.join("\n"));
console.error(`::error::not on npm yet: ${missing.join(", ")}`);
process.exit(1);
