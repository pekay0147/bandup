"""강은수님 베타 앱(u/eunsu-c7g3/beta/) 만들기: 지금 app.js + 테스트 브랜치(문법 개선) + 베타 전용 기능.
app.js 나 테스트 브랜치가 바뀌면 다시 돌려요: python3 beta/eunsu_build.py"""
import subprocess, json, tempfile, os, re
BR, BASE = "origin/grammar-consistency-test", "6e4d8b3"
sh = lambda *a: subprocess.run(a, capture_output=True, text=True, check=True).stdout
os.chdir(sh("git", "rev-parse", "--show-toplevel").strip())
old = open("app.js").read()
# 여러 문장 분석(12/24 main)은 테스트 브랜치와 같은 자리라 잠깐 떼었다가 다시 붙여요
i, j = old.index("/* 분석 API와 검증기는"), old.index("function renderParser(app){")
multi, use = old[i:j], "  if(window.BANDUP_SENTENCES===true){ renderSentenceParser(app); return; }\n"
assert old.count(use) == 1
with tempfile.TemporaryDirectory() as t:
    open(t+"/cur", "w").write((old[:i]+old[j:]).replace(use, ""))
    open(t+"/base", "w").write(sh("git", "show", BASE+":app.js")); open(t+"/br", "w").write(sh("git", "show", BR+":app.js"))
    m = subprocess.run(["git", "merge-file", "-p", t+"/cur", t+"/base", t+"/br"], capture_output=True, text=True)
    assert m.returncode == 0, "겹치는 곳이 있어요. 손으로 합쳐 주세요."
s = m.stdout

def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80]); s = s.replace(a, b)

def mr(a, b):
    global multi
    assert multi.count(a) == 1, a[:80]; multi = multi.replace(a, b)
mr('const state=grBatch, key="bandup-parse-"+slug+"-v5";', 'const state=grBatch, key="bandup-parse-"+slug+"-v6b", ok=(A,t)=>A&&A.source? grValid(A,t) : grValidV5(A,t);')
mr("item?.text===t&&grValid(item.A,t)", "item?.text===t&&ok(item.A,t)")
mr('aiMock()?GR_SAMPLE:await aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote());', 'aiMock()?GR_SAMPLE:await grLookup(t,slug,()=>aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote()));')
mr('if(!grValid(A,t)) throw', 'if(!ok(A,t)) throw')
r("function renderParser(app){\n  if(!D.gparse){ go(\"home\"); return; }\n", "let grCache;\n"+multi+"function renderParser(app){\n  if(!D.gparse){ go(\"home\"); return; }\n"+use)
# 1) 베타 전용 기능 켜기 (학생 파일은 그대로 두고 여기서만)
r("    D=s; G=g||{};\n", "    if(window.BANDUP_BETA) Object.assign(s,window.BANDUP_BETA);\n    D=s; G=g||{};\n")
# 2) 문법: 공통 예문은 앱에 넣은 해설로, 나머지는 새 서버가 아직이면 지금 서버 답을 받아요
pick = lambda name: re.search(r"^function "+name+r"\(.*?^\}\n", old, re.S | re.M).group(0)
legacy = (pick("grValid")+pick("grOneVerb")).replace("grValid(", "grValidV5(").replace("grOneVerb(", "grOneVerbV5(")
r("async function grLookup(", "// 새 서버를 올리기 전에는 답에 source 가 없어요. 그때만 예전 기준으로 확인해요.\n"+legacy+
  "let grBank=null;\nasync function grExample(text){\n  if(!grBank) grBank=await fetch(\"data/grammar-ex.json\",{cache:\"no-cache\"}).then(r=>r.ok? r.json():null).catch(()=>null);\n"
  "  const x=Object.values(grBank||{}).find(e=>e.sentence===text); return x? {...structuredClone(x.analysis),source:\"course\"} : null;\n}\nasync function grLookup(")
r("  const A=await request();\n", "  const own=course? await grExample(text) : null;\n  const A=own||await request();\n  if(!A.source && grValidV5(A,text)) return A;\n")
# 3) 내 목표와 시험 D-day
r("(D.pubAsk || studentToken)", "(D.pubAsk || D.myGoal || studentToken)", 2)
r("((D.pubAsk||studentToken)", "((D.pubAsk||D.myGoal||studentToken)")
r("  if(studentToken) list.append(listRow(LIC.cloud,\"내 목표\",goalTxt(PROFILE.goal)", "  if(studentToken || D.myGoal) list.append(listRow(LIC.cloud,\"내 목표\",goalTxt(PROFILE&&PROFILE.goal)")
r("  if(studentToken && view.tab===\"studentgoal\")", "  if(D.myGoal && !PROFILE) PROFILE={name:D.name};\n  if((studentToken || D.myGoal) && view.tab===\"studentgoal\")")
r("pubInfo(); go(first?\"home\":\"pubset\"); return;", "pubInfo(); go(first||D.myGoal?\"home\":\"pubset\"); return;")
r("bk.onclick=()=>go(studentToken?\"home\":\"pubset\")", "bk.onclick=()=>go(studentToken||D.myGoal?\"home\":\"pubset\")")
r("sk.onclick=()=>save({skip:1});", "sk.onclick=()=>D.myGoal? go(\"home\") : save({skip:1});")
r("br.innerHTML=\"Band<span>up</span>\";", "br.innerHTML=\"Band<span>up</span>\"+(window.BANDUP_BETA? '<em class=\"betab\">베타</em>' : \"\");")
open("beta/eunsu-app.js", "w").write("/* beta/eunsu_build.py 가 만든 파일이에요. 직접 고치지 마세요. */\n"+s)

bank = json.loads(sh("git", "show", BR+":supabase/grammar_examples.sql").split("$examples$")[1])
json.dump(bank, open("data/grammar-ex.json", "w"), ensure_ascii=False, separators=(",", ":"))

h = open("u/eunsu-c7g3/index.html").read()
for a, b in [('<base href="../../">', '<base href="../../../">'), ("<title>강은수님", "<title>[베타] 강은수님"),
             ('u/eunsu-c7g3/manifest.webmanifest', 'u/eunsu-c7g3/beta/manifest.webmanifest'), ('title" content="밴드업"', 'title" content="밴드업 베타"'),
             ("</head>", '<style>.betab{font:700 11px/1 inherit;font-style:normal;font-size:11px;letter-spacing:0;background:var(--soft,#eef0fd);color:#4457e8;border-radius:999px;padding:4px 8px;margin-left:8px;vertical-align:middle}</style>\n</head>'),
             ('window.BANDUP_SLUG="eunsu-c7g3";', 'window.BANDUP_SLUG="eunsu-c7g3";\nwindow.BANDUP_BETA={myGoal:true};'), ('src="app.js', 'src="beta/eunsu-app.js')]:
    assert h.count(a) == 1, a; h = h.replace(a, b)
os.makedirs("u/eunsu-c7g3/beta", exist_ok=True); open("u/eunsu-c7g3/beta/index.html", "w").write(h)
w = open("u/eunsu-c7g3/manifest.webmanifest").read().replace("../../", "../../../").replace("./u/eunsu-c7g3/", "./u/eunsu-c7g3/beta/").replace('"밴드업 · 강은수"', '"밴드업 베타 · 강은수"').replace('"short_name": "밴드업"', '"short_name": "밴드업 베타"')
open("u/eunsu-c7g3/beta/manifest.webmanifest", "w").write(w)
print("ok")
