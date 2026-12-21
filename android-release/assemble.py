"""Restore the signed v2.16.6 APK using byte-identical assets tracked in git."""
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
if hashlib.sha256(out).hexdigest()!='7f03f20a8dc90cb9bb6b495c225be7feb6f4f83d903f4d979f49d46bc3990348':
 raise RuntimeError('APK checksum mismatch')
Path('NihonShogi-v2.16.6.apk').write_bytes(out)
