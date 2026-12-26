"""Restore the signed v2.19.0 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='4aea35dd5c6789ecaa37c6919407bed82de29764e3b17b63d7d280d31d3c002c':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.19.0.apk').write_bytes(out)
