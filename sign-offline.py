"""Create a public reconstruction file from an unsigned build and its locally signed APK."""
import base64,hashlib,json,sys,zlib
from pathlib import Path
a,b=map(lambda p:Path(p).read_bytes(),sys.argv[1:])
sha=lambda d:hashlib.sha256(d).hexdigest()
pieces=[]
i=0
while i<len(b):
 j=a.find(b[i:i+128]) if len(b)-i>=128 else -1
 if j<0:
  end=min(len(b),i+128)
  if pieces and isinstance(pieces[-1],bytes):pieces[-1]+=b[i:end]
  else:pieces.append(b[i:end])
  i=end
 else:
  size=128
  for step in (65536,4096,256,16,1):
   while i+size+step<=len(b) and a[j+size:j+size+step]==b[i+size:i+size+step]:size+=step
  pieces.append([j,size])
  i+=size
encode=lambda d:base64.b64encode(zlib.compress(d,9)).decode()
out={'raw':sha(a),'signed':sha(b),'segments':[encode(x) if isinstance(x,bytes) else x for x in pieces]}
Path('stable-signature.json').write_text(json.dumps(out)+'\n')
