# 就活スロット: 学歴スロットの見た目・音・演出(src/)を借りて、就活版のゲームを1ファイルにまとめる
import re, os, sys
here = os.path.dirname(os.path.abspath(__file__)); base = os.path.join(here, '..', '..', 'src')
head = open(os.path.join(base, 'v2_head.html')).read()
lines = open(os.path.join(base, 'v2_script.js')).read().split('\n')
def cut(a, b, must):   # 1始まり・両端含む。行番号がずれたら止める
    seg = '\n'.join(lines[a-1:b]); assert must in seg, (a, b, must); return seg
lib = '\n'.join([
  cut(1, 13, 'const store'), cut(40, 41, 'function gauss'),
  cut(272, 434, 'const Sound'), cut(436, 470, 'function toast'), cut(479, 492, 'function fit'),
  cut(569, 631, 'async function freeze'), cut(748, 760, 'async function decel'), cut(781, 786, 'function floatUp'),
  cut(797, 817, 'function fork'), cut(833, 838, 'async function stageSplash'), cut(868, 929, 'async function gacha'),
  cut(1111, 1116, 'function normInv'),
]).replace('"gs_" + k', '"sk_" + k').replace('<div class="g-st">${fail ? "不合格" : "合格"}</div>', '<div class="g-st">${fail ? "不採用" : "内定"}</div>')
tail = cut(1401, 1406, 'dblclick')
# タイトル画面を差し替え
title = open(os.path.join(here, 'title.html')).read()
head = re.sub(r'  <section class="scr on" id="scrTitle".*?</section>\n', lambda m: title, head, count=1, flags=re.S)
head = head.replace('<title>学歴スロット</title>', '<title>就活スロット</title>\n<meta name="claude:search" content="大学4年間の就活をスロットで遊ぶブラウザゲーム。大学と難易度を選び、12回スロットを回してコミュ力や知識などを鍛え、志望業界を決めて内定先が決まる。黒板風の画面に5本のリール、確変やカットインの演出がある。就活シミュレーター、就職偏差値ゲーム。">').replace('合格通知書在中', '内定通知書在中').replace('<div class="e-seal">合</div>', '<div class="e-seal">内</div>')
head = re.sub(r'(family=Dela\+Gothic\+One)&text=[^&"]*', r'\1', head)   # 文字を絞らずに読む(新しい言葉が多いので)
head = head.replace('<span class="k">学力スコア</span>', '<span class="k">就活力スコア</span>').replace('<span class="k">同学年での位置</span>', '<span class="k">同期での位置</span>')
head = head.replace('<span>1年を<br>回す<small id="spinSub">小学1年</small></span>', '<span>スキルを<br>鍛える<small id="spinSub">1年 春学期</small></span>')
head = head.replace('<button class="btn-sub" id="copyBtn" type="button">浪人する</button>', '').replace('もう一度生まれる', 'もう一度入学する').replace('data-open-sheet>確率と出典', 'data-open-sheet>仕組みと出典')
head = head.replace('aria-label="合格発表"', 'aria-label="内定発表"').replace('<div class="g-h" id="gH">合格発表</div>', '<div class="g-h" id="gH">内定発表</div>')
head = head.replace('</style>', open(os.path.join(here, 'extra.css')).read() + '</style>', 1)
data = open(os.path.join(here, 'data.js')).read(); game = open(os.path.join(here, 'game.js')).read()
out = ('' if head.lstrip().lower().startswith('<!doctype') else '<!DOCTYPE html>\n') + '<meta charset="utf-8">\n' + head + '<script>\n' + data + '\n' + lib + '\n' + game + '\n' + tail + '\n</script>\n'
open(os.path.join(here, '..', 'index.html'), 'w').write(out); print(len(out))
