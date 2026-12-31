"""Export existing masks with source pixels; creates candidates, not approvals."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def shape(image):
    a = image.getchannel('A')
    box = a.point(lambda v: 255 if v > 30 else 0).getbbox()
    if not box:
        raise ValueError('Empty alpha')
    return np.asarray(ImageOps.pad(a.crop(box), (96,96)),dtype=float)/255


def export(root, name, destination):
    work=root/'output/foto_v3'
    crops=json.loads((work/'werkzeug/ausschnitte.json').read_text(encoding='utf-8'))
    source=root.parent/'Frank Fotos/Original'/f'IMG_{name.split("_")[0]}.JPG'
    before=sha(source)
    with Image.open(source) as handle:
        im=ImageOps.exif_transpose(handle).convert('RGBA')
    if name in crops:
        w,h=im.size
        x0,y0,x1,y1=crops[name]
        im=im.crop((round(x0*w/100),round(y0*h/100),round(x1*w/100),round(y1*h/100)))
    im.thumbnail((2400,2400),Image.Resampling.LANCZOS)
    mask=work/'masken/bria-rmbg'/f'IMG_{name}.png'
    with Image.open(mask) as handle:
        if handle.size != im.size:
            raise ValueError(f'Mask dimensions {handle.size} differ from source {im.size}')
        im.putalpha(handle.convert('L'))
    with Image.open(root/'app/bilder-neu'/f'IMG_{name}.webp') as handle:
        template=shape(handle.convert('RGBA'))
    choices=[]
    for angle in (0,90,180,270):
        candidate=shape(im.rotate(angle,expand=True))
        score=np.minimum(template,candidate).sum()/max(np.maximum(template,candidate).sum(),1e-9)
        choices.append((float(score),angle))
    score,angle=max(choices,key=lambda x:x[0])
    im=im.rotate(angle,expand=True)
    box=im.getchannel('A').point(lambda v:255 if v>16 else 0).getbbox()
    if not box:
        raise ValueError('Empty mask')
    im=im.crop(box)
    result={'id':'IMG_'+name,'original_sha256':before,'mask_sha256':sha(mask),'rotation':angle,
            'orientation_score':score,'visual_review':'pending','exports':{}}
    for folder,edge,quality in [('master',2400,None),('gross',1400,88),('app',800,86)]:
        # A10: never enlarge source. 5% padding on each side.
        canvas_edge=min(edge,int(max(im.size)/.9))
        part=im.copy()
        part.thumbnail((int(canvas_edge*.9),int(canvas_edge*.9)),Image.Resampling.LANCZOS)
        canvas=Image.new('RGBA',(canvas_edge,canvas_edge))
        canvas.alpha_composite(part,((canvas_edge-part.width)//2,(canvas_edge-part.height)//2))
        target=destination/folder/f'IMG_{name}.{"png" if quality is None else "webp"}'
        target.parent.mkdir(parents=True,exist_ok=True)
        if target.exists():
            raise FileExistsError(target)
        if quality is None:
            canvas.save(target)
        else:
            canvas.save(target,quality=quality,method=4)
        result['exports'][folder]={'sha256':sha(target),'size':canvas_edge,'bytes':target.stat().st_size}
    if sha(source)!=before:
        raise RuntimeError('Original changed during export')
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ids',nargs='+',required=True)
    parser.add_argument('--destination',type=Path,required=True)
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    # Refuse production paths and existing export folders.
    args.destination=args.destination.resolve()
    args.destination.relative_to((root/'output/foto_v3').resolve())
    if args.destination.exists():
        raise FileExistsError(args.destination)
    args.destination.mkdir(parents=True)
    rows=[]
    for name in args.ids:
        try:
            row=export(root,name.removeprefix('IMG_'),args.destination)
        except Exception as exc:
            row={'id':name,'error':str(exc)}
        rows.append(row)
        (args.destination/'exports.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
        print(row['id'],row.get('error','candidate exported'),flush=True)


if __name__=='__main__':
    main()
