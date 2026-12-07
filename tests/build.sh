#!/usr/bin/env bash
# Builds the pages the test scripts load: copies of ../index.html with a window.T test hook.
set -e
cd "$(dirname "$0")"
HOOK="blank('title');renderSide();showTitle();fit();"
sed "s|$HOOK|${HOOK}window.T={get g(){return g},get p(){return p},get store(){return store},floorDone,startFloor,sfx};|" ../index.html > test.html
sed "s|$HOOK|${HOOK}window.T={get g(){return g},get p(){return p},get store(){return store},floorDone,startFloor,update,newRun,ult,renderSide,skill,get SK(){return SK}};|" ../index.html > sim_new.html
python3 mkdemo.py ../bot-demo.html
echo "Built tests/test.html, tests/sim_new.html and bot-demo.html"
