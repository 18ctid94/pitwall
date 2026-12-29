"""Read-only pilot geometry evaluation. Inputs: original PITWALL and bacinger data.
Python 3.9+, numpy, scipy, svgpathtools. No external data persisted by this script except metrics.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from svgpathtools import parse_path
ROOT=Path(__file__).resolve().parents[1]
def sample(p,n=500):
    p=np.asarray(p,dtype=float)
    if np.linalg.norm(p[0]-p[-1])>1e-10:p=np.vstack([p,p[0]])
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    if d[-1]==0:raise ValueError("zero-length")
    target=np.arange(n)*d[-1]/n
    return np.stack([np.interp(target,d,p[:,i]) for i in range(2)],axis=1)
def align(reference,source):
    A=sample(reference); B=sample(source); a=A-A.mean(0); diag=np.linalg.norm(np.ptp(A,axis=0)); best=None
    for reflection in [False,True]:
      sr=B.copy()
      if reflection:sr[:,0]*=-1
      for reverse in [False,True]:
        s=sr[::-1] if reverse else sr
        for shift in range(len(s)):
          b=np.roll(s,shift,axis=0);bc=b-b.mean(0)
          u,sv,vt=np.linalg.svd(bc.T@a); D=np.diag([1,np.linalg.det(u@vt)]);R=u@D@vt
          scale=np.trace(np.diag(sv)@D)/np.sum(bc**2)
          pred=bc@R*scale+A.mean(0);e=np.linalg.norm(pred-A,axis=1);rmse=np.sqrt(np.mean(e**2))
          if best is None or rmse<best[0]:best=(rmse,pred,reflection,reverse,shift,float(scale),e)
    rmse,pred,reflection,reverse,shift,scale,e=best
    nearest=np.r_[cKDTree(A).query(pred)[0],cKDTree(pred).query(A)[0]]
    return dict(orderedRMSE=round(float(rmse),3),normalizedRMSEPercent=round(float(rmse/diag*100),3),maxOrderedError=round(float(max(e)),3),symmetricNearestRMSE=round(float(np.sqrt(np.mean(nearest**2))),3),reflection=reflection,reversed=reverse,cyclicShift=shift,scale=round(scale,6),referenceDiagonal=round(float(diag),3))
def project(coords):
    x=np.array(coords);lat=x[:,1].mean()
    return np.stack([(x[:,0]-x[:,0].mean())*math.cos(math.radians(lat))*111320,-(x[:,1]-lat)*111320],1)
def main(baseline):
    original=json.loads((baseline/'public/pilot-circuits.json').read_text())
    ids={'bahrain-1':'bh-2002','suzuka-2':'jp-1962','silverstone-8':'gb-1948','madring-1':'es-2026'}
    lengths={'bahrain-1':5412,'suzuka-2':5807,'silverstone-8':5891,'madring-1':5416}
    turns={'bahrain-1':15,'suzuka-2':18,'silverstone-8':18,'madring-1':22}
    report=[]
    for v in original.values():
        layout=v['layoutId']; source=ids[layout]; g=json.loads((baseline/f'bacinger/circuits/{source}.geojson').read_text())['features'][0]
        coords=g['geometry']['coordinates']; raw=project(coords); ref=np.array(v['coordinates'])
        # Validate the existing sampled coordinates against its transformed SVG path.
        import re
        tr=re.fullmatch(r'translate\(([-.0-9]+) ([-.0-9]+)\) scale\(([-.0-9]+)\)',v['transform'])
        tx,ty,s=map(float,tr.groups()); path=parse_path(v['path'])
        svg=np.array([[p.real*s+tx,p.imag*s+ty] for p in [path.point(i/2000) for i in range(2001)]])
        pathError=cKDTree(svg).query(ref)[0]
        fit=align(ref,raw)
        report.append(dict(layoutId=layout,externalId=source,turns=turns[layout],pitwallLength=lengths[layout],bacingerLength=g['properties']['length'],externalPoints=len(coords),referencePoints=len(ref),svgSampleMaxNearestError=round(float(max(pathError)),3),fit=fit,coordinateStatus='schematic_only' if layout=='bahrain-1' else 'unverified',officialSectorStatus='unverified'))
    out={'schemaVersion':1,'baselineRevision':'580728b4122ffbc9ebae5ba32451fa1bdf83d049','externalRevision':'fda4a2f74728fa033c81ba8d3b628966a4a095d2','method':'500 equally spaced points; cyclic offset, direction, reflection and least-squares similarity fit; SVG sample nearest distance; not official landmark registration','pilots':report}
    (ROOT/'public/circuits/audit.json').write_text(json.dumps(out,indent=2)+'\n')
    print(json.dumps(out,indent=2))
if __name__=='__main__':main(Path(sys.argv[1]))
