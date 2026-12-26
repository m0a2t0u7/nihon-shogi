"""Restore the signed v2.18.7 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='e126553031be9d695f06b4f26e772c53b787f5015351e04fc9ce0ee60f7d8eb0':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.18.7.apk').write_bytes(out)
