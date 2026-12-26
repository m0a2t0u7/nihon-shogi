"""Restore the signed v2.21.5 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='9210b01d776d0e90a034bd21ec3d2171bd7cc7ca85f97eed9b79b9bdbeeee9c7':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.21.5.apk').write_bytes(out)
