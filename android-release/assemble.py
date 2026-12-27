"""Restore the signed v2.21.7 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='adfaa7e22fd8128e7e1fadf72a7bfd23367680c48d5d2d65b8b805636c2e52ad':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.21.7.apk').write_bytes(out)
