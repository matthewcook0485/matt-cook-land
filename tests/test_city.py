import unittest,sys,struct,json
sys.path.insert(0,'scripts/build-city')
from gis import *
root=Path('public/city')
class TestCity(unittest.TestCase):
    def test_coordinates(self):
        self.assertEqual(project(lon,lat),(0,0))
        self.assertAlmostEqual(project(lon+.001,lat)[0],84.69,delta=.1)
        self.assertAlmostEqual(project(lon,lat+.001)[1],-111.04,delta=.1)
    def test_graph(self):
        g=json.loads((root/'road-graph.json').read_bytes())
        self.assertTrue({'North Main Street','East Chestnut Street','East Elm Street','East Locust Street'}<={s['name'] for s in g['segments']})
        for l in g['lanes']:
            self.assertGreaterEqual(len(l['points']),2)
    def test_borders(self):
        meta=json.loads((root/'manifest.json').read_bytes())
        grids={}
        for chunk in meta['chunks']:
            b=(root/f"colliders/col_{chunk['id']}.bin").read_bytes()
            magic,cx,cz,n,hulls=struct.unpack_from('<4siiII',b)
            self.assertEqual((magic,n,hulls),(b'MCL1',33,chunk['hulls']))
            grids[cx,cz]=np.frombuffer(b,dtype='<f4',count=n*n,offset=20).reshape(n,n)
            off=20+4*n*n
            for i in range(hulls):
                lo,hi,m=struct.unpack_from('<ffI',b,off)
                self.assertLess(lo,hi)
                self.assertGreaterEqual(m,3)
                off+=12+8*m
            self.assertEqual(off,len(b))
        for (x,z),grid in grids.items():
            self.assertTrue(np.isfinite(grid).all())
            if (x+1,z) in grids:np.testing.assert_array_equal(grid[:,-1],grids[x+1,z][:,0])
            if (x,z+1) in grids:np.testing.assert_array_equal(grid[-1],grids[x,z+1][0])
        self.assertEqual(grids[0,0][0,0],0)
        self.assertGreaterEqual(len(grids),16)
