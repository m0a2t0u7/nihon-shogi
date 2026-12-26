"""Restore the signed v2.21.2 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='8a70bfa7f4f713a6e17cc68bc14cef7b60e4a201c2c5e6f36cac75669e5477e5':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.21.2.apk').write_bytes(out)
