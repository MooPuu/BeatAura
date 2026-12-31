"""Rebuild the pinned Apache-2 Arabic front end from its two upstream releases."""
from pathlib import Path
from urllib.request import urlopen

def vendor(base,files,target):
    for name in files:
        path=Path("engine/arabic")/target/name
        path.parent.mkdir(parents=True,exist_ok=True)
        with urlopen(base+name, timeout=30) as response:
            path.write_bytes(response.read())

vendor("https://huggingface.co/oddadmix/tiny-voca-arabic-v2.1/resolve/4f367b2eaa60e9c6670cbd808b931d793bbcc983/code/",
       ["arabic_frontend.py","text.py","numbers.py"],"tiny_voca_ar")
vendor("https://huggingface.co/spaces/oddadmix/tiny-voca-arabic-v2/resolve/e342d3b297215bb3d56c01e2f0f63a13406dea72/catt_tashkeel/",
       ["__init__.py","models.py","utils.py","bw2ar.py","tokenizer.py","LICENSE"],"catt_tashkeel")
