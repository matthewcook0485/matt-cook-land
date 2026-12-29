"""Canton v33. Street fittings and specialty shop details. No source images.
blender -b --factory-startup --python-exit-code 1 --python tools/frontage.py -- ../research
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from kit import *

ink,gold,ivory,red='272527','d6ad66','fff3dc','bb2d22'
# Spun enamel shade on a swept bracket
box((0,-.04,0),(.14,.08,.25),ink)
for a,b in zip([(0,0,.04),(0,-.18,.22),(0,-.35,.24),(0,-.51,.18)],[(0,-.18,.22),(0,-.35,.24),(0,-.51,.18),(0,-.55,.036)]):
    rod(a,b,.025,ink,6,caps=False)
for z,h,r,R,c in [(.06,.13,.056,.053,gold),(-.043,.06,.185,.056,'243534'),(-.062,-.043,.19,.19,ink),(-.076,-.062,.153,.153,ivory),(-.13,-.076,.044,.077,'ffdb82')]:
    rod((0,-.55,z),(0,-.55,h),r,c,10,R)
finish("front-shade",0)
# Porcelain barber pole, spiral enamel and brass ferrules
for h in [-.44,.44]:
    box((0,-.166,h),(.107,.345,.086),ink)
    for z,r,c in [(0,.143,ink),(.046,.156,gold),(.092,.118,ink)]:
        t=h+z*(1 if h>0 else -1)
        rod((0,-.35,t-.024),(0,-.35,t+.024),r,c,12)
for j in range(12):
    def p(k,n):
        a=tau*k/12
        return .119*cos(a),-.35+.119*sin(a),.202*(n+k/12)
    for n in range(-4,3):
        def clip(pt):return *pt[:2],max(-.418,min(.418,pt[2]))
        ring=list(map(clip,[p(j,n),p(j+1,n),p(j+1,n+1),p(j,n+1)]))
        if len(set(ring))==4:face(ring,[red,ivory,'255289',ivory][n%4])
finish("front-barber",1)
# Recessed optical sign
for m in [-1,1]:
    for i in range(14):
        def p(k):return m*.56+.455*cos(k*tau/14),0,.324*sin(k*tau/14)
        rod(p(i),p(i+1),.047,gold,5,caps=False)
    rod((m*.98,0,.1),(m*1.17,0,.17),.052,gold)
rod((-.11,0,.068),(.11,0,.068),.043,gold)
finish("front-lenses",3)
# Outdoor power equipment with treaded wheels, cutting deck and push bail
for side in [-1,1]:
    for x,r in [(-.345,.14),(.369,.095)]:
        y=side*.309
        rod((x,y-.064,r),(x,y+.064,r),r,ink,10)
        rod((x,y-.071,r),(x,y+.071,r),r*.59,'bcbcb0',9)
    pts=[(-.288,side*.23,.16),(-.726,side*.247,.78),(-1.096,side*.247,.985)]
    for a,b in zip(pts,pts[1:]):rod(a,b,.018,ink)
rod((-1.096,-.26,.985),(-1.096,.26,.985),.024,ink)
box((0,0,.126),(.92,.55,.135),'dc511c')
box((-.46,0,.323),(.37,.48,.242),'343637')
rod((.037,0,.184),(.037,0,.399),.213,ink,9,.175)
rod((.037,0,.399),(.037,0,.439),.161,'cc4218',9)
for x in range(-2,4):box((x*.044,-.191,.307),(.014,.022,.1),'737876')
finish("front-mower",6)
# Nesting wire market trolley with red handle
for j in [-1,1]:
    for i in [-1,1]:
        x=i*.358
        rod((x,j*.224-.024,.083),(x,j*.224+.024,.083),.066,ink,7)
        rod((x,j*.224,.109),(x*.9,j*.224,.236),.021,'787a7d',5)
    rod((-.35,j*.22,.206),(.38,j*.22,.206),.023,'8e9293')
    rod((-.28,j*.22,.203),(-.464,j*.272,1.016),.022,'b2b5b4')
    for i in range(7):
        x=-.376+i*.14
        rod((x*.8,j*.218,.446),(x,j*.247,.882),.011,'909395',4,caps=False)
for k in range(4):
    z=.45+k*.144
    for x in (-.367,.47):
        rod((x,-.232,z),(x,.232,z),.014,'b2b5b4',4)
    for j in (-1,1):rod((-.39,j*.23,z),(.49,j*.23,z),.014,'a3aaa9',4)
rod((-.464,-.299,1.016),(-.464,.299,1.016),.037,red)
finish("front-cart",8)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-frontage.blend'),compress=True)
