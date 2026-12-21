"""Hand-modeled architectural parts in a shared right-facing elevation frame.

Window prototypes span [-.5,.5] and [0,1]. Porch parts use actual local metres
except where an axis is explicitly scaled to a measured bay, post or plinth.
"""
from streets_homes import model, emit
from square import IRON, BRASS

BONE="wood:#f1e3c8"
ALMOND="wood:#cbbba1"
SLATE="wood:#35454c"
WALNUT="wood:#6f4934"
CLAY="brick:#a45b40"
PIER="brick:#854630"
BRONZE="metal:#996437"
PALE="concrete:#dbceb3"
LIME="concrete:#ad9b7d"
SHADE="#534b42"
GOLD="light:#e6a452"


def casement():
    # Stand the outer surround proud of the original glazed reveal. The pair
    # of return panels adds depth when looking parallel to the street.
    for k,shade in enumerate((None,"wood:#24433e","wood:#3c3c41","wood:#824a38")):
        f=model(f"Reveal {k}")
        for s in (-1,1):
            x=s*.542
            f.b(x,.51,.094,.071,1.157,.159,BONE)
            f.plate(x-.021,x+.021,-.021,1.04,.19,ALMOND)
            if shade:
                u=s*.733
                f.b(u,.504,.076,.258,1.072,.107,shade)
                f.plate(u-.097,u+.097,.018,.993,.141,"#232929")
                for j in range(10):
                    y=.044+.095*j
                    f.face([(u-.099,y,.158),(u+.099,y,.158),
                            (u+.099,y+.063,.144),(u-.099,y+.063,.144)],shade)
                for h in (.082,.512,.929):
                    f.plate(u-.121,u+.121,h-.027,h+.028,.163,shade)
                    f.plate(u+.049*s-.033,u+.049*s+.033,h-.014,h+.014,.171,IRON)
        f.b(0,-.072,.105,1.239,.067,.228,BONE)
        f.b(0,1.059,.102,1.196,.087,.193,BONE)
        f.b(0,1.123,.128,1.263,.041,.293,ALMOND)
        f.plate(-.585,.585,1.021,1.043,.213,SHADE)
        emit(f)
    # Narrow return walls use a shallower, three-sided reveal.
    f=model("Return")
    for s in (-1,1):
        u=s*.528
        f.face([(u,0,0),(u,1,0),(u,1,.109),(u,0,.109)],ALMOND)
        f.plate(u-.034,u+.034,-.051,1.058,.109,BONE)
    f.b(0,-.089,.096,1.246,.069,.193,ALMOND)
    f.plate(-.537,.537,.965,1.014,.107,SHADE)
    emit(f)
    # Models behind opaque reflection are invisible in a single-pass outdoor
    # renderer. The lamp is a very shallow scenic applique in the lower light.
    f=model("Lamp")
    f.b(0,.015,.034,.24,.028,.087,BRONZE)
    f.b(0,.106,.031,.02,.178,.044,BRASS)
    f.face([(-.191,.156,.049),(.191,.156,.049),(.109,.359,.049),(-.109,.359,.049)],GOLD)
    f.plate(-.193,.193,.137,.161,.063,BRONZE)
    f.plate(-.112,.112,.358,.376,.062,BRASS)
    f.b(0,.396,.046,.042,.044,.044,WALNUT)
    emit(f)


def porch_parts():
    for k,post in enumerate((BONE,"wood:#dbceac")):
        f=model(f"Pier {k}")
        # Pilaster wraps occupy the same volume as the posts they dress.
        # Normalized height, base at the actual porch. Front fluting, two
        # collars under a projecting abacus and a stepped clinker-brick shoe.
        f.b(0,.189,0,.326,.377,.327,PIER if k else post)
        f.b(0,.045,0,.364,.082,.366,PALE if k else ALMOND)
        f.b(0,.373,0,.39,.041,.39,PALE)
        f.b(0,.419,0,.288,.052,.287,ALMOND)
        f.b(0,.67,0,.239,.519,.238,post)
        for s in (-1,1):
            f.b(s*.078,.665,.122,.033,.442,.027,ALMOND)
        f.b(0,.896,0,.299,.042,.296,ALMOND)
        f.b(0,.944,0,.379,.062,.38,post)
        f.b(0,.986,0,.457,.036,.452,post)
        # Paired sawn brackets. Curved inner profile plus a darker recess.
        for s in (-1,1):
            arc=[(.147,.754),(.203,.827),(.274,.866),(.38,.907),(.587,.944)]
            shape=arc+[(.587,.998),(.146,.998)]
            f.m.solid([f.p(s*x,y,-.056) for x,y in shape],
                      [f.p(s*x,y,.056) for x,y in shape],post)
            f.face([(s*.207,.901,.064),(s*.438,.956,.064),(s*.207,.956,.064)],WALNUT if k else ALMOND)
        emit(f)

    # One 1.24 m bay repeated only between the measured supports. Keep the
    # center of the door free. Rail and spindle silhouettes survive in profile.
    for k,paint in enumerate((BONE,"metal:#28373b")):
        f=model(f"Rail {k}")
        for h,w,d in ((.145,.06,.067),(.824,.072,.092),(.876,.029,.127)):
            f.b(0,h,0,1.0,w,d,paint if h<.86 else (BONE if not k else BRONZE))
        for j in range(7):
            u=(j-3)/7
            f.b(u,.486,0,.039 if not k else .023,.655,.043,paint)
            if k:
                f.face([(u-.067,.482,.022),(u,.722,.022),(u+.067,.482,.022),
                        (u,.254,.022)],BRONZE)
            else:
                f.plate(u-.033,u+.033,.25,.342,.027,ALMOND)
                f.plate(u-.033,u+.033,.657,.71,.027,ALMOND)
        emit(f)

    f=model("Underpin")
    # Mesh aperture backing is shadow paint, never an opening into the home.
    f.b(0,.5,.008,1.,1.,.026,"wood:#443f33")
    for h in (.068,.923):
        f.b(0,h,.033,1.,.124,.051,ALMOND)
    for s in (-1,1):
        for i in range(-1,6):
            a=i*.197-.488
            b=a+.217
            h0,h1=max(0,(-.5-a)/.217),min(1,(.478-a)/.217)
            if h1<=h0:continue
            u,v=s*(a+.217*h0),s*(a+.217*h1)
            d=.038+.006*s
            f.face([(u,.108+h0*.775,d),(u+.026*s,.108+h0*.775,d),
                    (v+.026*s,.108+h1*.775,d),(v,.108+h1*.775,d)],BONE)
    emit(f)

    f=model("Juliet")
    # Short projecting balconies with iron scrolls and wood coping. Unit
    # width nominal, 54 cm deep. Return rails and paired knees meet the wall.
    f.b(0,-.098,.257,1.119,.163,.549,"wood:#453831")
    f.b(0,-.083,.538,1.148,.101,.073,ALMOND)
    for s in (-1,1):
        f.rod((s*.408,-.483,.006),(s*.408,-.143,.484),.039,IRON,5)
        for j in range(4):
            f.b(s*.535,.466,.084+j*.144,.021,.951,.045,IRON)
        f.b(s*.535,.94,.26,.038,.069,.546,WALNUT)
        f.post(s*.535,.997,.516,.038,.104,BRASS,6)
    for h in (.116,.729,.904):
        f.b(0,h,.516,1.073,.041,.053,IRON)
    f.b(0,.958,.516,1.103,.065,.078,WALNUT)
    for j in range(10):
        u=(j-4.5)*.102
        f.b(u,.486,.516,.017,.876,.031,IRON)
        if j%2:
            f.face([(u-.071,.452,.539),(u,.662,.539),(u+.071,.452,.539),
                    (u,.269,.539)],BRONZE)
    emit(f)


def crown():
    f=model("Pediment")
    # A projecting entry cross-gable on selected original shed-roof porches.
    # Normalized span, depth back to the original wall, 75 cm rise.
    f.face([(-.5,.151,.033),(.5,.151,.033),(0,.904,.033)],"wood:#6f5143")
    for j in range(8):
        y=.204+.074*j
        half=.425-j*.049
        f.plate(-half,half,y,y+.039,.048,"wood:#997b62")
    for s in (-1,1):
        u=s*.536
        f.face([(u,.167,.124),(0,.986,.124),(0,.986,-1),(u,.167,-1)],"roof:#5a5752")
        f.face([(u,.037,.124),(0,.856,.124),(0,.986,.124),(u,.167,.124)],BONE)
        f.face([(u,.037,.124),(0,.856,.124),(0,.856,.015),(u,.037,.015)],ALMOND)
        f.face([(u,.116,.138),(0,.935,.138),(0,.964,.138),(u,.145,.138)],ALMOND)
        f.face([(s*.211,.256,.072),(0,.554,.072),(0,.617,.072),(s*.243,.256,.072)],BONE)
        f.b(s*.449,.055,.036,.063,.293,.184,BONE)
    f.b(0,.15,.067,1.042,.117,.169,BONE)
    f.b(0,.522,.091,.042,.713,.08,BONE)
    f.b(0,.331,.093,.351,.078,.066,BONE)
    f.b(0,.582,.138,.065,.18,.04,ALMOND)
    emit(f)

    f=model("Fireplace")
    # Three corbelled brick courses, terracotta flue and dark lip.
    f.b(0,.018,0,.693,2.129,.643,PIER)
    f.b(0,.852,0,.742,.095,.682,CLAY)
    f.b(0,.972,0,.806,.154,.748,CLAY)
    f.b(0,1.102,0,.889,.109,.832,LIME)
    for s in (-1,1):
        f.post(s*.172,1.239,0,.123,.216,CLAY,9)
        f.post(s*.172,1.341,0,.147,.063,"brick:#a66b4a",9)
        f.post(s*.172,1.377,0,.091,.012,SHADE,9)
    emit(f)

    f=model("Gable")
    # Triangle profile with ends at (-.5,0) and (.5,0). The barge separates
    # into a face, an underside return and a warm narrow drip stripe.
    for s in (-1,1):
        u=s*.5
        f.face([(u,-.073,.037),(0,.927,.037),(0,1.009,.037),(u,.009,.037)],BONE)
        f.face([(u,-.073,.037),(0,.927,.037),(0,.927,-.329),(u,-.073,-.329)],ALMOND)
        f.face([(u,.012,.037),(0,1.012,.037),(0,1.012,-.325),(u,.012,-.325)],"#6e5a43")
        f.face([(u,-.019,.056),(0,.981,.056),(0,1.002,.056),(u,.002,.056)],ALMOND)
        f.face([(0,.823,.081),(s*.162,.611,.081),(s*.145,.598,.081),(0,.753,.081)],BONE)
    f.b(0,.788,.042,.014,.303,.082,BONE)
    f.b(0,.611,.054,.384,.034,.086,BONE)
    emit(f)

    f=model("Keystone")
    # Upper mercantile light with a shallow triangular hood and cast keystone.
    for s in (-1,1):
        f.b(s*.537,.529,.098,.077,1.114,.191,PALE)
        f.b(s*.552,1.022,.178,.172,.106,.284,LIME)
        f.face([(0,1.173,.285),(.666*s,1.068,.285),(.666*s,1.012,.285),(0,1.117,.285)],PALE)
        f.face([(0,1.173,.285),(.666*s,1.068,.285),(.666*s,1.068,0),(0,1.173,0)],LIME)
    f.b(0,1.045,.124,1.243,.087,.255,LIME)
    f.b(0,1.127,.339,.161,.153,.146,PALE)
    f.b(0,-.068,.145,1.29,.107,.307,PALE)
    emit(f)


def prototypes():
    casement()
    porch_parts()
    crown()
