from PIL import Image,ImageDraw
from pathlib import Path
root=Path('artifacts/campaign-completion');(root/'sheets').mkdir(exist_ok=True)
for first in range(51,151,10):
 if not all((root/f'frames/{n}-initial.png').exists()for n in range(first,first+10)):continue
 sheet=Image.new('RGB',(1280,1920),'#090f21');d=ImageDraw.Draw(sheet)
 for i,n in enumerate(range(first,first+10)):
  img=Image.open(root/f'frames/{n}-initial.png').crop((0,0,1280,720)).resize((640,360),Image.Resampling.LANCZOS);x=(i%2)*640;y=(i//2)*384;sheet.paste(img,(x,y+24));d.text((x+8,y+5),f'STAGE {n}',fill='#d4f0f5')
 sheet.save(root/f'sheets/{first}-{first+9}.jpg',quality=90)
 print('Sheet',first,first+9)
