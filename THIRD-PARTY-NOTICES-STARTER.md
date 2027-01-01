# Qalumo third-party notices — starter inventory

This is a starter based on the previously reviewed package-lock metadata, not a complete software bill of materials or final legal audit.

The reviewed `package-lock.json` contained 158 package entries with licence metadata:
- MIT: 139
- Apache-2.0: 3
- CC-BY-4.0: 1
- BSD-2-Clause: 4
- BSD: 1
- ISC: 6
- (MIT OR GPL-3.0-or-later): 1
- (MIT AND Zlib): 1
- BSD-3-Clause: 2

## Required follow-up
1. Generate a fresh dependency/licence report from the exact release commit.
2. Preserve required licence and attribution texts for all shipped dependencies.
3. Pay particular attention to CC-BY-4.0 attribution, BSD notices, and dual-licensing choices.
4. Determine which dependencies are in the production bundle, not merely present in the lockfile.
5. Inspect bundled fonts, icons, images, sample content, copied snippets, and generated assets.
6. Include full applicable notices in the distribution or an accessible notices file.

Do not treat this starter list as permission to remove or replace third-party licences.
