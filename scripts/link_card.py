"""Builds the branded 1200x630 link preview card for one agent. Run by sync-agents.mjs."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 630
BLACK = np.array([0, 0, 7], dtype=np.float32)
GOLD_A = np.array([0xEA, 0xD5, 0x9E], dtype=np.float32)
GOLD_B = np.array([0xD5, 0xBE, 0x87], dtype=np.float32)
RED_A = np.array([0xEF, 0x02, 0x07], dtype=np.float32)
RED_B = np.array([0x9A, 0x00, 0x07], dtype=np.float32)
WHITE = (0xFB, 0xFB, 0xFB)
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "link-card", "Montserrat.ttf")
LOGO = os.path.join(HERE, "link-card", "logo-gold.png")
PHOTO = os.path.join(HERE, "..", "assets", "tiles", "agents.jpg")

def font(size, weight="SemiBold"):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f

def cover(path, w=W, h=H, focus=(0.5, 0.5)):
    im = Image.open(path).convert("RGB")
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = int((im.width - w) * focus[0]); y = int((im.height - h) * focus[1])
    return im.crop((x, y, x + w, y + h))

def grade(im, dark=0.50, center=0.30, vig=0.35):
    a = np.asarray(im).astype(np.float32)
    lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    a = a * 0.72 + lum[..., None] * 0.28          # slightly muted, premium
    a = a * (1 - dark) + BLACK * dark             # overall Rocket Black grade
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, H / 2
    r = np.sqrt(((xx - cx) / (W * 0.42)) ** 2 + ((yy - cy) / (H * 0.55)) ** 2)
    m = np.clip(1 - r, 0, 1) ** 1.2 * center       # darker behind the logo/title
    a = a * (1 - m[..., None]) + BLACK * m[..., None]
    rv = np.sqrt(((xx - cx) / (W * 0.62)) ** 2 + ((yy - cy) / (H * 0.75)) ** 2)
    v = np.clip(rv - 0.55, 0, 1) * vig             # vignette
    a = a * (1 - v[..., None]) + BLACK * v[..., None]
    # bottom fade to black for grounding
    b = np.clip((yy - H * 0.72) / (H * 0.28), 0, 1) ** 1.5 * 0.45
    a = a * (1 - b[..., None]) + BLACK * b[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def vgrad(w, h, top, bot):
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    g = top * (1 - t) + bot * t
    g = np.repeat(g, w, axis=1)
    return Image.fromarray(g.astype(np.uint8))

def grad_bar(canvas, x, y, w, h, top, bot):
    canvas.paste(vgrad(w, h, top, bot), (x, y))

def text_width(draw, text, f, tracking):
    w = 0
    for ch in text:
        w += draw.textlength(ch, font=f) + tracking
    return w - tracking if text else 0

def draw_tracked(canvas, text, f, cx, y, tracking, fill=WHITE, grad=None):
    d = ImageDraw.Draw(canvas)
    tw = text_width(d, text, f, tracking)
    x = cx - tw / 2
    if grad is None:
        for ch in text:
            d.text((x, y), ch, font=f, fill=fill)
            x += d.textlength(ch, font=f) + tracking
        return tw
    mask = Image.new("L", canvas.size, 0)
    md = ImageDraw.Draw(mask)
    for ch in text:
        md.text((x, y), ch, font=f, fill=255)
        x += d.textlength(ch, font=f) + tracking
    bbox = mask.getbbox()
    g = vgrad(canvas.width, canvas.height, grad[0], grad[1])
    # gradient across the text height only
    gh = vgrad(canvas.width, max(1, bbox[3] - bbox[1]), grad[0], grad[1])
    gg = Image.new("RGB", canvas.size)
    gg.paste(gh, (0, bbox[1]))
    canvas.paste(gg, (0, 0), mask)
    return tw

def logo(width):
    lg = Image.open(LOGO).convert("RGBA")
    h = round(lg.height * width / lg.width)
    return lg.resize((width, h), Image.LANCZOS)

def two_lines(words):
    """Longer names go on two balanced lines."""
    if len(words) < 3: return words
    cuts = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1, len(words))]
    return list(min(cuts, key=lambda c: max(len(c[0]), len(c[1]))))

def agent_card(photo, cutout, name, role):
    # left: text block over dark photo; right: full-bleed portrait panel with a gold divider
    PX=730; PW=W-PX
    bg = grade(cover(photo), dark=0.72, center=0.2)
    out = bg.copy(); 
    a=np.asarray(out).astype(np.float32)
    # portrait panel backdrop: soft charcoal to black
    yy,xx=np.mgrid[0:H,0:PW]
    r=np.clip(1-np.sqrt(((xx-PW/2)/(PW*.75))**2+((yy-H*.4)/(H*.7))**2),0,1)[...,None]
    a[:,PX:]=BLACK*(1-r)+np.array([74,74,82],np.float32)*r
    out=Image.fromarray(a.astype(np.uint8)).convert("RGBA")
    cut=Image.open(cutout).convert("RGBA")
    if cut.getchannel("A").getextrema()[0] > 250:
        # ordinary photo with its own background: fill the whole panel, keep the head in frame
        s=max(H/cut.height,PW/cut.width)
        cut=cut.resize((max(PW,round(cut.width*s)),max(H,round(cut.height*s))),Image.LANCZOS)
        l=(cut.width-PW)//2; t=int((cut.height-H)*0.15)
        out.alpha_composite(cut.crop((l,t,l+PW,t+H)),(PX,0))
    else:
        cut=cut.crop(cut.getchannel("A").getbbox())
        s=max(590/cut.height,(PW+12)/cut.width)
        cut=cut.resize((round(cut.width*s),round(cut.height*s)),Image.LANCZOS)
        al=np.asarray(cut.getchannel("A")).astype(float); top=al[:int(al.shape[0]*.3)]
        hx=(top.sum(0)*np.arange(cut.width)).sum()/top.sum()  # head centre
        l=int(min(max(hx-PW/2,6),cut.width-PW-6)) if cut.width>PW+12 else (cut.width-PW)//2
        cut=cut.crop((l,0,l+PW,min(cut.height,H-38)))
        out.alpha_composite(cut,(PX,H-cut.height))
    out=out.convert("RGB")
    grad_bar(out,PX-3,0,5,H,GOLD_A,GOLD_B)
    # text block, larger
    cx=PX//2; lg=logo(420); d=ImageDraw.Draw(out); words=two_lines(name.upper().split())
    f=font(82,"SemiBold")
    while max(text_width(d,w,f,7) for w in words)>(470 if max(len(w) for w in words)<14 else 610): f=font(f.size-2,"SemiBold")
    fr=font(34,"Medium"); nb=d.textbbox((0,0),"H",font=f); rb=d.textbbox((0,0),"H",font=fr)
    ch=nb[3]-nb[1]; lh=int(ch*1.5); rh=rb[3]-rb[1]
    total=lg.height+34+4+38+ch+lh*(len(words)-1)+34+rh+28+5; y=(H-total)//2
    out.paste(lg,(cx-lg.width//2,y),lg); y+=lg.height+34
    grad_bar(out,cx-85,y,170,4,GOLD_A,GOLD_B); y+=42
    for i,w in enumerate(words): draw_tracked(out,w,f,cx,y-nb[1]+i*lh,7)
    y+=lh*(len(words)-1)+ch+34
    draw_tracked(out,role.upper(),fr,cx,y-rb[1],10,grad=(GOLD_A,GOLD_B)); y+=rh+28
    grad_bar(out,cx-34,y,68,5,RED_A,RED_B)
    return out

if __name__ == "__main__":
    # usage: link_card.py <photo> <name> <role> <out.jpg>
    photo, name, role, dest = sys.argv[1:5]
    im = agent_card(PHOTO, photo, name, role)
    q = 90
    while True:
        im.save(dest, "JPEG", quality=q, optimize=True, progressive=True, subsampling=0)
        if os.path.getsize(dest) < 300 * 1024 or q < 70: break
        q -= 3
