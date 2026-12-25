"""app.js 는 src/app/ 의 조각을 이름 순서대로 이어 붙인 파일이에요. (sh bump.sh 가 알아서 돌려요)
  python3 build_app.py          조각을 고쳤으면 app.js 를 다시 만들고, app.js 를 직접 고쳤으면 조각에 옮겨요.
둘 다 고쳤으면 멈춰요: git diff 로 app.js 의 변경을 조각에 옮긴 뒤 python3 build_app.py --force"""
import glob, hashlib, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(p, encoding="utf8", newline="").read()
def wr(p, s): open(p, "w", encoding="utf8", newline="").write(s)
sha = lambda s: hashlib.sha256(s.encode()).hexdigest()
MARK = "src/app/.built"   # 마지막으로 만든 app.js 의 지문
parts = sorted(glob.glob("src/app/*.js"))
assert parts, "src/app 에 조각이 없어요"
joined, app = "".join(map(rd, parts)), rd("app.js")
last = rd(MARK).strip() if os.path.exists(MARK) else ""

if joined == app: print("app.js 그대로")
elif sha(app) == last or "--force" in sys.argv:
    wr("app.js", joined); print("조각", len(parts), "개로 app.js 를 만들었어요")
elif sha(joined) == last:   # app.js 만 바뀜: 조각마다 첫 줄을 찾아 다시 나눠요
    at = [0]
    for p in parts[1:]:
        first = rd(p).split("\n", 1)[0]
        if app.count("\n" + first + "\n") != 1: sys.exit(f"{p} 의 첫 줄을 app.js 에서 하나로 찾지 못했어요: {first[:60]}")
        at.append(app.index("\n" + first + "\n") + 1)
    if at != sorted(at): sys.exit("조각 순서가 바뀌었어요. 직접 옮겨 주세요.")
    for p, a, b in zip(parts, at, at[1:] + [len(app)]):
        if rd(p) != app[a:b]: wr(p, app[a:b]); print("app.js 에서 고친 것을 옮겼어요:", p)
else: sys.exit("app.js 와 src/app 이 둘 다 바뀌었어요. app.js 의 변경을 조각에 옮긴 뒤 python3 build_app.py --force")
wr(MARK, sha(rd("app.js")) + "\n")
