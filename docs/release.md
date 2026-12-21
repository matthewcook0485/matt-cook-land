# Updating the public game

1. Fetch the current GitHub main and confirm the existing public Sites project still points to the release you intend to update. Work on a branch. Preserve the existing audience and .openai/hosting.json. Stop for reconciliation if another edit landed in either place.
2. Use a clean, identifiable GitHub commit. Install with npm ci. Run npm run check and npm run browser, plus the scene audits in the README. The release manifest records the commit and byte digests for the build. Never ship a proof build.
3. Merge by fast-forward or a reviewed merge and build the exact resulting commit. Verify the remote branch. The Sites source repository has its own commit history. Transfer this source with the tested static output, retaining release.json and the license files. Use the Sites repository credential and workflow without putting credentials or signed URLs in either tree.
4. Package .openai/hosting.json and the dist tree from the verified Sites source commit in the deployment tar. Check the SHA-256 of every path against release.json. Save a version, deploy to the existing project, wait for a terminal state and confirm the URL, saved version and public audience. When a change appears between checks, reconcile before publishing.
5. For rollback, the previous release remains in Sites version history. To restore source through GitHub, make a new commit reverting the relevant change. Do not force-push or discard later work. Rebuild and verify the corresponding distribution before publishing a restored revision.

The Sites project ID is appgprj_6b26c5bf17d08191b65e6747a66bc5c4. The original rollback deployment is version 16, with Sites source d6cd2eb78205449c9a657dc9dc80ffb65558edcb and GitHub baseline d2145707429c3a996506f121613af8501ac2f875.

## Verifying the static build

With Python 3.12, run `python3 tools/site_archive.py` in the clean GitHub checkout after building. This checks the revision, rejects proof builds, hashes the static files and rejects stale files. For an independent check against a committed Sites checkout containing the source and its built dist, supply both optional arguments. The destination must be a new file outside the repositories.

```sh
python3 tools/site_archive.py --site ../site --tar ../deployment.tar
```

The verifier compares every source Git blob and mode, checks both distributions and reopens the static archive to verify each member. It has no credentials and performs no publishing. Use the Sites plugin to save and deploy the corresponding verified source revision.

## Blender releases

Version 17 used GitHub cb1ad2a and Sites cb763a5. Version 18 used GitHub 25d383d and Sites 51c4a15 and added the embedded tab icon and the live browser test. Neither release contains the later school scene. When verifying a new release, wait for public assets to match the checksums before starting the replay. An edge location can briefly serve the prior index during a change.

The Sites source remote accepted the initial transition in two fast-forward pushes because its per-request limit was 64 MiB. The intermediate commit added only the saved Blender scenes to the previous source tree. The deployment archive was saved and published only at the full verified commit. No split is needed for normal incremental releases.


Version 19 used GitHub ffb56ebd83c91cfd08e27202541fd86907e8b210 and Sites source 6362474f285d3dad5cab811d1f59e2c89fe7349d. Preserve its history. It predates the restriction on inferred rooms. A recovery deployment must also pass the current eligibility gate. Rebuild any earlier code with the current closed-room policy before serving it again.

## Earlier rollback for the neighborhood pass

Keep [v20 source](https://github.com/matthewcook0485/matt-cook-land/tree/4ae10d5adfcda23602b419f33102c1150da6174d) with the public Sites version 20 at source `df36b5a0368fc3656ffc49a0270cfb3fa80e7151`. The release manifest SHA-256 is `b9a513d480b38fbca5179667e99549021cc03eeee1ae4699ea7c6910d61a7f08`. The 1,623-member archive SHA-256 is `9851d66f86de43829147475e8e29c257ba83f7659c9b6ab063ab315c0af62c08`. The six former rooms must stay closed.

Run the [corridor and clearance checks](frontages.md) before advancing. The saved viewing positions make it possible to compare the same camera on each release.

## Rollback for the citywide exterior pass

Preserve public Sites **version 21**, Sites source `f3eb0a7ef1b81ee7bff1871fd808a033e9749da3` and [GitHub f58abf4](https://github.com/matthewcook0485/matt-cook-land/tree/f58abf4d879c3e27a3c39c6ad17818a0cb34b30d). The manifest SHA-256 is `069335627e4e35132260c7be7ba0872b0f7fb1a7b766543e2a6287cdda8cea50`. The 1,623-member archive SHA-256 is `eb1eb29e31323097536d511f15f0444f8e4b1ece13842841366e1cdafc4f35ae`. The six former interiors remain closed.

If recovery is necessary, redeploy that saved version to the same public site and verify its manifest and browser routes against the clean v21 build. Keep both Git histories intact. A temporary staging push to the Sites source is never a deployment target.
