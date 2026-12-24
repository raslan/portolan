#!/bin/sh
# Downloads selfh.st's icons into icons/. The version is fixed, so every build has the same ones.
set -e
VERSION=26838a2680bca61c90ee274ec399115c1bb33edb

rm -rf icons
git init --quiet icons
cd icons
git remote add origin https://github.com/selfhst/icons
git sparse-checkout set --no-cone /webp/ /index.json /LICENSE
git fetch --quiet --depth 1 --filter=blob:none origin "$VERSION"
git checkout --quiet FETCH_HEAD
rm -rf .git
