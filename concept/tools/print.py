"""Create a letter landscape PDF from the timeline generator's SVG primitives."""
import xml.etree.ElementTree as xml
from pathlib import Path
import pymupdf as pdf
import re,sys
base=Path(__file__).resolve().parents[1]/'assets'
root=xml.parse(base/'Shorts-Farm-Timeline.svg').getroot()
out=pdf.open()
page=out.new_page(width=792,height=612)
fontroot=Path('/System/Library/Fonts/Supplemental')
fonts={k:pdf.Font(fontfile=str(fontroot/(v+'.ttf'))) for k,v in [('body','Arial'),('strong','Arial Bold'),('heading','Georgia')]}
def rgb(c):
    if c=='none':return None
    return tuple(int(c[i:i+2],16)/255 for i in (1,3,5))
for el in root.iter():
    a=el.attrib
    def n(k):return float(a.get(k,0))/2
    tag=el.tag.split('}')[-1]
    fill=rgb(a.get('fill','none'))
    stroke=rgb(a.get('stroke','none'))
    w=n('stroke-width')
    if tag=='rect':
        x,y=n('x'),n('y')
        page.draw_rect((x,y,x+n('width'),y+n('height')),color=None,fill=fill,width=0)
    if tag=='circle':
        page.draw_circle((n('cx'),n('cy')),n('r'),fill=fill,color=stroke,width=w)
    if tag=='path':
        shape=page.new_shape()
        for op,coords in re.findall(r'([a-zA-Z])([^a-zA-Z]*)',a['d']):
            v=[float(c)/2 for c in coords.split()]
            if op=='M':p=pdf.Point(*v)
            if op=='L':p=shape.draw_line(p,pdf.Point(*v))
            if op=='v':p=shape.draw_line(p,p+pdf.Point(0,v[0]))
            if op=='C':p=shape.draw_bezier(p,pdf.Point(*v[:2]),pdf.Point(*v[2:4]),pdf.Point(*v[4:]))
            if op=='q':
                mid=p+pdf.Point(*v[:2])
                p=shape.draw_curve(p,mid,p+pdf.Point(*v[2:]))
            if op=='t':p=shape.draw_curve(p,p+(p-mid),p+pdf.Point(*v))
        shape.finish(color=stroke,width=w,lineCap=1,lineJoin=1,closePath=False)
        shape.commit()
    if tag=='text':
        f=fonts['heading' if a['font-family']=='Georgia' else 'strong' if a['font-weight']=='700' else 'body']
        size=n('font-size')
        tw=pdf.TextWriter(page.rect)
        dx=n('letter-spacing')
        width=f.text_length(el.text,fontsize=size)+(len(el.text)-1)*dx
        x=n('x')-width*{'start':0,'middle':.5,'end':1}[a['text-anchor']]
        y=n('y')
        for part in (el.text if dx else [el.text]):
            tw.append((x,y),part,font=f,fontsize=size)
            x+=f.text_length(part,fontsize=size)+dx
        tw.write_text(page,color=fill)
page.insert_link({'kind':pdf.LINK_URI,'from':pdf.Rect(587,578,767,603),'uri':'https://portofpt.com/bids-rfps-rfqs/'})
out.set_metadata({'title':'Short’s Family Farm | Productive Floodplain Design Concept','subject':'RFP schedule and proposed field pilot'})
out.subset_fonts()
out.save(base/'Shorts-Farm-Timeline.pdf',garbage=4,deflate=True)
