"""Restore the signed v2.17.1 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='8df26722cd21e44c8a1c25c8d8b8fe3b62767098062cb7a4ff447af7d266c677':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.17.1.apk').write_bytes(out)
