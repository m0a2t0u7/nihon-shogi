"""Restore the signed v2.17.0 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='47422fb3c02c3e3cd76ebfb6799a7161ead45d96e04c24a16cf77f702b9373d0':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.17.0.apk').write_bytes(out)
