"""topologies/*.yaml (nwdsl) から構成図SVGを生成し、content/topologies.js に埋め込む。

ポータルは file:// で開くため、SVG は JS の文字列として同梱する（実行時に nwdsl は不要）。
使い方:  git -C <nwdslのclone> checkout NWDSL_COMMIT → pip install -e <nwdslのclone> → python tools/build_topologies.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from nwdsl.graph import resolve_view
from nwdsl.loader import load_document
from nwdsl.render_svg import render_svg
from nwdsl.validate import validate_document as validate

# 生成に使う nwdsl のコミット (thinas1115/nwdsl)。上げるときは全図を main と比較してから更新する
NWDSL_COMMIT = "afa0503"

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "topologies"
OUT = ROOT / "content" / "topologies.js"


def main() -> int:
    data: dict[str, dict] = {}
    failed = False
    for f in sorted(SRC.glob("*.yaml")):
        doc = load_document(f)
        issues = [i for i in validate(doc) if i.level == "error"]
        if issues:
            failed = True
            for i in issues:
                print(f"{f.name}: {i}", file=sys.stderr)
            continue
        views = []
        for v in doc.views:
            # 課題ページの構成図は横幅が限られるので、凡例は図の下に横並びで置く (右に置くと図が縮む)
            if "legend" not in v.model_fields_set:
                v = v.model_copy(update={"legend": "bottom"})
            svg = render_svg(resolve_view(doc, v))
            views.append({"id": v.id, "title": v.title, "svg": svg})
        data[f.stem] = {"views": views, "source": f.read_text(encoding="utf-8")}
        print(f"{f.name}: {len(views)} view(s)")
    OUT.write_text("// 自動生成: python tools/build_topologies.py （編集しないこと）\n"
                   "window.NW_TOPOLOGIES = " + json.dumps(data, ensure_ascii=False) + ";\n",
                   encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({len(data)} labs)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
