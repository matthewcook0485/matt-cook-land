"""Canton supplemental roofs supported by both the 2025 and 2022 views.

The editable buildings are approximate rectangles fitted to the two views
and alternate-extract records. Facade details are scenic interpretations.
"""
import json
from math import pi
from kit import Mesh
from land import ROOT
from landmarks import Frame

# IL DNR OBJECTID, center east and north, rotation, width, depth, height,
# roof color, wall color, building-class cells, cells inside the candidate.
ROOFS = [
    (2068989, -3640.4, 1225.7, .785, 12.88, 12.77, 3.6, 'c7cacc', 'c1b6a0', 2, 72),
    (2072006, -3530.8, 1128.3, 0, 9.06, 9.10, 4.0, '929ea6', 'c3c6c7', 1, 36),
    (2076032, -3617.4, 1284.4, pi/2, 20.32, 9.31, 4.4, '298599', 'bacacd', 13, 98),
    (2061885, 2710.1, -2.3, 0, 9.07, 10.32, 3.6, '54505a', 'a8b2ac', 42, 42),
    (2063561, 2231.7, -65.1, .955, 17.80, 4.20, 3.4, 'cac6c1', 'cfb593', 27, 33),
    (2079435, 4964.9, 1894, .282, 7.52, 5.63, 3.2, '909991', 'ae9673', 14, 19)
]


def roof(item):
    number, x, y, angle, w, d, h, top, wall, support, total = item
    key = 'IL' + str(number)
    m = Mesh('Outline ' + key)
    f = Frame(m, x, y, angle)
    outline = [[round(v, 3) for v in f.xy(i*w/2, j*d/2)]
               for i, j in [(-1,-1), (1,-1), (1,1), (-1,1)]]
    eave = h - min(.64, d*.089)
    f.box(0, 0, (eave-1.1)/2, w, d, eave+1.1, 'siding:'+wall)
    f.box(0, 0, -.244, w+.035, d+.035, 1.068, 'concrete:817d76')
    dark = 'metal:374455'
    trim = 'metal:e6dfcf'
    for turn in (0, pi):
        g = f.local(0, 0, turn, f.datum)
        a, b = w/2+.19, d/2+.19
        g.panel([(-a,-b,eave), (a,-b,eave), (a,0,h), (-a,0,h)], 'roof:'+top)
        g.panel([(w/2,-d/2,eave), (w/2,d/2,eave), (w/2,0,h)], 'siding:'+wall)
        g.box(0, -b, eave-.058, 2*a, .092, .144, dark)
        g.beam((a,-b,eave), (a,0,h), .069, trim)
        g.beam((a,0,h), (a,b,eave), .069, trim)
        for i in (-1,1):
            g.box(i*(w/2-.11), -d/2, eave*.5, .133, .13, eave+.28, trim)
    f.box(0, 0, h, w+.39, .18, .091, dark)
    # The photos establish the broad roof shapes. Openings below are inferred.
    wide = x < 0
    if wide:
        n = 2 if w>16 else 1
        for i in range(n):
            u = ((i+.5)/n-.5)*w
            bw = .69*w/n
            t = eave-.42
            f.box(u, -d/2-.038, t/2, bw+.19, .096, t+.117, dark)
            f.box(u, -d/2-.097, t/2, bw, .046, t, 'metal:dcdcd6')
            for j in range(5):
                f.box(u, -d/2-.131, t*(j+1)/6, bw, .024, .021, 'metal:959698')
            for j in range(4):
                f.box(u+(j-1.5)*bw*.227, -d/2-.143, t*.652, bw*.173, .036, .317, 'glass:455666')
    else:
        f.box(-w*.285, -d/2-.035, 1.13, 1.17, .162, 2.26, trim)
        f.box(-w*.285, -d/2-.122, 1.126, .989, .07, 2.116, dark)
        f.box(-w*.285, -d/2-.164, 1.624, .658, .04, .722, 'glass:526677')
        for side in (-1,1):
            g = f.local(0, 0, 0 if side<0 else pi, f.datum)
            for j in range(2 if w<10 else 4):
                u = w*(.091+j*.101) if w>10 else w*(.049+j*.212)
                g.box(u, -d/2-.039, 1.501, 1.36, .12, 1.314, trim)
                g.box(u, -d/2-.112, 1.501, 1.204, .04, 1.141, 'glass:405467')
                g.box(u, -d/2-.15, 1.501, .043, .04, 1.148, trim)
                g.box(u, -d/2-.15, 1.501, 1.213, .04, .044, trim)
    # Glazed ribbons face the gables, with a weather hood over the service door.
    for turn in (-pi/2, pi/2):
        g = f.local(0, 0, turn, f.datum)
        count=max(1,int(d/3.2))
        for j in range(count):
            u=((j+.5)/count-.5)*d
            g.box(u,-w/2,1.56,1.51,.15,1.31,trim)
            g.box(u,-w/2-.078,1.57,1.34,.034,1.12,'glass:354758')
            g.box(u,-w/2-.11,1.62,1.37,.056,.067,dark)
            g.box(u,-w/2-.11,.93,1.57,.185,.09,dark)
        g.box(0,-w/2-.034,eave+.13,.61,.092,.2,dark)
    g=f.local(0,0,pi if wide else 0,f.datum)
    u=-w*.285
    if wide:
        g.box(u,-d/2-.02,1.1,1.17,.165,2.25,trim)
        g.box(u,-d/2-.122,1.09,.98,.074,2.18,dark)
        g.box(u,-d/2-.164,1.58,.69,.04,.65,'glass:526677')
    g.box(u+.36,-d/2-.216,1,.075,.12,.18,'metal:b9925c')
    g.box(u+.84,-d/2-.08,1.86,.17,.16,.32,dark)
    g.box(u+.84,-d/2-.165,1.86,.12,.07,.22,'light:ffd198')
    g.box(u,-d/2-.44,2.38,2.31,.92,.14,dark)
    g.box(u,-d/2-.48,2.46,2.36,1.05,.045,trim)
    g.box(u,-d/2-.54,-.28,1.68,1.14,.73,'concrete:aaa196')
    g.strip(u,-d/2-2.41,1.45,3,.046,'concrete:c6bba8')
    obj = m.finish()
    obj['art_use']='industrial' if wide else 'lake' if x>3500 else 'residential'
    obj['exterior_only']=True
    obj['external_id'] = key
    obj['survey_support'] = support
    return dict(id=key, p=outline, h=h, front=0, status='inferred',
                source='alternate-extract.md',
                confidence='visible roof, sparse height support' if support<15 else 'visible roof and height support',
                note=f'Illinois DNR Microsoft {number}. USDA NAIP 2025 roof, 2022 3DEP building grid {support}/{total} cells. Approximate placement and height. Openings inferred.')


def build():
    rows = [roof(item) for item in ROOFS]
    (ROOT/'additions.json').write_text(json.dumps(rows,indent=2)+'\n', encoding='utf8')
