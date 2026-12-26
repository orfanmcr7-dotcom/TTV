#!/bin/sh
# Re-renders the walkthrough film. Takes most of a day on a 4-core machine.
# Needs Python 3.13 with: bpy==5.2.6 numpy scipy pillow embreex opencv-python-headless, and ffmpeg.
# Needs these folders of Poly Haven downloads (CC0, not kept in this repo):
#   ../ph/tex  <name>_Diffuse.jpg and <name>_nor_gl.jpg for the names in mats.py
#   ../ph/sky  belfast_sunset_puresky.jpg
#   scans      <name>.glb for the names used in house.py and kit.py
set -e; cd "$(dirname "$0")"; mkdir -p tex light
python tex.py                                   # marble, paintings, book spines
python scene.py && python join.py && python dump.py   # the house
for k in 0 1 2 3; do python light.py direct $k 4 & done; wait
python -c "
import numpy as np
n=int(np.load('geo.npz')['n_static']); o=np.zeros((n,3),'f4')
for k in range(4): o[k::4]=np.load(f'light/dir_{k}.npy')
np.save('light/direct.npy',o)"
for k in 0 1 2 3; do python light.py gather $k 4 1 64 & done; wait
python light.py solve 0 4 && python settle.py   # light, stored on every surface
python film.py meter=make                       # exposure along the route
python film.py keys=1 gb=2 spp=5 f=0:99999:1 out=wide
python film.py keys=1 gb=2 spp=5 f=0:99999:1 out=hd w=1920 h=1080
python film.py keys=1 gb=2 spp=5 f=0:99999:1 out=tall w=432 h=936
for k in 0 1 2 3; do python interp.py src=wide out=wide30 blur=0 part=$k/4 & done; wait
for k in 0 1 2 3; do python interp.py src=tall out=tall30 w=432 h=936 blur=0 part=$k/4 & done; wait
for k in 0 1 2 3; do python interp.py src=hd out=hd30 w=1920 h=1080 blur=0 part=$k/4 & done; wait
python encode.py src=hd30 out=../public/tour/walk-hd.mp4 crf=24
python encode.py src=wide30 out=../public/tour/walk.mp4 crf=24 & python encode.py src=tall30 out=../public/tour/walk-tall.mp4 crf=24 & wait
