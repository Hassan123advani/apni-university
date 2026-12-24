"""Builds content/videos.json. Every link is checked with YouTube before it is written.
Add a line below as: topic id = one or more YouTube video ids, then run: python scripts/build_videos.py"""
import concurrent.futures, json, pathlib, urllib.request

LIST = """
pf.variables-data-types-and-input-output = vLnPwxZdW4Y zOjov-2OZ0E KJgsSFOSQv0
pf.functions-and-recursion = IJDJ0kBx2LM
pf.pointers-and-dynamic-memory = zuegQmMdy8M
ict.computer-organization-basics = O5nskjZ_GoI FZGugFqdr60
ict.number-systems-and-data-representation = 1GSjbWt0c9M
ict.software-operating-systems-and-networks = 26QPDBe-NB8
calculus.functions-limits-and-continuity = HfACrKJ_Y2w WUvTyaaNkzM
calculus.derivatives-and-their-rules = 9vKqVkMQHKk
calculus.integration = rfG8ce4nNh0
oop.classes-objects-and-encapsulation = wN0x9eZLix4 pTB0EiLXUC8
oop.inheritance = 77eueMbWI0Y
oop.polymorphism-and-virtual-functions = R5qd8X64szs iOUvFAXihvE
discrete.propositional-logic = AVl3wK2yTEc uC03T2w6F-M rdXw7Ps9vxc
discrete.counting-permutations-and-induction = vuM3kkwINZw fzZH9HdJLlc
dld.logic-gates-and-boolean-algebra = gI-qXk7XojA
dld.karnaugh-maps = RO5alU6PpSU k_gavfON5uA
dld.combinational-circuits = aLUY-s7LSns RK3P9L2ZXk4
dld.flip-flops-counters-and-registers = HZg7fNu-l24 m1QBxTeVaNs dnfXXpW7tIw
dsa.complexity-and-big-o = v4cd1O4zkGw 8hly31xKli0
dsa.linked-lists = Hj_rA0dhr2I
dsa.stacks-and-queues = RBSGKlAvoiM
dsa.trees-and-binary-search-trees = oSWTXtMglKE
dsa.sorting = kPRA0W1kECg
dsa.graph-traversal-and-hashing = tWVWeAqZ0WU KyUTuwz_b7Q
coal.processor-registers-and-the-instruction-cycle = FZGugFqdr60 JdwTSyzWGe4
coal.assembly-instructions-and-addressing-modes = G1XgRKe0H0Y gfmRrPjnEw4
coal.jumps-stack-and-procedures = WG3CAAfF9hY -kjRlz7Eolk
coal.pipelining-cache-and-performance = rtAlC5J1U40 yi0FhRqDJfo
linear.matrices-and-systems-of-equations = kYB8IZa5AuE
linear.determinants-and-inverse = Ip3X9LOh2dk uQhTuRlWMxw
linear.vector-spaces-basis-and-eigenvalues = PFDu9oVAE-g fNk_zzaMoSs
db.database-concepts-and-er-model = xsg9BDiwiJE ztHopE5Wnpc
db.sql-queries-and-joins = HXV3zeQKqGY
db.normalization = GFQaEYEc8_8
db.transactions-and-concurrency = pomxJOFVcQs
db.indexing-and-query-performance = -qNSXK7s7_w
os.processes-and-threads = vBURTt97EkA fvN98a_7AT4
os.cpu-scheduling = exlaEOVRWQM
os.synchronization = OAciqm3ygxs c3jCtMnFmNg
os.deadlocks = AZRpPVg5qls UG1RUYx4Nn8
os.memory-management-and-virtual-memory = _J3mTYzSKMQ fGP6VHxqkIM
probability.descriptive-statistics = xxpc-HPKN28
probability.probability-and-bayes-theorem = HZGCoVF3YvM
probability.distributions-and-hypothesis-testing = rzFX5NWojp0 zeJD6dqJ5lo
se.process-models = XU0llRltyFM SWDhGSZNF9M
se.requirements-engineering = zCX-N1H8Vps
se.design-principles-and-uml = UI6lqHOVHic zid-MVo7M-E
se.software-testing = u6QfIXgjwGQ
cn.osi-and-tcp-ip-models = vv4y_uOneC0 IPvYjXCsTg8
cn.ip-addressing-and-subnetting = ecCuyq-Wprc 263Z4PDuqpA
cn.tcp-udp-and-congestion-control = uwoD5YsGACg 7jUWxFV1VHU
cn.application-layer-and-routing = Z5LWEbIh-RY
toa.finite-automata = Qa6csfkK7_I 58N2N7zJGrQ
toa.regular-expressions-and-the-pumping-lemma = KAySmSEGc9U 49eh9xy-JO4
toa.context-free-grammars-and-pda = 1WyahUU8fPQ t0GeMwx7wzs
toa.turing-machines-and-decidability = macM_MtS_w4 92WHN-pAFCs
web.html-and-css = mU6anWqZJcc kUMe1FH4CHE
web.javascript-and-the-dom = PkZNo7MFNFg 8aGhZQkoFbQ
web.backend-rest-and-databases = -MTSQjw5DrM Oe421EPjeBE
web.react-basics = bMknfKXIFA8
algo.recurrences-and-divide-and-conquer = OynWkEj0S-s 0IAPZzGSbME
algo.greedy-algorithms = ARvQcqJ_-NY
algo.dynamic-programming = 5dRGRueKU3M oBt53YbR9Kk
algo.graph-algorithms-and-np-completeness = XB4MIexjvY0 e2cF8a5aAhE YX40hbAHx3s
ai.intelligent-agents = PGFqnuPb4gc ad79nYk2keg
ai.search-algorithms = WbzNRTTrX0g ySN5Wnu88nE
ai.game-playing-and-logic = l-hh51ncgDI
compiler.phases-of-a-compiler-and-lexical-analysis = Qkwj65l_96I
compiler.parsing = clkHOgZUGWU DT-cbznw9aY
compiler.intermediate-code-optimization-and-code-generation = bGdsA0wHrak ww1_hlBG_Gs
infosec.security-goals-and-cryptography = AQDCe585Lnc b4b8ktEV4Bg
infosec.common-attacks-and-defences = ciNHn38EyRc EoaDgUgS6QA
infosec.network-security-and-access-control = kDEX1HXybrU inWWhr5tnEA
pdc.parallel-computing-basics = adxcvdm8f3M WdRiZEwBhsM
pdc.distributed-systems = BHqjEjzAicA vYp4LYbnnW8 cHGaQz0E7AU
ml.learning-types-and-the-workflow = Gv9_4yMHFhI i_LwzRVP7bg
ml.core-algorithms = IHZwWFHWa-w
ml.evaluation-and-neural-networks = Kdsp6soqA7o EuBBz3bI-aA aircAruvnKk
cloud.cloud-models-and-services = M988_fsOSWo 3hLmDS179YE
cloud.containers-and-ci-cd = pg19Z8LL06w scEDHsr3APg
python.python-basics = rfscVS0vtbw
python.lists-dictionaries-and-comprehensions = W8KRzm-HUcc daefaLgNkw0
python.files-errors-and-classes = Uh2ebFW8OYM ZDa-Z5JzLYM
java.java-basics-and-the-jvm = eIrMbAQSU34 grEKMHGYyns
java.interfaces-exceptions-and-collections = GdAon80-0KA
git.git-and-github = RGOj5yH7evk 8JJ101D3knE
git.linux-command-line = ZtqBQ68cfJc sWbUDq4S6Y8
"""
def check(pair):
    topic, vid = pair
    try:
        with urllib.request.urlopen(f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json", timeout=20) as r:
            d = json.load(r)
        return {"topicId": topic, "ref": vid, "title": d["title"], "channel": d["author_name"]}
    except Exception as e:
        print("SKIPPED", topic, vid, e)

pairs = [(t.strip(), v) for t, vs in (l.split(" = ") for l in LIST.strip().splitlines()) for v in vs.split()]
with concurrent.futures.ThreadPoolExecutor(6) as ex:
    out = [x for x in ex.map(check, pairs) if x]
path = pathlib.Path(__file__).parent.parent / "content" / "videos.json"
path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
print(len(out), "videos,", len({x["topicId"] for x in out}), "topics")
