"""Restore the signed v2.18.8 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='560a8260c8a791dac7898108ca5406c20ea7d8acbfd773ece040eba0ae584918':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.18.8.apk').write_bytes(out)
