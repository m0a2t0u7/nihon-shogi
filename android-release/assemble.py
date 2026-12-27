"""Restore the signed v2.22.1 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='c518895a24f591586d7bf3068b2f9331a34356939d94311e89fb9cf6faf7f5d8':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.22.1.apk').write_bytes(out)
