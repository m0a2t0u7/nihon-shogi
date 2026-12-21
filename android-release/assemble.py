"""Restore the signed v2.16.5 APK using byte-identical assets tracked in git."""
import hashlib,json,zlib
from pathlib import Path
root=Path(__file__).resolve().parent
data=(root/'signed-layout.bin').read_bytes()
out=bytearray()
for n,path,level in json.loads((root/'parts.json').read_text()):
 out.extend(data[:n])
 data=data[n:]
 raw=(root.parent/path).read_bytes()
 if level:
  enc=zlib.compressobj(level,zlib.DEFLATED,-15)
  raw=enc.compress(raw)+enc.flush()
 out.extend(raw)
out.extend(data)
if hashlib.sha256(out).hexdigest()!='1622c7b53d18964eb460c1bd6d41587e59b8bf7ade39704eb6c848a6341dcf40':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.16.5.apk').write_bytes(out)
