"""Receiver checks with an anonymous tetrahedron, cube and two planes."""
from pathlib import Path
import base64
import csv
import json
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
import validate_property as gate


def fixture():
    # Runs in a factory-started Blender process only. No code from a delivery.
    import bpy
    root=Path(sys.argv[-1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    material=bpy.data.materials.new('Neutral')
    for name,pos in [('A',(0,0,0)),('B',(2,3,1))]:
        empty=bpy.data.objects.new(name,None)
        scene.collection.objects.link(empty)
        empty.location=pos
    for name,tag,lod in [('Cube','exterior','near'),('Tetra','exterior','far'),
                         ('Fine','grounds','near'),('Coarse','grounds','far'),('Solid','collision',None)]:
        if tag=='grounds':
            bpy.ops.mesh.primitive_plane_add(size=4)
        elif name=='Tetra':
            bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.8,depth=2,location=(0,0,1))
        else:
            bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,1))
        obj=bpy.context.object
        obj.name=name
        obj['mcl_tag']=tag
        if lod: obj['mcl_lod']=lod
        obj.data.materials.append(material)
        bpy.ops.object.modifier_add(type='TRIANGULATE')
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'source.blend'))
    def export(name):
        bpy.ops.export_scene.gltf(filepath=str(root/name),export_format='GLB',export_extras=True,
                                  export_apply=True,export_yup=True)
    export('exchange.glb')
    bpy.data.objects['Tetra'].location.x=.15
    export('changed.glb')
    bpy.data.objects['Tetra'].location.x=0
    # Inert text proves even non-executable embedded source is disallowed.
    bpy.data.texts.new('NotForDelivery').write('# neutral marker')
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'text.blend'))


def fixture_input(path):
    rows=[['canton','D01','t00','P1','B1','1','v1','Demo','private exterior','','F1','reserved']]
    with (path/'registry.csv').open('w',newline='') as f:
        csv.writer(f).writerows([gate.FIELDS+['frontage_id','status'],*rows])
    site=dict(outline_id='1',origin=[0,0,0],bounds=[[-2,-2,0],[2,2,2]],anchors=[
        dict(id='A',lat=40.556415,lon=-90.034846,game=[0,0,0]),
        dict(id='B',lat=40.55644202,lon=-90.03482239,game=[2,3,1])],
        seams=[dict(id='corner',game=[-2,-2,0])],ground=[dict(id='floor',game=[-1,-1,0])],
        tolerance_m=.005,geo_tolerance_m=.01,bounds_tolerance_m=.02,clearance_m=.28,
        collision=dict(blocked=[[0,0,1]],clear=[[1.5,0,1]]),approved_public_interior=False,
        approved_doorways=[],approved_sources=['demo'],reviewed_comparisons=['one','two'])
    m=gate.starter(path/'registry.csv',site,'1')
    m.update(asset_id='demo.asset',revision='r1',bounds=site['bounds'],measured_size_m=[4,4,2],
             counts=dict(triangles=32,materials=1,textures=0),
             elements=[dict(id=name,tag=tag,lod=lod,evidence='inferred',source_ids=['demo'],
                            release_eligible=True,license='Original') for name,tag,lod in
                       [('Cube','exterior','near'),('Tetra','exterior','far'),('Fine','grounds','near'),
                        ('Coarse','grounds','far'),('Solid','collision',None)]],
             sources=[dict(id='demo',title='Neutral sample',license='Original',date='2026-12-20',
                           embedded=True,release_eligible=True)],
             collision=[dict(id='Solid',bounds=[[-1,-1,0],[1,1,2]])],weakest_angle='two',
             route=[dict(id='approach',game=[2,3,1],yaw=0)])
    m['seams'][0]['element']='Fine'
    m['ground'][0]['element']='Cube'
    for lod,n in zip(m['lods'],[14,6]): lod['triangles']=n
    for i,v in enumerate(m['comparisons']):
        v.update(id=['one','two'][i],source_id='demo',eye=[2,(-1)**i*3,1],target=[0,0,0],
                 lens_mm=45,measured_span_m=2)
    return m,site


class Contract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.work=tempfile.TemporaryDirectory()
        cls.root=Path(cls.work.name)
        subprocess.run(['blender','-b','-t','2','-Y','--factory-startup','--offline-mode',
                        '--python-exit-code','1','-P',str(Path(__file__).resolve()),
                        '--',str(cls.root)],check=True,stdout=subprocess.DEVNULL)

    @classmethod
    def tearDownClass(cls):
        cls.work.cleanup()

    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path=Path(temp.name)
        self.m,self.site=fixture_input(self.path)
        self.reg=self.path/'registry.csv'
        self.folder=self.path/'package'
        self.folder.mkdir()
        for name in ['exchange.glb','source.blend']:
            shutil.copy(self.root/name,self.folder/name)
        for name in ['approach.png','return.png']:
            (self.folder/name).write_bytes(base64.b64decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lx5WMAAAAABJRU5ErkJggg=='))
        self.save()

    def save(self):
        for item in self.m['files']:
            file=self.folder/item['path']
            item.update(bytes=file.stat().st_size,sha256=gate.digest(file))
        file=self.folder/'manifest.json'
        file.write_text(json.dumps(self.m))
        self.site['reviewed_manifest_sha256']=gate.digest(file)

    def review(self):
        return gate.review(self.folder,self.reg,self.site)

    def test_clean_blender_and_glb(self):
        report=self.review()
        self.assertEqual('ready-for-integration-qa',report['status'])
        self.assertEqual(5,report['inspection']['matched_meshes'])

    def test_no_handoff_code(self):
        shutil.copy(self.root/'text.blend',self.folder/'source.blend')
        self.save()
        with self.assertRaisesRegex(ValueError,'embedded code'): self.review()

    def test_shape_mismatch(self):
        shutil.copy(self.root/'changed.glb',self.folder/'exchange.glb')
        self.save()
        with self.assertRaisesRegex(ValueError,'GLB triangles'): self.review()

    def test_geometry_seam(self):
        self.m['seams'][0]['game']=self.site['seams'][0]['game']=[0,-2,0]
        self.save()
        with self.assertRaisesRegex(ValueError,'mesh misses'): self.review()

    def test_trust_is_external(self):
        self.site['reviewed_manifest_sha256']=None
        self.assertEqual('blocked',self.review()['status'])

    def test_registry(self):
        with self.reg.open('a') as f:
            f.write(self.reg.read_text().splitlines()[1]+'\n')
        with self.assertRaisesRegex(ValueError,'duplicate frontage'): self.review()

    def test_glb_native_z_direction(self):
        file=self.folder/'exchange.glb'
        raw=file.read_bytes()
        n=struct.unpack_from('<I',raw,12)[0]
        doc=json.loads(raw[20:20+n])
        b=next(node for node in doc['nodes'] if node['name']=='B')
        self.assertEqual([2,1,-3],b['translation'])
        b['translation'][2]=3
        new=json.dumps(doc).encode()
        new+=b' '*(-len(new)%4)
        tail=raw[20+n:]
        file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(new)+len(tail),len(new),b'JSON')+new+tail)
        self.save()
        with self.assertRaisesRegex(ValueError,'GLB anchor orientation'): self.review()

    def test_public_layout_requires_receiver_permission(self):
        self.reg.write_text(self.reg.read_text().replace('private exterior','eligible public interior'))
        self.m['scope']='eligible public interior'
        self.save()
        with self.assertRaisesRegex(ValueError,'interior lacks city approval'): self.review()

    def test_wrong_site(self):
        self.site['district']='D02'
        with self.assertRaisesRegex(ValueError,'differs from registry'): self.review()

    def test_geometry_count(self):
        self.m['counts']['triangles']+=1
        self.save()
        with self.assertRaisesRegex(ValueError,'count mismatch'): self.review()

    def test_unprojected(self):
        self.site['anchors'][1]['lon']+=.0001
        self.save()
        with self.assertRaisesRegex(ValueError,'lat/lon mismatch'): self.review()

    def test_undeclared_script(self):
        (self.folder/'script.py').write_text('# marker')
        with self.assertRaisesRegex(ValueError,'undeclared'): self.review()

    def test_fail_closed(self):
        for path,value in [
            (['owner'],'Other'),(['revision'],None),(['scope'],'eligible public interior'),
            (['orientation','glb'],['east','north','up']),(['scale'],.01),
            (['anchors',0,'lat'],40),(['sources',0,'release_eligible'],False),
            (['elements',0,'tag'],'approved interior'),(['doorways'],[dict(id='open')]),
            (['lods',1,'triangles'],1000),(['ground',0,'game'],[1,2,3]),
            (['collision',0,'bounds'],[[-2,-2,0],[2,2,2]]),(['files',0,'bytes'],10),
            (['files',0,'sha256'],'a'*64),(['files',0,'path'],'../bad'),(['dependencies'],['remote'])]:
            with self.subTest(path=path):
                changed=json.loads(json.dumps(self.m))
                node=changed
                for key in path[:-1]: node=node[key]
                node[path[-1]]=value
                (self.folder/'manifest.json').write_text(json.dumps(changed))
                with self.assertRaises(ValueError): self.review()


if __name__=='__main__':
    if 'bpy' in sys.modules:
        fixture()
    else:
        unittest.main()
