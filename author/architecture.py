"""Shared design rules for Canton exterior meshes and street-facing grounds.

Uses are fictional visual cues, never additions to the address or survey ledger.
Only the normalized outline record is needed, so generation order does not matter.
"""
from math import dist
from random import Random


CIVIC = {706, 791, 1002, 1266, 1478, 1606, 1614, 1642, 1843, 2189, 2201,
         2565, 2946, 2948, 3227, 3540, 3603, 4283, 4483, 4775, 5959, 7759, 7894}
WORKS = {860, 966, 1868, 2433, 3252, 3469, 4900, 5596, 6309, 6417}


def _area(p):
    return abs(sum(x*v-y*u for (x,y),(u,v) in zip(p,p[1:]+p[:1]))*.5)


def classify(b):
    """Identify the scenic palette and use, with specific landmarks taking precedence."""
    i = b['id']
    p = b['p']
    x, y = p[0]
    if i in (29,3782,4616) or b.get('clearance') and i not in (4900,1979,5815):
        return 'canopy'
    if i in CIVIC:
        return 'civic'
    if i in WORKS:
        return 'industrial'
    if isinstance(i,str):
        return 'industrial' if x<0 else 'lake' if x>3500 else 'residential'
    area = _area(p)
    if 'facade' not in b:
        if b.get('name'):
            return 'shop'
        if area>375 or 'parts' in b or 'deck' in b:
            # North Main, the square and the Locust/Elm strips favor shops.
            if abs(x)<235 and y>-330 or -150<y<360 and abs(x)<1850:
                return 'shop'
            if 300<x<1150 and y<-140 or area>800 or abs(x)>2200:
                return 'industrial'
            return 'shop' if i%3 else 'industrial'
        if area<65 and b['h']<4.65:
            return 'shed'
    return 'lake' if x>3500 and 150<y<2550 else 'residential'


def openings(b):
    """A list of opening symbols and fractional stations for the primary wall."""
    f = b.get('facade')
    if f:
        row = list(f['front'])
        at = f.get('frontAt',[])
        return row, [at[k] if k<len(at) else (k+.5)/len(row) for k in range(len(row))]
    use = classify(b)
    if use=='shed':
        return ['g'], [.5]
    if use not in ('residential','lake'):
        return ['d'], [.5]
    p, j = b['p'], b['front']
    width = dist(p[j],p[(j+1)%len(p)])
    r = Random(b['id'])
    if width<3.55:
        row = ['d']
    elif width<7.1:
        row = ['d','w' if width<4.7 else r.choice(['ww','w','p'])]
    elif width<12.2:
        row = r.choice([['ww','d','w'],['w','d','ww'],['d','p','w'],['w','d','w'],
                        ['ww','d','ww'],['w','w','d']])
    elif width<17:
        row = r.choice([['w','ww','d','g'],['ww','d','w','g'],['w','d','ww','ww'],
                        ['w','d','w','p'],['w','w','d','g']])
    else:
        row = r.choice([['ww','ww','d','w','g'],['w','w','d','p','g'],
                        ['w','d','ww','w','ww'],['w','ww','w','d','g']])
    if r.randrange(2):
        row = row[::-1]
    return row, [(k+.5)/len(row) for k in range(len(row))]


def entrance(b):
    row, at = openings(b)
    return at[row.index('d')] if 'd' in row else .5


def garage(b):
    row, at = openings(b)
    if 'g' in row and 'garageEdge' not in b.get('facade',{}):
        return at[row.index('g')]
    return None
