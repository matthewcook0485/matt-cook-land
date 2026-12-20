"""Grounds of Canton High School. Control points read from the 2025 aerial.

Coordinates are east/north metres in the city frame. Keep the building outline
and mapped street edges authoritative where the three datasets disagree.
"""
from math import dist
import json

from kit import Tiles
from land import ROOT, data, drape, surface, _band, _line, _stations, _shift

DRIVE = 'asphalt:#777673'
LOT = 'asphalt:#797a79'
COURT = 'concrete:#b7b2a6'
WALK = 'concrete:#d0c9b7'
JOINT = '#948d80'
CURB = 'concrete:#e0d7c4'
WHITE = '#ebeadb'
GOLD = '#e3b94e'


def frame(a, b, t):
    """Station along the facade, with positive distance away from the wall."""
    x, y = (u+(v-u)*t for u, v in zip(a,b))
    dx, dy = ((v-u)/dist(a,b) for u, v in zip(a,b))

    def station(along, out):
        return x+dx*along+dy*out, y+dy*along-dx*out
    return station


def rim(m, pts):
    _band(m, pts, -.095, .095, .054, CURB)


def walk(m, pts, width, h=.062):
    """Slab path with joints that follow terrain, including at changes in grade."""
    r = width/2
    _band(m, pts, -r, r, h, WALK)
    for x,y,dx,dy in _stations(pts,1.7,1.95,.36):
        _line(m, (x-dy*r,y+dx*r), (x+dy*r,y-dx*r), .038, h+.009, JOINT)


def landing(m, at, depth):
    """Paving under the full 15.4 m canopy, including its outer columns."""
    drape(m, [at(-8,0),at(8,0),at(8,depth),at(-8,depth)], .074, WALK)
    for i in range(-3,4):
        _line(m,at(2*i,.02),at(2*i,depth),.04,.083,JOINT)
    for j in range(1,3):
        d = depth*j/3
        _line(m,at(-8,d),at(8,d),.04,.083,JOINT)
    # Inlaid bands and doormats are design details, not resolved in NAIP.
    for side in (-1,1):
        _line(m,at(side*7.65,.1),at(side*7.65,depth-.25),.22,.086,'#655065')
        _line(m,at(side*7.65,depth-.25),at(side*3,depth-.25),.22,.086,'#655065')
        _line(m,at(side*7.5,depth-.48),at(side*3,depth-.48),.09,.086,GOLD)
        _line(m,at(side*1.15,1.02),at(side*5.75,1.02),1.12,.092,'#45424b')


def row(m, x, y, count, depth, pitch=2.68):
    """Illustrative stall spacing inside a row seen in the aerial."""
    for i in range(count+1):
        u=x+i*pitch
        _line(m,(u,y),(u,y+depth),.104,.051,WHITE)


def west_and_south(m,p):
    # The west canopy is 81% along the two-storey section before the fan.
    west = frame(p[9],p[10],.81*(p[9][1]-1366)/(p[9][1]-p[10][1]))
    south = frame(p[13],p[14],.5)
    hall = frame(p[15],p[16],0)
    landing(m,west,4.5)
    landing(m,south,5.25)

    # N Main curves around the northwest corner of the drive. Form both
    # shoulders from the existing fitted road and leave its sidewalk uncut.
    main = next(r for r in data['roads'] if r['id']=='15553977-0-0')
    def edge(w):
        a,b,c,d = _shift(main['p'],-w)[4:8]
        def cut(a,b,y):
            return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]), y
        return [cut(a,b,1306.7), b, c, cut(c,d,1319.6)]
    w = main['w']
    surface(m,[edge(w)+edge(w+main['walk'][0]/10-.73)[::-1]],.032,DRIVE)
    mouth=edge(w+main['walk'][0]/10+.73)

    # Continuous west loop and south drive. The narrow leaves of lawn are
    # actual openings so the city ground remains visible between the curbs.
    lower = [(-44.5,1301.8),(-44.4,1276.1),(89,1276.45),(89,1289),
             (87.8,1291),(83.6,1293.2),(81.7,1298.6),
             hall(45.18,2.65), hall(0,2.65),
             south(2.1,24.3),south(-2.1,24.3),
             (21.9,1314.2),(18.5,1311.7),(14.1,1311.5),
             (11.7,1313.4),(11.2,1323.8),(-.5,1323.85),(-1.8,1317),
             (-40.8,1316.35),(-43.2,1317.3),(-44.5,1319.2),(-44.2,1321.2)]
    loop = [(-31.9,1328.6),(-26.3,1332.9),(-21.8,1339.3),(-21,1345.6),
            (-22.5,1351.2),(-21.6,1353.3),west(26.8,4.5),west(8,4.5),
            west(-2,4.5),(-30.9,1379.8),(-34,1380),(-38.5,1379.2),
            (-43.2,1376.4),(-46.1,1372.2),(-47.1,1367.8),(-46.6,1363.6),
            (-42.1,1352.5),(-40.6,1347),(-41,1342.4),(-43.7,1338.4),
            (-58.1,1329.2),(-61.8,1325.4),(-63.4,1321),(-64.6,1319.6)]
    islands = [
        [(-38.5,1366.4),(-37.4,1369.6),(-34.8,1371.1),(-31.4,1370.8),
         (-29,1368.2),(-26.9,1361.6),(-27.5,1359.4),(-29.3,1358.5),
         (-36.2,1363.4)],
        [(-56.4,1318.7),(-54,1321.5),(-50.8,1321.8),(-46.7,1319.2),
         (-44.9,1316.8),(-44.8,1311.3),(-49.7,1311.6),(-54,1313.5),(-56,1316.1)],
        [(32.1,1293.1),(32.4,1298.4),(34.4,1302.2),(37.7,1303.9),
         (42.9,1303.9),(48.7,1302.3),(75.8,1291.7),(75.6,1290.2),
         (59,1290.2),(59,1295.6),(37.8,1295.6),(37.8,1290.2),(34.5,1290.4)]
    ]
    outline = [*lower,*loop,*mouth[::-1]]
    surface(m,[outline,*islands],.032,DRIVE)
    for r in islands:
        rim(m,r+[r[0]])
    rim(m,loop[8:])
    rim(m,lower[:6])
    rim(m,lower[10:]+loop[:7])

    # Parking bays with paired centre rows and a break for the south entry.
    row(m,-42.2,1276.85,48,5.12)
    row(m,-35.0,1295.5,20,5.1)
    row(m,-35.0,1295.5,24,-5.1)
    _line(m,(-35,1295.5),(29.32,1295.5),.112,.051,WHITE)
    row(m,-41.7,1315.9,14,-5.03)
    row(m,.1,1323.44,4,-5.14)
    row(m,38.15,1295.28,7,-5)
    # Southern entrance forecourt narrows to a walkway between the wings.
    spans = [(5.25,8),(10.7,3.9),(18.2,2.1),(24.3,2.1)]
    for (d1,w1),(d2,w2) in zip(spans,spans[1:]):
        drape(m,[south(-w1,d1),south(w1,d1),south(w2,d2),south(-w2,d2)],.074,WALK)
        for j in range(1,4):
            d,w = d1+(d2-d1)*j/3,w1+(w2-w1)*j/3
            _line(m,south(-w,d),south(w,d),.043,.084,JOINT)
        _line(m,south(0,d1),south(0,d2),.04,.084,JOINT)
    for j in range(13):
        d=24.92+j*.9
        _line(m,south(-1.84,d),south(1.84,d),.43,.055,WHITE)
    # Sidewalk follows the gym's long slanted southern wall.
    drape(m,[hall(0,0),hall(45.18,0),hall(45.18,2.65),hall(0,2.65)],.063,WALK)
    for j in range(1,22):
        _line(m,hall(j*2.05,.01),hall(j*2.05,2.65),.04,.076,JOINT)
    walk(m,[south(1.4,22.9),hall(.5,1.4)],2.45,.066)
    walk(m,[(1.3,1323.65),(1.3,1328.85)],2.5)
    walk(m,[(10,1323.65),(10,1326.34)],1.9)
    walk(m,[west(45.5,2.25),(-18.4,1337.8),(-23.4,1333.5),(-34.8,1316.38)],1.45,.065)
    walk(m,[(-57.45,1285.95),(-44.63,1301.89)],1.4)

    # Continue the west frontage paving down to the loop exit and taper.
    drape(m,[west(8,0),west(26.8,0),west(26.8,4.5),west(8,4.5)],.074,WALK)
    for i in range(9):
        s=10+i*2
        _line(m,west(s,.05),west(s,4.48),.04,.083,JOINT)
    walk(m,[west(26.8,2),west(55.85,2),(-.35,1322.6)],1.55)
    for i in range(6):
        d=4.92+.83*i
        _line(m,west(4.2,d),west(7.5,d),.41,.055,WHITE)


def service(m,p,addition):
    # East apron, First Avenue bus turnaround and service lane from Linden.
    # Stop at the exact road cap and outside the two existing sidewalks.
    avenue = next(r for r in data['roads'] if r['id']=='15569935-0-0')
    w=avenue['w']
    end=frame(*avenue['p'][-2:],1)
    bend=_shift(avenue['p'],w+2.05)
    turn = [end(.75*w,w), end(.75*w,-w), end(-6.5,-w),end(-6.5,-w-2.05),
            bend[2],bend[1],(112,1280.3),(100.8,1280.3),(100,1293.6),
            (97,1306.4),(92.4,1317.8),(92.7,1324.7),(95.6,1330.6),
            (101.4,1333.8),(109.9,1332.6),(116.5,1329.3),(121.2,1321.5),
            (125.7,1319),(130.4,1319)]
    centre = [(109.8,1290.1),(107.4,1292.1),(104.6,1298.4),(98.5,1320.4),
              (99.1,1327.5),(102.1,1330.1),(108.6,1329.2),(112.9,1325.2),
              (113.1,1314.8),(112.4,1293.4)]
    surface(m,[turn,centre],.032,LOT)
    rim(m,centre+[centre[0]])
    rim(m,turn[6:17])
    walk(m,[(99.7,1332.35),(90.8,1335.42)],1.53,.065)
    walk(m,[(90.8,1335.42),(101,1339.05),(123.5,1348.4),(134.2,1345.2)],1.53)

    # The rectangular hardstand east of the gym has a lighter finish in NAIP.
    hardstand = [(130.4,1317.3),(181.6,1317.5),(182.9,1373.1),
                 (139.4,1373.3),(138,1379.4),(130.4,1383.2),
                 (113,1393.2),(105,1404.2),(106,1419),(115.9,1432.5),
                 (115.3,1467.09),(110.4,1466.98),(110.6,1433.9),
                 (102.1,1420.4),(80.6,1428.1),addition[6],addition[5],addition[4],
                 p[22],p[21],p[20],(124.2,1350),(132.3,1346.4),(132.1,1322.1)]
    surface(m,[hardstand],.041,COURT)
    for x in range(138,182,6):
        _line(m,(x,1317.6),(x,1373),.049,.056,JOINT)
    for y in range(1323,1373,6):
        _line(m,(132.4,y),(181.55,y),.049,.056,JOINT)
    # Large eastern lot. Leave the median along First Avenue unpaved.
    apron = [hardstand[0],hardstand[1],hardstand[2],(208.9,1372.8),
             (208.6,1222.6),(127.29,1221.7),(127.56,1231.2),(129.5,1231.4),
             (129.5,1302.8),(127.16,1303.1),(127.27,1306.83),
             end(-6.5,w),end(.75*w,w),(130.4,1319)]
    surface(m,[apron],.032,LOT)
    rim(m,apron[3:5])
    # Faint parallel seams across the open asphalt, and a contrasting band
    # alongside the concrete forecourt. No stalls inferred on the open pad.
    for x in (135.4,151.2,167.1,183.6,200.4):
        _line(m,(x,1223.4),(x+.3,1316.1),.074,.043,'#696969')
    _line(m,(198,1320.4),(198.45,1371.7),.66,.045,'asphalt:#636466')
    # A walkway leaves the lot for the existing stadium. Its branch stops
    # short of the track, which is already modeled in the landmarks scene.
    walk(m,[(208.7,1311.75),(262.35,1311.75)],1.92)
    walk(m,[(230.4,1311.75),(229.2,1287.9),(225.3,1281.2)],1.73,.065)
    walk(m,[(208.4,1310.35),(229.8,1296.1)],1.23)
    walk(m,[(81.1,1427.45),(104.4,1466.46)],1.58)
    gym = frame(p[16],p[17],0)
    walk(m,[(90.8,1335.42),gym(-1.4,1.02),frame(p[15],p[16],1)(-.43,1.42)],1.52,.064)


def north(m,p):
    # The north lawn paths meet the existing Linden and Main sidewalks.
    walk(m,[(-97.164,1456.5),(-60,1456.92),(-4,1457.1),(3.6,1440.5)],1.49)
    walk(m,[(-38.6,1466.775),(-38.6,1456.86),(-33.1,1443.54)],1.52,.065)
    end=frame(p[30],p[0],.93)
    walk(m,[(-33.35,1444.43),(-22.5,1446.6),(3.6,1440.5),end(0,2.65)],1.23,.066)
    walk(m,[(-59.3,1456.7),(-59.3,1448.5)],1.5)
    drape(m,[(-61.6,1446.6),(-56.8,1446.6),(-56.8,1450.65),(-61.6,1450.65)],.072,COURT)
    walk(m,[end(0,2.65),end(0,0)],1.6,.068)


def build():
    b=next(b for b in json.loads((ROOT/'buildings.json').read_text()) if b['id']==1614)
    p,addition=b['parts']
    m=Tiles('CHS grounds')
    west_and_south(m,p)
    service(m,p,addition)
    north(m,p)
    m.finish()
