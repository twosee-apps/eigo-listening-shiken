// 英語リスニング（静岡県の公立高校入試の形）の本体。
// 素の JS（ビルドなし）。audio 要素1つを使い回し、検証済みの音声を Blob で流す。
"use strict";
const APP_VER = "189e3c21f4";
const KEY = "eigo-listening-v1";
const DB_NAME = "eigo-listening-db";
const DB_VER = 1;
const STORE_NAME = "state";
const MAIN_KEY = "main";
const PRE_IMPORT_KEY = "pre-import";   // 取り込みで入れ替える前の記録（1世代だけ）
const PACK_ID = "shizuoka";
const MARKS = ["ア", "イ", "ウ", "エ"];
const ACCENTS = [
  { name: "シアン", c: "#22D3EE", i: "#06222A" },
  { name: "ライム", c: "#C6F432", i: "#1B2400" },
  { name: "オレンジ", c: "#FB923C", i: "#2B1503" },
];
const ICON = {
  bag: "👜", basketball: "🏀", bike: "🚲", bird: "🐦", book: "📕", bus: "🚌", cake: "🍰", cap: "🧢", cat: "🐈",
  cloudy: "☁️", cookies: "🍪", cup: "☕", curry: "🍛", dictionary: "📖", dog: "🐕", drinks: "🥤", english: "🔤",
  flowers: "💐", gloves: "🧤", jacket: "🧥", kendo: "🥋", "lunch box": "🍱", math: "➗", music: "🎵", notebook: "📓",
  pancakes: "🥞", "pencil case": "✏️", pizza: "🍕", rabbit: "🐇", rainy: "🌧️", "rice-balls": "🍙", sandwiches: "🥪",
  scarf: "🧣", science: "🔬", shoes: "👟", soccer: "⚽", sunny: "☀️", tennis: "🎾", textbook: "📘", train: "🚆",
  umbrella: "☂️", walk: "🚶", watch: "⌚", "water bottle": "🧴", windy: "🌬️",
};
const KINDS = [
  { key: "物を1つ選ぶ", label: "物を1つ選ぶ" },
  { key: "2つの性質", label: "2つの性質" },
  { key: "状況の絵", label: "状況の絵" },
  { key: "場面の中の人", label: "場面の中の人" },
  { key: "地図の4か所", label: "地図" },
  { key: "カレンダー", label: "カレンダー" },
  { key: "sz2", label: "スピーチ（記述）" },
];
// 再生の速さ（既定は 1.3倍。選ばれていない設定には書かず、印の無い旧 1.1 のみ読み込みで外す）。
// 過去の試験版で保存できた 0.8倍も含めて 0.8〜2.0 を有効な保存値として保持する。
const RATES = Array.from({ length: 13 }, (_, i) => Math.round((0.8 + i * 0.1) * 10) / 10);
const RATE_DEFAULT = 1.3;
const RATE_BASE = 1.3;
const DISP = Array.from({ length: 9 }, (_, i) => Math.round((0.7 + i * 0.1) * 10) / 10);
// 今日の3問＝対話2＋スピーチ1
const TODAY_SZ1 = 2, TODAY_SZ2 = 1;
const FEEDBACK_URL = "https://script.google.com/macros/s/AKfycbxHeuV0mSIeXhw4huIgZM3hPXqRmoLTv4JlhpVbOn7rQCxPv6KgGkSKBzI8GcqSOxSP/exec";
const FB_UNCLEAR = "この解説が分からない";
const FB_KINDS_Q = [FB_UNCLEAR, "答え・解説がおかしい", "音声がおかしい", "文字のまちがい", "その他"];
const FB_KINDS_SET = ["使い方が分からない", "動かない・おかしい", "こうしてほしい", "その他"];
// 受け口（スプレッドシートの側）は、知らない種類の報告を断る。受け口に種類が足されるまでは、受け口が知っている種類で送り、
// 本当の種類は文の頭に書く（断られたままだと「まとめて送る」がそこで止まり、後ろの報告も送れなくなる）。端末の記録は元の種類のまま
const FB_SEND_AS = { [FB_UNCLEAR]: "答え・解説がおかしい" };
const FB_MAX = 200;
// 旧試験版の 17 回構成（キャッシュ無しのオンライン利用者も最高点を引き継ぐため）
const LEGACY_EXAM_IDS = {
  1: ["sz1-001", "sz1-003", "sz1-006", "sz1-007", "sz2-001"], 2: ["sz1-002", "sz1-004", "sz1-013", "sz1-014", "sz2-003"],
  3: ["sz1-010", "sz1-005", "sz1-008", "sz1-009", "sz2-005"], 4: ["sz1-011", "sz1-012", "sz1-019", "sz1-020", "sz2-008"],
  5: ["sz1-017", "sz1-018", "sz1-015", "sz1-016", "sz2-010"], 6: ["sz1-023", "sz1-024", "sz1-025", "sz1-026", "sz2-012"],
  7: ["sz1-029", "sz1-030", "sz1-021", "sz1-022", "sz2-015"], 8: ["sz1-031", "sz1-032", "sz1-033", "sz1-034", "sz2-017"],
  9: ["sz1-027", "sz1-028", "sz1-037", "sz1-038", "sz2-019"], 10: ["sz1-039", "sz1-040", "sz1-035", "sz1-036", "sz2-022"],
  11: ["sz1-043", "sz1-044", "sz1-045", "sz1-046", "sz2-024"], 12: ["sz1-041", "sz1-042", "sz1-049", "sz1-050", "sz2-026"],
  13: ["sz1-051", "sz1-052", "sz1-047", "sz1-048", "sz2-029"], 14: ["sz1-055", "sz1-056", "sz1-057", "sz1-058", "sz2-031"],
  15: ["sz1-053", "sz1-054", "sz1-061", "sz1-062", "sz2-033"], 16: ["sz1-063", "sz1-064", "sz1-059", "sz1-060", "sz2-036"],
  17: ["sz1-067", "sz1-068", "sz1-069", "sz1-070", "sz2-038"]
};
// 画面の文
const TXT = {
  rateNote: "このアプリの 1.0倍は入試の放送より少し速くしてあります。速いと感じたら、自分に合う速さに変えてください。",
  rateOff: "今の速さはそのままです。バーを動かすと、目盛りの速さに変わります。",
  flowNote: "声には出さずに、②〜④を済ませたスピーチを聞き直す使い方です。登録したスピーチを順番に流し、最後まで行ったら最初に戻ります（止めるまで続きます）。速さは選んだままです。画面を消しても流れ続けるかは、スマホによって違います。",
  stepRead: "英文と和訳を見比べて、意味を確かめます。▶ で通して聞くと、読まれている文に色が付きます。文を押すと、その1文だけ聞けます。",
  stepOver: "これから読まれる文に色が付くので、英文を見ながら、音に重ねて声に出して読みます。「文ごとに間をあける」がオンのときは、1文ごとに同じ長さだけ音が止まるので、もう一度なぞって言えます。",
  stepShadow: "英文を見ずに、音の少しあとを追いかけて言います。止まらずに最後まで流れ、終わったら数秒待ってから最初に戻ります。英文は「英文」のボタンで出したり消したりできます。",
  // ②と④の画面の上に出す短い説明＝すぐ下の案内（▶ で通して聞く…・英文は出していません…）と同じことを2回言わない。長い説明は「聞いて読む」の「くわしく」に
  noteRead: "英文と和訳を見比べて、意味を確かめます。",
  noteShadow: "英文を見ずに、音の少しあとを追いかけて言います。止まらずに最後まで流れ、終わったら数秒待ってから最初に戻ります。",
  modeName: { read: "② 読んで確かめる", over: "③ オーバーラッピング", shadow: "④ シャドーイング" },
  shadowEmpty: "まだ解いた問題がありません。「問題を解く」で1問解くと、ここに出ます。",
  approx: "この問題は音声から文の区切りを見つけられなかったので、区切る位置は目安です。",
  examRate: r => `選んだ速さ（いまは ${r}倍）のまま最後まで進みます。途中では変えられません。点数は速さに関係なく本番の記録として残します。`,
  examEndRate: r => `速さ ${r}倍で最後まで解きました。`,
  fbNote: "名前・学校・連絡先は書かないでください。返事はできません。",
  fbWhatQ: "送るのは、種類・書いた文・問題の番号・アプリと問題の版・端末の種類（Android／iPhone／PC）だけです。",
  fbWhatSet: "送るのは、種類・書いた文・アプリと問題の版・端末の種類（Android／iPhone／PC）だけです。",
  fbCost: "送るときはインターネットを使うので、通信料がかかることがあります。",
  fbAudio: "先に、消音（マナーモード）になっていないか、音量が小さすぎないかを確かめてください。",
  fbPhQ: "どこがおかしいか（書かなくてもかまいません）",
  fbPhSet: "くわしい内容（書かなくてもかまいません）",
  fbPickKind: "どれに近いか、種類を1つ選んでください",
  fbOk: "届きました。ありがとう！",
  fbFail: "いまは送れませんでした。端末に残したので、つながったときに設定から送れます。",
  fbClosed: "いまは受付を休んでいます（端末に残しました）。",
  fbLimit: "今日の受付はいっぱいです。端末に残したので、明日また送ってください。",
  fbSaved: "端末に残しました（設定の「学習の記録」を書き出すと、一緒に入ります）。",
  fbCountLocal: n => `端末に残した報告 ${n}件（「学習の記録」を書き出すと、一緒に入ります）`,
  fbAllPart: n => `${n}件 届きました。残りは送れず、端末に残っています。つながったときにまた送れます。`,
  fbSavedLater: "端末に残しました。あとで設定の「まとめて送る」から送れます。",
  fbSending: "送っています…",
  packBroken: n => `保存した音声のうち ${n}本が見つかりません。「保存し直す」を押すと、足りない分だけ取り直します（Wi-Fi で）。`,
  verChanged: "問題が新しくなったため、この音声を流せません。ホームに戻って始め直してください。",
  audioGone: "この音声を読み込めませんでした。ネットにつないで、下の ▶ を押してください。",   // ▶ がその場で取り直す（保存していない端末でも効く）
  stall: "音声が途中で止まりました。▶ を押すと、最初から流し直します。",
  draftQ: id => `「${titleOf(id) || id}」は、自分で採点が途中です。`,
  draftExam: no => `本番の形 No.${no} は、答え合わせが途中です。`,
  draftNote: "「記録して閉じる」を押すと、まだ採点していない質問は0点として記録します。",
  draftMore: n => `途中の答え合わせは、ほかに${n}つあります。1つ終わると、次が出ます。`,
  draftGo: "続ける",
  draftClose: "記録して閉じる",
  boxEarly: "苦手の箱（早めの復習を含む）",
  readOnlyTitle: "別のタブで開いているため、今は見るだけです。",
  readOnlySub: "ここで続けると、前のタブの保存を止めて最新の状態から続けます。",
  readOnlyMsg: "今は見るだけです。続けるには「このタブで続ける」を押してください。",
  takeoverBtn: "このタブで続ける",
  backAgain: "もう一度押すとやめます",
  stayUnsaved: "この答え合わせは、まだ保存できていません。「このタブで続ける」を押してから戻ってください。",
  draftLater: "答え合わせの続きは、ホームの「続ける」からできます",
  draftFirst: "先に、途中の答え合わせを「続ける」か「記録して閉じる」にしてください",
  takeoverOk: "このタブで続けられるようにしました。",
  lostOwner: "別のタブが操作を引き継いだため、この画面は見るだけになりました。",
  lostGrade: "別のタブが操作を引き継いだため、ホームに戻りました。答え合わせの途中は、保存してあります。",
  lockFail: "操作を引き継げませんでした。少し待ってから、もう一度「このタブで続ける」を押してください。",
  packSaved: (n, keep) => `保存済み（音声 ${n}本）。${keep ? "消えにくい形で保存しています。" : "スマホの空きが少なくなると、消えることがあります。"}`,
  stopped: "途中で止まりました。もう一度はじめてください",
  importBad: why => `この記録は読み込めません（${why}）。今の記録はそのままです。`,
  importPh: "書き出した記録を貼り付け",
  importReading: "ファイルを読んでいます…",
  importReadFail: "ファイルを読めませんでした",
  importNone: "先に、ファイルを選ぶか、書き出した記録を貼り付けてください",
  importCut: "ファイルがちがうか、途中で切れています",
  importVer: "アプリの版がちがいます",
  importNewer: "このスマホにまだない問題の記録が入っています。先に、問題を新しくしてください",
  importBroken: "ファイルの中身がこわれています",
  importRedo: "やめる",
  importDraft: "いま途中の答え合わせは、入れ替えると消えます。",
  saveFail: "記録を保存できませんでした（端末の空きを確かめてください）",
  saveRetry: "記録を保存できませんでした。もう一度押してもだめなら、アプリを閉じて、開き直してください。",
  storageDown: "このブラウザでは記録を保存できないため、見るだけの状態になっています。",
  storageBad: "記録を読み込めませんでした。記録は消えていません。アプリを閉じて、開き直してください。",
  storageFull: "端末の空きが足りないため、記録を保存できません。空きを作ってから、アプリを開き直してください。",
  roFullSub: "今は見るだけです。これまでの記録は消えていません。端末の空きを作ってから、「もう一度試す」を押してください。",
  roFullMsg: "今は見るだけです。端末の空きを作ってから、「もう一度試す」を押してください。",
  roFullBtn: "もう一度試す",
  roFullOk: "記録できるようになりました。",
  // 記述の答え合わせ（正誤を言い切らない＝意味が同じなら自分で採点へ）
  vdDiff: "模範解答と文字が違います。",
  vdEmpty: "書いていない（0点）",
  vdHalf: "1つ合っています（2つそろうと正解）。",
  // 本番の形で、空のままの質問があるときに、点と模範解答の前に1回だけ聞く（「紙に書く」の印を付け忘れて紙に書いた人の答えを、黙って0点にしない）
  askEmpty: n => `画面に書いていない質問が、${n}つあります。`,
  examNotYet: "「答え合わせ」を押すまで、記録されません",   // 本番が終わったあと、下のバーに出す（問題のどこを見ていても見える）
  askPaper: "紙に書いた", askPaperSub: "模範解答を見て、自分で採点する",
  askAsIs: "このまま答え合わせ", askAsIsSub: "書いていない質問は0点",
  typed: "打った答え：",
  // 自分で採点の線＝別の言い方で意味が同じ → 合っていた／数や場所などが抜けた → 違っていた。綴りだけ違う答えを「意味は同じ」と読ませない
  vdSame: "別の言い方で意味が同じなら「合っていた」、数や場所などが抜けていたら「違っていた」",
  vdSame2: "もう1つも、別の言い方で意味が同じなら「合っていた」、数や場所などが抜けていたら「違っていた」",
  vdPaper: "模範解答と同じか、別の言い方で意味が同じなら「合っていた」、数や場所などが抜けていたら「違っていた」",
  // 3段の解説
  xpKey: "決め手",
  xpAgain: "決め手の文をもう一度聞こう。",
  xpPlay: "聞く",
  xpSlow: "ゆっくり",
  xpStop: "止める",
  xpOthers: marks => `なぜ ${marks.join("・")} ではない？`,
  xpMine: "あなたの答え",
  xpFrom: "この文から続けて聞く",
  xpFromPrev: "この文の前から続けて聞く",
  xpPair: "まちがえやすい文と聞き比べる",
  xpPairPlay: "続けて聞く",
  xpTips: "聞き取れなかったら",
  xpVocab: "大事な語句",
  xpFoot: "それでも分からなければ、辞書や先生に確認しよう。",
  xpWait: "音声を準備しています…",
  xpAlt: "これも正解：",
  fbPhUnclear: "どこが分からないか（書かなくてもかまいません）",
  // 今週の丸・これまで・記録の控え
  wkTitle: "今週やった日",
  wkNone: "まだありません",
  todayTitle: "今日の練習",
  wkSum: (min, n) => `今週 ${min}${n ? `・${n}問` : ""}`,
  allTitle: "これまで",
  allOut: n => `苦手の箱から卒業 ${n}問`,
  bgSum: min => `流し聞き ${min}（練習の時間とは別）`,
  endToday: min => `今日の練習 ${min}`,
  endOut: "苦手の箱から卒業",
  endDue: md => `復習は ${md} から`,
  keptLeft: "のこりは本番の形で",
  flowAll: n => `全部（${n}本）を流す`,
  endMore: "もう少しやるなら（1問だけ）", endRest: "もう少しやるなら", restTitle: "今日の3問のつづき",
  toEnd: "結果に戻る", toRead: "②に戻る", xpSee: "解説を見る", xpTitle: "解説",
  loadBad: "問題を読み込めませんでした。最初の1回はネットにつないで開いてください。つないでいるときは、少し待ってから開き直してください。",   // はじめて開いて、問題のファイルを取れなかったとき
  saveLead: "電波がない所でも使えるようにする",
  // めやす・手ごたえ・休み明け・直前
  goal: min => `めやす ${min}分`,
  goalAsk: (n, next) => `この1週間で${n}日とどきました。めやすを${next}分にしてみる？`,
  goalWhat: (next, work) => `${next}分＝${work}くらい`,
  goalUp: next => `${next}分にしてみる`,
  goalKeep: min => `${min}分のまま続ける`,
  goalUpDone: next => `めやすを${next}分にしました（明日から）`,
  goalNear: min => `これを1つやると、めやすの${min}分に近づきます`,
  goalWork3: "今日の3問", goalWorkLook: "今日の3問と、まちがえた1問の見直し", goalWorkRead: "今日の3問と、聞いて読むを1つ", goalWork6: "今日の3問と、もう3問",
  goalSetTitle: "1日のめやす", goalSetNote: "いつでも変えられます。届かない日があっても、そのままです。",
  breakBack: "お休み明けですね。今日は1問からでも", breakOne: "1問だけ",
  lastDays: "今日は軽めで大丈夫",
  cheers: ["聞き取れたね", "そのとおり！", "いい調子", "よく聞けたね"], cheerBack: "前よりできるようになったね", cheerOut: "苦手の箱から卒業！",
  okSound: "正解の音", okSoundNote: "正解したときに、小さい音を鳴らす",
  endBox: "苦手の箱から1問",
  boxHow: gap => `間違えた問題は「苦手の箱」に入ります。箱の問題は、日をあけて「自信あり」で正解できたら卒業です。「たぶん」でも、続けて2回正解すれば「自信あり」と同じに進みます（まちがえた対話は、そのあと${gap}後にもう一度できたら卒業）。本番の形で正解しても、箱からは出ません。`,
  examHow: "解説は、記録したあとに、上の問題を押すと見られます。",
  examRows: "押すと、英文と解説",
  examSaved: pt => `記録しました${pt ? `（${pt}）` : ""}。上の問題を押すと、英文と和訳・解説が見られます（あとで「聞いて読む」からも）。`,
  bakTitle: "記録の控えを残しておこう",
  bakSub: "スマホの保存が消えたときや、機種を替えたときに元に戻せます。",
  bakSave: "控えを保存",
  bakLater: "あとで",
  bakDone: "控えの保存を始めました。スマホの「ダウンロード」に入っていなければ、設定の「学習の記録」からもう一度書き出してください。",
  bakFail: "控えを保存できませんでした。設定の「学習の記録」から書き出してください。",
  studyNote: "練習の時間は、問題を解いている間と「聞いて読む」の間を数えます。しばらくさわらないと止まります。流し聞きは別に数えます。",
};

// ---------- 小さな道具 ----------
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const abs = p => new URL(p, location.href).href;
const togglePick = (cur, next, empty = null) => (cur === next ? empty : next);
function ymd(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
// 一日の境目は午前4時（夜ふかしで「今日」が切れないように・週の始まりも月曜の午前4時）。
// 「今日」を決めるのは dayKey だけ＝記録・復習の日・今日の3問・週の数は、全部ここを通す。ymd をそのまま使うのは書き出しのファイル名だけ
const DAY_HOUR = 4;
function dayKey(t = Date.now()) { const d = new Date(t); if (d.getHours() < DAY_HOUR) d.setDate(d.getDate() - 1); return ymd(d); }
const noonOf = day => new Date(day + "T12:00:00");
const dayStart = day => new Date(`${day}T0${DAY_HOUR}:00:00`).getTime();
function addDays(n, day = dayKey()) { const d = noonOf(day); d.setDate(d.getDate() + n); return ymd(d); }
function mondayYmd(day = dayKey()) { return addDays(-((noonOf(day).getDay() + 6) % 7), day); }
function fmt(x) { x = Math.max(0, x || 0); return Math.floor(x / 60) + ":" + String(Math.floor(x % 60)).padStart(2, "0"); }
function toast(msg, ms = 2600) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    beep.ctx = beep.ctx || new C();
    const o = beep.ctx.createOscillator(), g = beep.ctx.createGain();
    o.frequency.value = 880; g.gain.value = 0.0001;
    o.connect(g); g.connect(beep.ctx.destination);
    const t = beep.ctx.currentTime; g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.start(t); o.stop(t + 0.3);
  } catch (_) {}
}
// 正解の音＝短い2つの音（合わせて0.25秒・合図の音より小さく）。設定で切れる。呼ぶのは、問題の画面で正解したときだけ（本番の途中と流し聞きでは鳴らさない）
function okTone() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C || S.settings.okSound === false) return;
    const c = beep.ctx = beep.ctx || new C(); if (c.state === "suspended") c.resume();
    [[659, 0], [988, 0.1]].forEach(([hz, at]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.frequency.value = hz; g.gain.value = 0.0001; o.connect(g); g.connect(c.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.start(t); o.stop(t + 0.16);
    });
  } catch (_) {}
}
function vibe(ms = 12) { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} }
function makeTabId() {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (_) {}
  return "t-" + fbRid();
}
const TAB_ID = makeTabId();

// ---------- 検証と記録の初期化・単一トランザクション保存（IndexedDB 1ストア1レコード） ----------
// listen＝日ごとの練習の秒・bg＝日ごとの流し聞きの秒・bak＝記録の控え { at 取った時刻, ask 「あとで」を押した時刻 }（この端末だけ・書き出しには入れない）
// goal＝1日のめやす { min 分, askAt 「上げてみる？」と最後に聞いた時刻, was 上げた日だけ＝前の段 }・saveAsk＝結果の画面で保存の案内を1回だけ出した時刻（この端末だけ）
function blank() { return { v: 1, settings: { accent: 0 }, rec: {}, flow: [], listen: {}, bg: {}, reports: [], exams: {}, today: null, pack: null, draft: null, draftMore: [], draftEnd: 0, ansDone: [], bak: { at: 0, ask: 0 }, goal: goodGoal(null), saveAsk: 0, rev: 1 }; }
function cloneObj(x) { return JSON.parse(JSON.stringify(x)); }
const isObj = v => v != null && typeof v === "object" && !Array.isArray(v);
const isNum = v => typeof v === "number" && Number.isFinite(v);
const isNonEmptyStr = v => typeof v === "string" && v.trim().length > 0;
const isYmd = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const CONF_VALS = ["sure", "maybe", "exam"];
const MODE_VALS = ["today", "box", "practice", "exam"];

function hasAnsDone(s, id) {
  return !!(id && isObj(s) && Array.isArray(s.ansDone) && s.ansDone.includes(id));
}
function markAnsDoneInto(s, id) {
  if (!id || !isObj(s)) return;
  s.ansDone = Array.isArray(s.ansDone) ? s.ansDone.filter(isNonEmptyStr) : [];
  if (!s.ansDone.includes(id)) s.ansDone.push(id);
  if (s.ansDone.length > 40) s.ansDone = s.ansDone.slice(-40);
}
function fixOldRate(st) {
  if (!isObj(st)) return;
  if ("rate" in st && !(isNum(st.rate) && st.rate > 0)) { delete st.rate; delete st.rateMine; }
  if ("rateMine" in st && typeof st.rateMine !== "boolean") delete st.rateMine;
  if (!st.rateMine && st.rate === 1.1) delete st.rate;
  if (!("rate" in st)) delete st.rateMine;
}
function badRec(r, strict = false) {
  if (!isObj(r)) return "形";
  if (!Array.isArray(r.hist)) return "hist";
  for (const h of r.hist) {
    if (!isObj(h) || !isNum(h.t) || h.t < 0 || typeof h.ok !== "boolean") return "hist の中身";
    if (h.pt != null && !(isNum(h.pt) && (!strict || (Number.isInteger(h.pt) && h.pt >= 0 && h.pt <= 6)))) return "hist の中身";
    if (strict && ((h.conf != null && !CONF_VALS.includes(h.conf)) || (h.mode != null && !MODE_VALS.includes(h.mode)))) return "hist の中身";
    if (strict && h.out !== undefined && typeof h.out !== "boolean") return "hist の中身";
  }
  for (const k of ["n", "ok", "last"]) if (r[k] != null && !(isNum(r[k]) && r[k] >= 0)) return k;
  if (strict) {
    if (!Number.isInteger(r.n) || r.n < 0 || !Number.isInteger(r.ok) || r.ok < 0 || r.ok > r.n) return "n/ok";
    if (r.lastOk != null && typeof r.lastOk !== "boolean") return "lastOk";
  }
  if (r.box != null && !(isObj(r.box) && (strict ? Number.isInteger(r.box.stage) && r.box.stage >= 1 : isNum(r.box.stage)) && isYmd(r.box.due))) return "box";
  return "";
}
const badExam = e => !(isObj(e)
  && isNum(e.best) && Number.isInteger(e.best) && e.best >= 0 && e.best <= 14
  && isNum(e.last) && Number.isInteger(e.last) && e.last >= 0 && e.last <= 14
  && isNum(e.n) && Number.isInteger(e.n) && e.n >= 0
  && (e.t == null || (isNum(e.t) && e.t >= 0))
  && (e.rate == null || (isNum(e.rate) && e.rate > 0))
  && (e.ids == null || (Array.isArray(e.ids) && e.ids.length === 5 && e.ids.every(x => isNonEmptyStr(x)))));
const badSecs = ([k, v]) => !isYmd(k) || !isNum(v) || v < 0;   // 日ごとの秒（listen・bg）の1日分
const badBak = b => !(isObj(b) && isNum(b.at) && b.at >= 0 && isNum(b.ask) && b.ask >= 0);
const GOALS = [5, 7, 9, 11, 13, 15];   // めやすの段（分）
// めやすの形が違えば、5分から始めるだけ（断らない・ほかの記録は残す）
const goodGoal = g => (isObj(g) && GOALS.includes(g.min) && isNum(g.askAt) && g.askAt >= 0 ? Object.assign({ min: g.min, askAt: g.askAt }, GOALS.includes(g.was) ? { was: g.was } : {}) : { min: GOALS[0], askAt: 0 });
const badToday = t => !(isObj(t) && isYmd(t.date) && Array.isArray(t.ids) && Array.isArray(t.done)
  && [...t.ids, ...t.done].every(x => isNonEmptyStr(x)));
const badDraft = d => !(isObj(d) && isNonEmptyStr(d.id) && isObj(d.inputs) && isObj(d.self)
  && (d.rate == null || (isNum(d.rate) && d.rate > 0))
  && (d.t == null || isNum(d.t))
  && (d.ansId == null || isNonEmptyStr(d.ansId))
  && (d.kind === "q" || (d.kind === "exam" && isNum(d.no) && Array.isArray(d.ids) && d.ids.length === 5 && d.ids.every(x => isNonEmptyStr(x))
    && isNum(d.p1) && Array.isArray(d.res) && d.res.every(r => isObj(r) && isNonEmptyStr(r.id) && typeof r.ok === "boolean"))));
function badImportSettings(st) {
  if (st === undefined) return false;
  if (!isObj(st)) return true;
  if ("accent" in st && !(Number.isInteger(st.accent) && st.accent >= 0 && st.accent < ACCENTS.length)) return true;
  if (["paper", "okSound"].some(k => k in st && typeof st[k] !== "boolean")) return true;
  if ("rate" in st && !(isNum(st.rate) && st.rate >= 0.8 && st.rate <= 2.0)) return true;
  if ("rateMine" in st && (typeof st.rateMine !== "boolean" || !("rate" in st))) return true;   // 速さの無い rateMine は値によらず断る
  return false;
}
function badImportReport(r) {
  if (!isObj(r)) return true;
  if (typeof r.rid !== "string" || !/^[A-Za-z0-9_-]{8,40}$/.test(r.rid)) return true;
  if (![...FB_KINDS_Q, ...FB_KINDS_SET].includes(r.kind)) return true;
  if (r.from !== "問題" && r.from !== "設定") return true;
  if (typeof r.id !== "string" || typeof r.text !== "string") return true;
  if (!isNum(r.t) || r.t <= 0) return true;
  if (typeof r.pack !== "string" || typeof r.shell !== "string") return true;
  if (!isNum(r.sent) || r.sent < 0) return true;
  return false;
}

// 取り込みの検査は、この関数1つ。直さずに断る＝壊れた所を見つけたら理由を返し、1か所も入れ替えない。
// 返り値＝空文字なら受け付ける・文字があれば断る理由
function recConflict(r) {
  const okH = r.hist.filter(h => h.ok).length, ngH = r.hist.length - okH;
  if (r.n === 0 && r.hist.length) return "解いた回数が0なのに履歴がある";
  if (r.n > 0 && !r.hist.length) return "解いた回数が1以上なのに履歴がない";
  if (r.hist.length > r.n || okH > r.ok || ngH > r.n - r.ok) return "履歴と回数・正解数が合わない";
  if (r.lastOk != null && r.hist.length && r.lastOk !== r.hist[r.hist.length - 1].ok) return "最後の正解・不正解が履歴と合わない";
  return "";
}
function examConflict(no, e) {
  if (e.n === 0 && (e.best !== 0 || e.last !== 0)) return "回数が0なのに点数がある";
  if (e.last > e.best) return "最後の点数が最高点より高い";
  const ids = e.ids != null ? e.ids : legacyExamIds(no);
  if (!ids) return "問題の組み合わせが記録にない";
  if (ids.length !== 5 || new Set(ids).size !== 5) return "1回分の5問に同じ問題が2回以上入っている";   // 長さは badExam が先に5で見ている
  if (!ids.every((id, k) => ITEMS[id] && ITEMS[id].type === (k < 4 ? "sz1-pick" : "sz2-fill"))) return "今のアプリにない問題が入っている";   // 位置の種類違いも、今のアプリの組に無い問題として同じ文
  return "";
}
// 取り込みの確認の状態：importChecked＝1回目で検査を通した本文。ファイルの選び直し・本文の変更・「やり直す」で確認を解いて入力欄を戻す
let importChecked = null;
function importReset() {
  importChecked = null;
  const go = document.querySelector('[data-act="importGo"]'), rb = document.querySelector('[data-act="importRedo"]');
  const txt = document.getElementById("ioTxt"), file = document.getElementById("ioFile");
  if (go) { go.dataset.sure = ""; go.textContent = "読み込む（今の記録と入れ替え）"; }
  if (rb) rb.hidden = true;
  { const n = document.getElementById("ioNote"); if (n) n.hidden = true; }
  if (txt) txt.readOnly = false;
  if (file) file.disabled = false;
}
// importProblem が返すわけ（中の名前が入る）を、読んで分かる文にする
const importWhy = why => (why === "このアプリの記録ではありません" ? why : why === "記録の形の版が違います" ? TXT.importVer : why.includes("今のアプリにない問題") ? TXT.importNewer : TXT.importBroken);
function importProblem(x) {
  if (!isObj(x) || x.app !== "eigo-listening") return "このアプリの記録ではありません";
  if (x.ver !== 1) return "記録の形の版が違います";
  const bad = [["rec", isObj], ["listen", isObj], ["bg", isObj], ["settings", isObj], ["exams", isObj], ["flow", Array.isArray], ["reports", Array.isArray]]
    .filter(([k, f]) => x[k] !== undefined && !f(x[k])).map(([k]) => k);
  if (!isObj(x.rec) || bad.length) return bad.join("・") || "rec";
  if (badImportSettings(x.settings)) return "settings の中身";
  for (const [id, r] of Object.entries(x.rec)) {
    if (!isNonEmptyStr(id)) return "rec の空の問題番号";
    const why = badRec(r, true) || recConflict(r);
    if (why) return `rec の ${id}：${why}`;
  }
  for (const key of ["listen", "bg"]) if (x[key] && Object.entries(x[key]).some(badSecs)) return key + " の中身";   // bg は前の版のファイルには無い
  if (x.flow && !x.flow.every(v => isNonEmptyStr(v))) return "flow の中身";
  for (const [no, e] of Object.entries(x.exams || {})) {
    if (!isExamNo(no) || badExam(e)) return `本番 ${no} の中身`;
    const why = examConflict(no, e);
    if (why) return `本番 ${no}：${why}`;
  }
  if (x.today != null && badToday(x.today)) return "today";
  if (x.draft != null && badDraft(x.draft)) return "draft";
  if (x.reports && x.reports.some(badImportReport)) return "reports の中身";
  return "";
}

function cleanSettings(s) {
  const o = {}; if (!isObj(s)) return o;
  if (Number.isInteger(s.accent) && s.accent >= 0 && s.accent < ACCENTS.length) o.accent = s.accent;
  if ("rate" in s) { o.rate = s.rate; if ("rateMine" in s) o.rateMine = s.rateMine; }
  fixOldRate(o);
  for (const k of ["paper", "okSound"]) if (typeof s[k] === "boolean") o[k] = s[k];
  return o;
}
// 旧構成の回番号＝LEGACY_EXAM_IDS 自身のキーだけ（"toString" などの継承プロパティを旧構成と読まない）
const legacyExamIds = no => Object.prototype.hasOwnProperty.call(LEGACY_EXAM_IDS, no) && Array.isArray(LEGACY_EXAM_IDS[no]) ? LEGACY_EXAM_IDS[no] : null;
const isExamNo = no => typeof no === "string" && /^[1-9]\d{0,2}$/.test(no);
function fillLegacyExamIds(exams) {
  if (!isObj(exams)) return;
  for (const [no, e] of Object.entries(exams)) {
    const legacy = legacyExamIds(no);
    if (isObj(e) && e.ids == null && legacy) e.ids = [...legacy];
  }
}
// 表示用＝壊れていたら空で始める。書き込み用（sanitizeForWrite）＝例外をそのまま上げ、空の記録で上書きしない
function sanitizeState(rawObj, rawText) {
  try { return sanitizeForWrite(rawObj, rawText); }
  catch (_) {
    if (rawText) try { if (!localStorage.getItem(KEY + "-bak")) localStorage.setItem(KEY + "-bak", rawText); } catch (_) {}
    return blank();
  }
}
// bakFromObj＝所有を確かめた書き込みの経路だけ true（見るだけのタブの表示用では元のオブジェクトから控えを書かない）
function sanitizeForWrite(rawObj, rawText, bakFromObj = false) {
  const b = blank();
  {
    // 形の違う記録（根が非オブジェクト・v≠1）から空を作らない＝書き込みの経路は例外で止める。空から作るのは legacyInitState の「旧キーが無い」ときだけ
    if (!isObj(rawObj) || rawObj.v !== 1) throw new Error("bad state shape");
    const s = Object.assign({}, b, cloneObj(rawObj));
    let cut = 0;
    for (const k of ["settings", "rec", "listen", "bg", "exams"]) if (!isObj(s[k])) { s[k] = b[k]; cut++; }
    for (const k of ["flow", "reports", "ansDone"]) if (!Array.isArray(s[k])) { s[k] = b[k]; cut++; }
    if (badBak(s.bak)) s.bak = b.bak;   // 控えの時刻は学習の記録ではない＝形が違えば始めからに戻すだけ
    s.goal = goodGoal(s.goal);
    if (!isNum(s.saveAsk) || s.saveAsk < 0) s.saveAsk = 0;
    for (const [id, r] of Object.entries(s.rec)) {
      // 卒業の印（out）だけが壊れた1件は、印だけを外す（印の無い履歴として数える）
      if (isObj(r) && Array.isArray(r.hist)) for (const h of r.hist) if (isObj(h) && h.out !== undefined && typeof h.out !== "boolean") { delete h.out; cut++; }
      // 苦手の箱（box）だけが壊れた1問は、箱から出すだけで履歴は残す（前は、ふつうの保存で履歴ごと消えていた）
      if (isNonEmptyStr(id) && isObj(r) && badRec(r) === "box") { delete r.box; cut++; }
      if (!isNonEmptyStr(id) || badRec(r)) { delete s.rec[id]; cut++; }
    }
    for (const o of [s.listen, s.bg]) for (const e of Object.entries(o)) if (badSecs(e)) { delete o[e[0]]; cut++; }
    s.flow = s.flow.filter(x => isNonEmptyStr(x));
    s.ansDone = s.ansDone.filter(x => isNonEmptyStr(x)).slice(-40);
    // 本番の成績は1行ずつ：回番号が数字でない・中身が壊れている・ids が無く旧構成にも無い行だけ外す（全部を空にしない）
    for (const [k, e] of Object.entries(s.exams)) {
      if (!isExamNo(k) || badExam(e) || (e.ids == null && !legacyExamIds(k))) { delete s.exams[k]; cut++; }
    }
    fillLegacyExamIds(s.exams);
    if (s.today != null && badToday(s.today)) s.today = null;
    if (s.draft != null && !isObj(s.draft)) s.draft = null;
    if (s.draft != null && isObj(s.draft) && "rate" in s.draft && s.draft.rate != null && !(isNum(s.draft.rate) && s.draft.rate > 0)) {
      s.draft.rate = null;   // 不正な draft.rate のみ無効化し、途中の解答状態は残す
    }
    if (s.draft != null && badDraft(s.draft)) s.draft = null;
    if (s.draftEnd != null && !isNum(s.draftEnd)) s.draftEnd = 0;
    if (s.draft && (s.draft.t || 0) <= (s.draftEnd || 0)) s.draft = null;
    s.draftMore = (Array.isArray(s.draftMore) ? s.draftMore : []).filter(d => !badDraft(d) && !hasAnsDone(s, draftId(d)) && !(s.draft && draftId(s.draft) === draftId(d)));
    if (!s.draft && s.draftMore.length) nextDraft(s, s.draftMore);
    s.settings = cleanSettings(s.settings);
    s.reports = fbFixAll(s.reports);
    if (!isObj(s.pack) || typeof s.pack.cache !== "string") s.pack = null;
    if (!isNum(s.rev) || s.rev < 1) s.rev = 1;
    // 何かを外したときは元の記録の控えを1つ残す。IndexedDB の書き込みの経路（rawText が無い）では元のオブジェクトから作る
    if (cut && (rawText || bakFromObj)) try { if (!localStorage.getItem(KEY + "-bak")) localStorage.setItem(KEY + "-bak", rawText || JSON.stringify(rawObj)); } catch (_) {}
    return s;
  }
}

// 旧 localStorage からの移行の元。旧キーが本当に無いときだけ空から作る。読めない・解析できない・形が違うときは例外＝書かずに止める
function legacyInitState() {
  const rawText = localStorage.getItem(KEY);   // 読み取りの例外はそのまま上げる（旧記録があるか分からない＝書かない）
  if (rawText == null) return blank();
  return sanitizeForWrite(JSON.parse(rawText), rawText);   // 解析の失敗・v≠1 も例外（-bak は呼び出し側の sanitizeState が残す）
}

let S = blank();
let isOwner = false;
let storageReady = false;
let storageErr = false;
let storageWhy = "storageDown";   // storageErr のときに見せる文（TXT の名前）
let claimFull = false;   // ほかのタブはもう無いのに、書き込みが断られて引き継げなかった＝「別のタブで開いているため」とは言わない
const roMsg = () => (storageErr ? TXT[storageWhy] : claimFull ? TXT.roFullMsg : TXT.readOnlyMsg);   // 見るだけのときに押された、の知らせ
let dbPromise = null;
let dbInst = null;
let txQueue = Promise.resolve();
let ownerLockAbort = null;
let bc = null;
try { if ("BroadcastChannel" in window) bc = new BroadcastChannel("eigo-listening-sync"); } catch (_) {}

// 端末の保存のつなぎは1本を使い回す。切れたら捨てる＝次に使うときに開き直す（スマホの空きが無くなったときや、裏に長く置いたときに、ブラウザの側から切られることがある）
function dropDb(db) { if (dbInst === db) { dbInst = null; dbPromise = null; } }
function openDb() {
  if (dbPromise) return dbPromise;
  const p = dbPromise = new Promise((res, rej) => {
    if (!("indexedDB" in window)) { rej(new Error("no idb")); return; }
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => { const db = dbInst = req.result; db.onclose = () => dropDb(db); res(db); };
    req.onerror = () => rej(req.error || new Error("idb open failed"));
    req.onblocked = () => rej(new Error("idb blocked"));
  });
  p.catch(() => { if (dbPromise === p) dbPromise = null; });   // 開けなかったことは覚えない（次に使うときに、もう一度開く）
  return p;
}
const dbCut = e => !!e && e.name === "InvalidStateError";
// 取引を始める。つなぎが切れていると、ここで断られる＝まだ何も書いていないので、1回だけ開き直して始めても、記録は二重にならない
async function beginTx(mode) {
  for (let again = true; ; again = false) {
    const db = await openDb();
    try { return db.transaction([STORE_NAME], mode); }
    catch (e) { if (dbCut(e)) dropDb(db); if (!again || !dbCut(e)) throw e; }
  }
}
// 保存できなかったわけの文。空きが足りないとき以外は、もう一度押すか、開き直してもらう
const saveWhy = e => ((e && e.name === "QuotaExceededError") || /quota/i.test(String((e && e.message) || e)) ? TXT.saveFail : TXT.saveRetry);
const toastSave = why => toast(why, why === TXT.saveRetry ? 5000 : undefined);
function idbGet(store, key) {
  return new Promise((res, rej) => {
    const r = store.get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error("idb get failed"));
  });
}
function idbPut(store, val, key) {
  return new Promise((res, rej) => {
    const r = store.put(val, key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error("idb put failed"));
  });
}
async function runTx(mode, fn) {
  const tx = await beginTx(mode);
  return new Promise((res, rej) => {
    let settled = false, fnErr = null, outVal;
    const store = tx.objectStore(STORE_NAME);
    tx.oncomplete = () => { if (!settled) { settled = true; res(outVal); } };
    tx.onabort = () => { if (!settled) { settled = true; rej(fnErr || tx.error || new Error("tx aborted")); } };
    tx.onerror = e => { if (!settled) { settled = true; rej(fnErr || tx.error || (e && e.target && e.target.error) || new Error("tx error")); } };   // この時点では tx.error がまだ空のことがある
    Promise.resolve().then(() => fn(store, tx)).then(v => { outVal = v; }, err => {
      fnErr = err;
      try { tx.abort(); } catch (_) { if (!settled) { settled = true; rej(err); } }
    });
  });
}
function queuedTx(mode, fn) {
  const p = txQueue.then(() => runTx(mode, fn), () => runTx(mode, fn));
  txQueue = p.catch(() => {});
  return p;
}

const hasLocks = () => !!(navigator.locks && navigator.locks.request);
function releaseOwnerLock() {
  if (ownerLockAbort) { try { ownerLockAbort(); } catch (_) {} ownerLockAbort = null; }
}
function acquireOwnerLock(id) {
  releaseOwnerLock();
  if (!(navigator.locks && navigator.locks.request)) return Promise.resolve(false);
  return new Promise(resolve => {
    let settled = false;
    const done = ok => { if (!settled) { settled = true; resolve(ok); } };
    try {
      navigator.locks.request("eigo-owner-" + id, () => new Promise(release => {
        ownerLockAbort = release;
        done(true);
      })).catch(() => done(false));
    } catch (_) { done(false); }
  });
}
async function claimDeadOwner(otherId) {
  if (otherId === TAB_ID) return null;
  if (!hasLocks()) return null;   // locks 非対応時は安全側（明示引継に倒す）
  if (!otherId) {   // 所有者なし（前のタブがロックを取れずに作った記録）＝自分のロックを持っているので、そのまま所有者になる
    try {
      return await queuedTx("readwrite", async store => {
        const latest = await idbGet(store, MAIN_KEY);
        if (!latest || latest.owner) return latest;
        const next = sanitizeForWrite(latest, null, true);
        next.owner = TAB_ID; next.ownerAt = Date.now(); next.rev = (latest.rev || 0) + 1;
        await idbPut(store, next, MAIN_KEY);
        return next;
      });
    } catch (_) { claimFull = true; return null; }
  }
  try {
    return await navigator.locks.request("eigo-owner-" + otherId, { ifAvailable: true }, async lock => {
      if (!lock) return null;
      return queuedTx("readwrite", async store => {
        const latest = await idbGet(store, MAIN_KEY);
        if (!latest || latest.owner !== otherId) return latest;
        const next = sanitizeForWrite(latest, null, true);
        next.owner = TAB_ID;
        next.ownerAt = Date.now();
        next.rev = (latest.rev || 0) + 1;
        await idbPut(store, next, MAIN_KEY);
        return next;
      }).catch(() => { claimFull = true; return null; });
    });
  } catch (_) { return null; }
}
function notifySync(type) {
  try { if (bc) bc.postMessage({ type, owner: S.owner || TAB_ID, rev: S.rev || 1, from: TAB_ID }); } catch (_) {}
}
// 採点の途中の画面で、操作が別のタブへ移った（移っていた）＝この画面の採点は、もう古いかもしれない。画面を閉じて、ホームに戻す。
// 途中の採点は、押すたびに保存してある＝ホームの「続ける」が、いつも保存されている最新の途中から始める。まだ保存できていない採点だけは、閉じない
function leaveOldGrade() {
  if (!PACK) return false;
  const it = V.name === "q" && V.st ? curItem() : null, q = it && it.type === "sz2-fill" && V.st.done && !V.st.recorded, x = V.name === "examEnd" && !V.saved;
  if (!q && !x) return false;
  const id = q ? V.st.ansId : examId(V), kept = q ? V.st.kept : V.kept;
  if (!hasDraft(S, id) && !draftOver(S, id, kept)) return false;
  stopAudio(); keepAwake(false); TAB = "home"; go({ name: "home" });
  return true;
}
function syncViewFromState() {
  if (!PACK) return false;
  let changed = false;
  if (V.name === "q" && V.st) {
    const it = curItem();
    if (V.st.ansId && hasAnsDone(S, V.st.ansId)) {
      if (!V.st.done || !V.st.recorded) changed = true;
      V.st.done = true; V.st.recorded = true;
    } else if (it && it.type === "sz2-fill" && draftOver(S, V.st.ansId, V.st.kept)) {
      if (!V.st.done || !V.st.recorded) changed = true;
      V.st.done = true; V.st.recorded = true;
    }
  } else if (V.name === "examEnd" && draftOver(S, examId(V), V.kept)) {
    if (!V.saved || !V.sz1Recorded) changed = true;
    V.saved = true; V.sz1Recorded = true;
  }
  return changed;
}
function handleOwnerLost(cur) {
  const wasOwner = isOwner;
  isOwner = false; claimFull = false;   // 今度は本当に、別のタブが持っている
  releaseOwnerLock();
  ratePreview = null; pendingRate = null;
  S = sanitizeState(cur);
  const left = leaveOldGrade();
  applyRate();
  rateFix = 0; syncRateUi();   // 再生の速さと画面の表示（バー・倍率）を確定値にそろえ、バーは動かせなくする
  document.querySelectorAll("input[data-rate]").forEach(i => { i.disabled = true; });
  if (V.name === "exam") {
    examTok++; stopAudio(); keepAwake(false);
    V.paused = true; V.lostOwner = true;
    mountPlayer(vPlayer()); paintPlayer();
  }
  if (wasOwner || left) toast(left ? TXT.lostGrade : TXT.lostOwner, left ? 6000 : 4000);
  if (PACK) {
    if (!inQuestion() && V.name !== "settings") render();
    else renderBannerOnly();
  }
}
function renderBannerOnly() {
  const b = document.getElementById("roBanner");
  if (b) { b.outerHTML = vRoBanner(); return; }
  const app = $("#app");
  if (app && !isOwner) {
    const h = vRoBanner();
    if (h) app.insertAdjacentHTML("afterbegin", h);
  }
}

async function initStorage() {
  try {
    await openDb();
    // Web Locks が使えるのにロックを取れなかったら、所有者にならない（読むだけ＋「このタブで続ける」で取り直す）
    const lockOk = (await acquireOwnerLock(TAB_ID)) || !hasLocks();
    let cur = await queuedTx("readwrite", async store => {
      let existing = await idbGet(store, MAIN_KEY);
      if (existing && isObj(existing) && existing.v === 1) return existing;
      if (existing != null) throw new Error("bad main");   // 形の違う記録を上書きしない（書かずに読むだけで起動）
      // 未作成のときだけ、旧 localStorage から1回限り原子的に取り込む（旧キーは残す）。ロックを取れないタブは書かない
      if (!lockOk) return null;
      const init = legacyInitState();
      init.owner = TAB_ID;
      init.ownerAt = Date.now();
      init.migratedFromV1 = true;
      init.rev = 1;
      await idbPut(store, init, MAIN_KEY);
      return init;
    });
    if (!cur) {
      // 未移行でロックが取れない＝旧記録を読むだけで表示する。移行は「このタブで続ける」が書き込みのトランザクションの中で行う（takeoverOwner）
      let rawText = null, rawObj = null;
      try { rawText = localStorage.getItem(KEY); rawObj = JSON.parse(rawText || "null"); } catch (_) {}
      S = sanitizeState(rawObj, rawText);
      isOwner = false;
      releaseOwnerLock();
      storageReady = true;
      storageErr = false;
      return;
    }
    if (lockOk && cur.owner !== TAB_ID) {
      const claimed = await claimDeadOwner(cur.owner);
      if (claimed) cur = claimed;
      else {
        try {
          const latest = await queuedTx("readonly", store => idbGet(store, MAIN_KEY));
          if (latest && isObj(latest)) cur = latest;
        } catch (_) {}
      }
    }
    S = sanitizeState(cur);
    isOwner = cur.owner === TAB_ID;
    if (!isOwner) releaseOwnerLock();
    storageReady = true;
    storageErr = false;
  } catch (e) {
    releaseOwnerLock();
    storageWhy = saveWhy(e) === TXT.saveFail ? "storageFull" : e && e.message === "no idb" ? "storageDown" : "storageBad";
    // IDB 利用不可時は旧キーを直接破壊せず安全側（保存不可）として起動
    let rawText = null, rawObj = null;
    try { rawText = localStorage.getItem(KEY); rawObj = JSON.parse(rawText || "null"); } catch (_) {}
    S = sanitizeState(rawObj, rawText);
    isOwner = false;
    storageReady = false;
    storageErr = true;
  }
}

// 保存の確定待ちの関門：保存（IDB のトランザクション）が確定するまで、画面の押す操作（data-act・下のタブ）は無視する。
// 個々の画面に分岐を足さず、「確定してから次へ」を1か所でそろえる。IDB が止まったときに画面ごと固まらないよう、5秒で関門は開く
let busyN = 0, busyAt = 0;
const uiBusy = () => busyN > 0 && Date.now() - busyAt < 5000;
async function commitState(mutator, opts = {}) {
  if (opts.silent) return commitStateInner(mutator, opts);   // 裏の更新（checkSaved など）は関門を数えない＝押した操作を止めない
  busyN++; busyAt = Date.now();
  try { return await commitStateInner(mutator, opts); }
  finally { busyN = Math.max(0, busyN - 1); }
}
// まだ書いていない練習の秒も、この保存に乗せる＝答えるたびに端末へ残る。
// ページがすぐ消えると、閉じるときの保存（syncSaveOnLeave）は間に合わないことがある（本物の Chrome で確かめた）
async function commitStateInner(mutator, opts) {
  const own = opts.secs || opts.allowForce || !isOwner || storageErr || !storageReady ? null : takeSecs();
  if (!own) return commitTx(mutator, opts);
  const res = await commitTx(async (s, cur, store) => { const keep = await mutator(s, cur, store); if (keep !== false) addSecs(s, own); return keep; }, { ...opts, secs: own });
  if (!res.ok || res.aborted) backSecs(own);
  return res;
}
async function commitTx(mutator, opts) {
  if (storageErr || !storageReady) {
    if (!opts.silent) toast(roMsg(), 5000);
    return { ok: false, reason: "unavailable" };
  }
  if (!isOwner && !opts.allowForce) {
    if (!opts.silent) toast(roMsg(), 3500);
    return { ok: false, reason: "not_owner" };
  }
  try {
    let outcome = null;
    const saved = await queuedTx("readwrite", async (store, tx) => {
      let cur = await idbGet(store, MAIN_KEY);
      // 未移行（ロックが取れずに読むだけで起動したタブ）の引き継ぎだけ、同じトランザクションの中で記録の有無を確かめてから旧 localStorage から作る
      if (cur == null && opts.allowForce) cur = Object.assign(legacyInitState(), { rev: 0, migratedFromV1: true });
      if (!cur || !isObj(cur)) throw new Error("missing state");
      if (!opts.allowForce && cur.owner !== TAB_ID) {
        outcome = { ok: false, reason: "lost_owner", cur };
        return null;
      }
      const next = sanitizeForWrite(cur, null, true);
      next.owner = TAB_ID;
      next.ownerAt = cur.ownerAt || Date.now();
      next.migratedFromV1 = true;
      const keep = await mutator(next, cur, store);   // store＝同じトランザクションで別キーへ書く必要があるときだけ使う（取り込みの1世代退避）
      if (keep === false) {
        outcome = { ok: true, aborted: true, state: next };
        return null;
      }
      next.rev = (cur.rev || 0) + 1;
      await idbPut(store, next, MAIN_KEY);
      outcome = { ok: true, state: next };
      return next;
    });
    if (outcome && outcome.reason === "lost_owner") {
      handleOwnerLost(outcome.cur);
      return outcome;
    }
    if (saved) {
      if (opts.secs) dropSecs(opts.secs);   // この保存で書き終えた秒（足し直すと二重になる）
      S = saved; keepSecs();
      isOwner = true;
      notifySync("update");
      return { ok: true, state: saved };
    }
    return outcome || { ok: false, reason: "aborted" };
  } catch (e) {
    const why = saveWhy(e);
    if (!opts.silent) toastSave(why);
    return { ok: false, reason: "io_error", why };
  }
}

async function takeoverOwner() {
  if (storageErr || !storageReady) { toast(TXT[storageWhy], 5000); return false; }
  const hadOwner = isOwner, full = claimFull;
  if (!(await acquireOwnerLock(TAB_ID)) && hasLocks()) { toast(TXT.lockFail, 4000); return false; }   // 取れなければ書かない
  const doTake = () => commitState(next => {
    next.owner = TAB_ID;
    next.ownerAt = Date.now();
  }, { allowForce: true });
  // 元のタブが音声を保存している間は引き継がない（同じロックが空いているときだけ書く）
  let res;
  if (hasLocks()) {
    try { res = await navigator.locks.request(PACK_SAVE_LOCK, { ifAvailable: true }, lock => lock ? doTake() : null); }
    catch (_) { res = null; }
    if (!res) { toast(TXT.lockFail, 4000); if (!hadOwner) releaseOwnerLock(); return false; }
  } else res = await doTake();
  if (!res.ok) {
    if (!hadOwner) releaseOwnerLock();
    return false;
  }
  claimFull = false;
  notifySync("takeover");
  toast(full ? TXT.roFullOk : TXT.takeoverOk);
  if (!hadOwner) leaveOldGrade();
  if (!inQuestion()) {
    try { await loadPack(false); } catch (_) {}
  } else if (S.pack && PLAY_CACHE !== S.pack.cache) {
    reloadPackLater = true;
  }
  render();
  return true;
}

async function reconcileState() {
  if (!storageReady || storageErr) return;
  try {
    const cur = await queuedTx("readonly", store => idbGet(store, MAIN_KEY));
    if (!cur || !isObj(cur)) return;
    if (cur.owner !== TAB_ID) {
      const changed = isOwner || (cur.rev || 0) > (S.rev || 0);
      if (changed) handleOwnerLost(cur);
      return;
    }
    if ((cur.rev || 0) > (S.rev || 0)) {
      const prevPack = S.pack && S.pack.cache;
      S = sanitizeState(cur); keepSecs();
      const synced = syncViewFromState();
      if (!pendingRate) { ratePreview = null; applyRate(); }
      const nextPack = S.pack && S.pack.cache;
      if (prevPack !== nextPack) {
        if (inQuestion()) reloadPackLater = true;
        else { try { await loadPack(false); } catch (_) {} }
      }
      const activeEl = document.activeElement;
      const keepFocus = activeEl && (activeEl.matches("input[data-rate], textarea, input[data-in]"));
      if (PACK && ((synced && !keepFocus) || (!inQuestion() && V.name !== "settings" && !keepFocus))) render();
    }
  } catch (_) {}
}
if (bc) {
  bc.addEventListener("message", e => {
    const d = e.data;
    if (!d || d.from === TAB_ID) return;
    reconcileState();
  });
}

// ---------- まだ書いていない秒（練習・流し聞き） ----------
// 画面の S にはその場で足し、端末には SEC_SAVE ごとにまとめて書く（鳴っている間ずっと書かない＝電池と動きのため）。
// secWait＝まだ書き始めていない秒・secBusy＝いま書いている途中の秒。どちらも S を保存した値に入れ替えた直後に足し直す（表示の分が前より減らない）
const SEC_SAVE = 15000;
const noSecs = () => ({ listen: {}, bg: {} });
let secWait = noSecs(), secBusy = [];
const hasSecs = p => Object.keys(p.listen).length + Object.keys(p.bg).length > 0;
function addSecs(s, p) {
  for (const key of ["listen", "bg"]) for (const [k, d] of Object.entries(p[key])) if (isYmd(k) && isNum(d) && d > 0) s[key][k] = (s[key][k] || 0) + d;
}
function keepSecs() { for (const p of [secWait, ...secBusy]) addSecs(S, p); }
function takeSecs() {   // 書き始める＝待ちから途中へ移す（無ければ null）
  if (!hasSecs(secWait)) return null;
  const p = secWait; secWait = noSecs(); secBusy.push(p);
  return p;
}
function dropSecs(p) { secBusy = secBusy.filter(x => x !== p); }
function backSecs(p) { if (p && secBusy.includes(p)) { dropSecs(p); addSecs(secWait, p); } }   // 書けなかった＝待ちへ戻す（次に書く）

// 連続書き込み（練習の秒・スライダードラッグ中の仮保持）を間引いて IDB へ確定する。早いほうの予定を残す
let saveTimer = null, saveDue = 0, pendingRate = null, ratePreview = null;
function scheduleSave(ms = 400) {
  if (!isOwner || storageErr || !storageReady) return;
  const due = performance.now() + ms;
  if (saveTimer && saveDue <= due) return;
  clearTimeout(saveTimer);
  saveDue = due; saveTimer = setTimeout(() => { flushPending(); }, ms);
}
async function flushPending() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const secs = takeSecs();
  const ratePatch = pendingRate; pendingRate = null;
  if (!secs && !ratePatch) return true;
  const res = await commitState(s => {
    if (secs) addSecs(s, secs);
    if (ratePatch && isNum(ratePatch.rate) && ratePatch.rate > 0) {
      s.settings.rate = clampRate(ratePatch.rate);
      s.settings.rateMine = true;
    }
  }, { silent: true, secs });
  if (res.ok) {
    if (ratePatch && !pendingRate) { ratePreview = null; syncRateUi(); }
    return true;
  }
  backSecs(secs);
  if (res.reason !== "lost_owner") {
    if (ratePatch && !pendingRate) {
      ratePreview = null; rateFix = 0; applyRate(); syncRateUi();
      if (res.reason === "unavailable") toast(TXT[storageWhy], 5000);
      else if (res.reason !== "not_owner") toastSave(res.why || TXT.saveFail);
    }
  }
  return false;
}
function syncSaveOnLeave(extraMutator, onCommitted) {
  if (!isOwner || storageErr || !storageReady) return;
  const secs = takeSecs();
  const ratePatch = pendingRate; pendingRate = null;
  if (!secs && !ratePatch && !extraMutator) return;
  const write = db => {
    let wrote = false;
    const tx = db.transaction([STORE_NAME], "readwrite");
    tx.oncomplete = () => { if (wrote) dropSecs(secs); else backSecs(secs); if (wrote && onCommitted) try { onCommitted(); } catch (_) {} };
    tx.onabort = () => backSecs(secs);   // 開いたまま戻ってきたときに、次の保存で書く
    const store = tx.objectStore(STORE_NAME);
    const r = store.get(MAIN_KEY);
    r.onsuccess = () => {
      const cur = r.result;
      if (!cur || cur.owner !== TAB_ID) return;
      const next = sanitizeForWrite(cur, null, true);
      if (secs) addSecs(next, secs);
      if (ratePatch && isNum(ratePatch.rate) && ratePatch.rate > 0) { next.settings.rate = clampRate(ratePatch.rate); next.settings.rateMine = true; }
      if (extraMutator && extraMutator(next) === false && !secs && !ratePatch) return;
      next.rev = (cur.rev || 0) + 1;
      store.put(next, MAIN_KEY);
      wrote = true;
    };
  };
  const reopen = () => { openDb().then(write).catch(() => backSecs(secs)); }, db = dbInst;
  if (!db) { reopen(); return; }
  try { write(db); }
  catch (e) { if (dbCut(e)) { dropDb(db); reopen(); } else backSecs(secs); }   // つなぎが切れていた＝まだ何も書いていないので、1回だけ開き直す
}

// ---------- ご意見・不具合の報告 ----------
function fbRid() {
  const a = "0123456789abcdefghijklmnopqrstuvwxyz";
  let s = "";
  try { for (const x of crypto.getRandomValues(new Uint8Array(40))) { if (x < 252) s += a[x % 36]; if (s.length === 20) break; } } catch (_) {}
  while (s.length < 20) s += a[Math.floor(Math.random() * 36)];
  return s;
}
function fbFix(r) {
  if (!isObj(r)) return null;
  const x = Object.assign({}, r);
  if (typeof x.rid !== "string" || !/^[A-Za-z0-9_-]{8,40}$/.test(x.rid)) x.rid = fbRid();
  if (![...FB_KINDS_Q, ...FB_KINDS_SET].includes(x.kind)) x.kind = "その他";
  if (x.from !== "問題" && x.from !== "設定") x.from = "問題";
  x.id = typeof x.id === "string" ? x.id : "";
  x.text = String(x.text == null ? "" : x.text);
  x.t = Number(x.t) > 0 ? Number(x.t) : Date.now();
  x.pack = String(x.pack || ""); x.shell = String(x.shell || "");
  x.sent = Number(x.sent) > 0 ? Number(x.sent) : 0;
  return x;
}
function fbFixAll(list) { return (Array.isArray(list) ? list : []).map(fbFix).filter(Boolean); }
function fbDev() {
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPhone";
  return "PC";
}
function fbBody(r) {
  const as = Object.prototype.hasOwnProperty.call(FB_SEND_AS, r.kind) ? FB_SEND_AS[r.kind] : "";
  return { app: "sl-jhs", id: r.rid, from: r.from, kind: as || r.kind, text: ((as ? `【${r.kind}】` : "") + (r.text.trim() || "（ひとことなし）")).slice(0, FB_MAX), q: r.id || "", pack: r.pack, shell: r.shell, dev: fbDev(), t: r.t };
}
async function fbSend(r) {
  if (!FEEDBACK_URL) return "fail";
  if (r.sent) return "ok";
  if (navigator.onLine === false) return "fail";
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), 15000) : null;
  try {
    const body = fbBody(r);
    const res = await fetch(FEEDBACK_URL, { method: "POST", body: JSON.stringify(body), credentials: "omit", cache: "no-store", redirect: "follow", signal: ctl ? ctl.signal : undefined });
    const j = await res.json();
    if (j && j.ok === true) {
      const sentAt = Date.now();
      const c = await commitState(s => {
        const m = (s.reports || []).find(x => x.rid === r.rid);
        if (m) m.sent = sentAt;
      }, { silent: true });
      if (c.ok) r.sent = sentAt;
      return "ok";
    }
    return j && (j.reason === "closed" || j.reason === "limit") ? j.reason : "fail";
  } catch (_) { return "fail"; }
  finally { if (timer) clearTimeout(timer); }
}
function fbMsg(res) { return { ok: TXT.fbOk, closed: TXT.fbClosed, limit: TXT.fbLimit }[res] || TXT.fbFail; }
function fbDate(t) { const d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
let fbBusy = false;   // まとめて送っている間

function applyAccent() {
  const a = ACCENTS[S.settings.accent] || ACCENTS[0];
  document.documentElement.style.setProperty("--ac", a.c);
  document.documentElement.style.setProperty("--ac-ink", a.i);
}

// ---------- 苦手の箱 ----------
// 決まりは boxNext の1か所だけ。段 1＝まちがえた対話の翌日の確かめ・2＝最後の確かめ。返り値＝次の箱（null＝箱の外）
//   まちがえた＝翌日（対話は1段目・スピーチは2段目）／「たぶん」で正解＝箱の外なら2段目で翌日・箱の中なら同じ段で3日後
//   「自信あり」で正解＝1段目の対話は2段目で1週間後・ほかは卒業
//   日が来る前の正解＝「自信あり」でも「たぶん」でも、段も日付も変えない（同じ日の解き直しで卒業しない・自信が無いほうを後回しにしない）
//   本番で正解＝何も変えない（「自信あり」を選ばないので）
// talk＝対話か。スピーチと、いまの問題に無いものは、段が 1 でも「最後の確かめ」として扱う（前の版の記録には 1段目のスピーチがある）
const EXAM_DAY = "2027-03-03", BOX_SOON = "2027-02-01";
const boxGap = day => (day >= BOX_SOON && day <= EXAM_DAY ? 3 : 7);   // 「1週間後」の日数。2月から入試の日までは間を詰める
// 日が来たか。ふつうに付く日付は多くて7日先＝それより先の日付は、端末の時計が先へずれていた間に付いたもの。「もう来た」と読む
const dueNow = (due, day) => due <= day || due > addDays(8, day);
function boxNext(box, ok, conf, day, talk) {
  if (!ok) return { stage: talk ? 1 : 2, due: addDays(1, day) };
  if (box && !dueNow(box.due, day)) return box;
  if (conf === "maybe") return box ? { stage: box.stage, due: addDays(3, day) } : { stage: 2, due: addDays(1, day) };
  if (conf !== "sure" || !box) return box;
  return talk && box.stage === 1 ? { stage: 2, due: addDays(boxGap(day), day) } : null;
}
function addRecordTo(s, id, ok, conf, mode, extra) {
  const r = s.rec[id] || (s.rec[id] = { n: 0, ok: 0, hist: [], box: null });
  const was = r.box || null, prev = r.hist[r.hist.length - 1];
  r.n = (r.n || 0) + 1; if (ok) r.ok = (r.ok || 0) + 1;
  r.last = Date.now(); r.lastOk = ok;
  // 箱の中で「たぶん」の正解が続けて2回目＝「自信あり」と同じに進める（いつも「たぶん」を選ぶ人に、同じ問題だけが回り続けないように）
  const as = ok && conf === "maybe" && was && prev && prev.ok && prev.conf === "maybe" ? "sure" : conf;
  r.box = boxNext(was, ok, as, dayKey(r.last), !!ITEMS[id] && ITEMS[id].type === "sz1-pick");
  // 履歴は切らない（21回目で最初の1件を消さない・今週の数も履歴から数える）。
  // 箱に入っていた問題には、必ず印を付ける：out＝この解答で卒業したか。印が無い＝前の版の履歴か、箱の外で解いたとき
  r.hist.push(Object.assign({ t: r.last, ok, conf, mode }, extra || {}, was ? { out: !r.box } : {}));
  // 「苦手の箱」や形式別・本番の形で先に解いた問題は、「今日の3問」でも済みにする＝同じ日に同じ問題を2回出さない
  const t = s.today; if (t && t.date === dayKey(r.last) && t.ids.includes(id) && !t.done.includes(id)) t.done.push(id);
}
async function record(id, ok, conf, mode, extra) {
  const res = await commitState(s => addRecordTo(s, id, ok, conf, mode, extra));
  return res.ok;
}
function inBox(id) { const r = S.rec[id]; return !!(r && r.box); }
function isDue(id) { const r = S.rec[id]; return !!(r && r.box && dueNow(r.box.due, dayKey())); }
// 一度でも卒業した問題か（あとでまた箱に入っても減らない）。印の無い履歴は、前の版の決まり＝箱に入ったあと「自信あり」で正解、で数える
function everOut(r) {
  let inside = false;
  for (const h of r.hist) {
    if (h.out === true) return true;
    if (h.out === false || !h.ok || h.conf === "maybe") inside = true;
    else if (h.conf === "sure" && inside) return true;
  }
  return false;
}

// ---------- 練習の時間 ----------
// 数えるのは、問題・本番・②〜④の画面で、手か耳を使っている間だけ。流し聞きは別の欄（bg）。
// 1秒ごとと、音が止まった・画面が替わる・隠れるときに studyTick を呼び、前に呼んだ所から今までを足す（足すのはここだけ＝何回呼んでも二重にならない）
const STUDY_IDLE = 60e3;     // 音が止まっていて、さわっていない＝最後の操作か、音の終わりから
const STUDY_PAPER = 180e3;   // 同じで、記述を紙に書いている
const STUDY_AWAY = 600e3;    // 音か声出しが続いていて、さわっていない（③④はくり返しで止まらない）＝最後の操作から
const STUDY_STEP = 2e3;      // 1回に足す上限。音が鳴り続けていた間は、音の進んだ長さまで足す（画面を消すと、1秒ごとの見張りが間引かれるため）
const study = { at: null, run: false, pos: null, touch: -1e9, sound: -1e9, heard: -1e9 };   // sound＝数えている音が最後に鳴っていた時刻・heard＝音が（数えるかどうかに関わらず）最後に鳴っていた時刻
const studyKey = () => (V.name === "flowPlay" ? "bg" : ["q", "exam", "examEnd", "shadow"].includes(V.name) ? "listen" : "");
function onPaper() {   // 記述を紙に書いている画面か
  const st = V.name === "q" ? (curItem() || {}).type === "sz2-fill" && V.st : (V.name === "exam" && V.part === 2) || V.name === "examEnd" ? V.st[V.e.sz2] : null;
  return !!(st && st.paper);
}
function studyAdd() {
  const now = performance.now(), from = study.at, key = studyKey(), pos = study.pos, on = !!curFile && !au.paused && !au.ended;
  // 続いているか＝本番は進んでいる間・流し聞きは止めていない間・ほかは音が鳴っている間（③④の声に出す間は、音の終わりから数秒なので、下の60秒の線の中に入る）
  const run = !!key && (V.name === "exam" ? !V.paused && !V.finished : key === "bg" ? !V.paused : on);
  const ran = study.run || run;   // 前に呼んだときから今まで続いていた
  study.at = now; study.run = run; study.pos = on ? { file: curFile, t: au.currentTime } : null;
  if (on) study.heard = now;
  if (from == null || !key || !isOwner) return;
  let to = now;
  if (key === "bg") { if (!ran || now - study.heard > 10e3) return; }   // 着信などで音が止まったままなら数えない（話と話の間は1〜2秒）
  else if (ran && (V.name === "exam" || now <= study.touch + STUDY_AWAY)) study.sound = now;   // 本番は、進んでいる間は全部
  else if (ran) { to = study.touch + STUDY_AWAY; study.sound = -1e9; }   // 流したまま離れた＝次にさわるまで数えない
  else to = Math.min(now, Math.max(study.touch, study.sound) + (onPaper() ? STUDY_PAPER : STUDY_IDLE));
  const heard = pos && pos.file === curFile ? (au.currentTime - pos.t) / (au.playbackRate || 1) * 1000 : 0;
  const sec = Math.min(to - from, Math.max(STUDY_STEP, heard)) / 1000;
  if (!(sec > 0)) return;
  const day = dayKey();
  S[key][day] = (S[key][day] || 0) + sec;
  secWait[key][day] = (secWait[key][day] || 0) + sec;
  scheduleSave(SEC_SAVE);
}
function studyTick() { try { studyAdd(); } catch (_) { study.at = null; } }   // 数え方の思わぬ失敗で、画面の動きを止めない
setInterval(studyTick, 1000);
// さわった＝指・キー・文字の入力・ホイールと、ロック画面・イヤホンのボタン（mediaKeys）。scroll は見ない（聞いて読むの自動の送りでも起きるため）
for (const n of ["pointerdown", "keydown", "input", "wheel"]) window.addEventListener(n, () => { study.touch = performance.now(); }, { capture: true, passive: true });

// ---------- 見せる数（どの画面でも、ここから出す。新しい記録は作らず、解いた履歴と日ごとの秒から数える） ----------
const sumSecs = (o, from = "", to = "9") => Object.entries(o).reduce((n, [k, v]) => (k >= from && k <= to ? n + v : n), 0);
function minText(sec) {   // 分は切り捨て。1分に届かない間は「1分未満」・60分からは「3時間20分」
  const m = Math.floor(sec / 60), h = Math.floor(m / 60);
  return !(sec > 0) ? "0分" : m < 1 ? "1分未満" : (h ? `${h}時間` : "") + (m % 60 || !h ? `${m % 60}分` : "");
}
const todaySec = () => S.listen[dayKey()] || 0;
function weekStats() {   // 今週の月曜から今日まで（端末の時計がずれていた間の、先の日付の記録は入れない）
  const mon = mondayYmd(), t0 = dayStart(mon), t1 = dayStart(addDays(1));
  let n = 0; for (const r of Object.values(S.rec)) for (const h of r.hist) if (h.t >= t0 && h.t < t1) n++;
  return { sec: sumSecs(S.listen, mon, dayKey()), n };
}
// これまでの合計。いまの問題に無くなった問題の分も数えたままにする（減らない）
function allStats() {
  let n = 0, out = 0; for (const r of Object.values(S.rec)) { n += r.n || 0; if (everOut(r)) out++; }
  return { sec: sumSecs(S.listen), n, out, bg: sumSecs(S.bg) };
}
// やった日＝その日に1問でも解いたか、練習の時間が60秒以上。from＝この日から後だけ
function didDays(from) {
  const t0 = dayStart(from), out = new Set();
  for (const r of Object.values(S.rec)) for (const h of r.hist) if (h.t >= t0) out.add(dayKey(h.t));
  for (const [day, sec] of Object.entries(S.listen)) if (day >= from && sec >= 60) out.add(day);
  return out;
}
// 今週の月〜日
function weekDays() {
  const mon = mondayYmd(), today = dayKey(), did = didDays(mon);
  return [..."月火水木金土日"].map((name, i) => { const day = addDays(i, mon); return { name, day, done: did.has(day), state: day === today ? "now" : day < today ? "past" : "next" }; });
}
// 休み明け＝最後にやった日が3日以上前（まだ1回もやっていない人は、休み明けではない）
function afterBreak() {
  const today = dayKey(), last = [...didDays("2000-01-01")].filter(d => d <= today).sort().pop();
  return !!last && last <= addDays(-3);
}

// ---------- 1日のめやす ----------
// 5分から始めて、上げるのも下げるのも本人（設定）。届かない日や週には何もしない（下げない・触れない）
const GOAL_LAST = "2027-02-14", GOAL_HIDE = "2027-02-27";   // 上げるか聞くのはこの日まで・この日から入試の日までは「めやす」を出さない
const goalHidden = (day = dayKey()) => day >= GOAL_HIDE && day <= EXAM_DAY;
// きょうのめやす。上げた日は前の段のまま＝届いて色の変わった輪を、その場で欠けさせない（新しい段は次の日から）
const goalMin = () => (S.goal.was && dayKey(S.goal.askAt) === dayKey() ? S.goal.was : S.goal.min);
const goalSec = () => goalMin() * 60;
const goalNext = () => GOALS[GOALS.indexOf(S.goal.min) + 1] || 0;   // 0＝いちばん上（15分）
const goalWork = min => (min <= 5 ? TXT.goalWork3 : min <= 7 ? TXT.goalWorkLook : min <= 11 ? TXT.goalWorkRead : TXT.goalWork6);   // 中身の言い換え
// 「めやすを上げてみる？」と聞くか。返り値＝直近7日（今日を含む）で届いた日の数・聞かないときは 0。5つの条件が全部そろったときだけ
function goalAsk() {
  const day = dayKey(), at = S.goal.askAt < Date.now() + 864e5 ? S.goal.askAt : 0;   // 先の日付（端末の時計が狂っていたとき）は使わない
  if (!isOwner || !goalNext() || day > GOAL_LAST || todaySec() < goalSec()) return 0;
  if (at && day < addDays(7, dayKey(at))) return 0;
  const did = didDays(addDays(-2)); if (!did.has(addDays(-1)) && !did.has(addDays(-2))) return 0;   // 休み明けの直後には聞かない
  let n = 0; for (let i = 0; i < 7; i++) if ((S.listen[addDays(-i)] || 0) >= goalSec()) n++;
  return n >= 4 ? n : 0;
}

// ---------- 正解の手ごたえ ----------
// 見出しの横の一言。答える前の記録から決める：苦手の箱から卒業 → 前にまちがえた・「たぶん」だった問題を「自信あり」で正解 → ふつう（順番に1つ）
function cheerOf(id, conf, mode) {
  const r = S.rec[id], prev = r && r.hist[r.hist.length - 1], s = { rec: r ? { [id]: cloneObj(r) } : {} };
  addRecordTo(s, id, true, conf, mode);   // 写しの上で1回解いてみる（箱の決まりを2か所に書かない）
  const h = s.rec[id].hist; if (h[h.length - 1].out === true) return TXT.cheerOut;
  if (conf === "sure" && prev && (!prev.ok || prev.conf === "maybe")) return TXT.cheerBack;
  return TXT.cheers[allStats().n % TXT.cheers.length];
}

// ---------- 記録の控え ----------
const BAK_DAYS = 7, BAK_SOLVED = 10;
const recordName = () => `listening-record-${ymd()}.json`;
function recordJson() {   // today＝同じ日に別の端末で続きから。控えの時刻（bak）はこの端末だけのもの＝入れない
  return JSON.stringify({ app: "eigo-listening", ver: 1, exported: new Date().toISOString(), appVer: APP_VER, pack: PACK.version,
    settings: S.settings, rec: S.rec, flow: S.flow, listen: S.listen, bg: S.bg, goal: S.goal, reports: S.reports, exams: S.exams || {}, today: S.today || null });
}
function saveFile(name, data) {
  const u = URL.createObjectURL(new Blob([data], { type: "application/json" })), a = document.createElement("a");
  a.href = u; a.download = name; a.hidden = true;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const markBak = key => commitState(s => { s.bak[key] = Date.now(); }, { silent: true });   // key＝at 控えを取った・ask 「あとで」を押した
const packNews = () => !!(S.pack && (S.pack.broken || (REMOTE && REMOTE.version !== S.pack.version)));   // 保存の壊れ・新しい版のお知らせが出ているか
// 声をかけるか＝最後の控えか「あとで」から7日目以降（どちらも無ければ、最初に解いた日から）・その間に10問以上解いた・ほかのお知らせが出ていない
function bakAsk() {
  if (!isOwner || packNews() || vDraft()) return false;
  const ts = Object.values(S.rec).flatMap(r => r.hist.map(h => h.t)), b = Math.max(S.bak.at, S.bak.ask);
  const from = b && b < Date.now() + 864e5 ? b : Math.min(...ts);   // 先の日付（端末の時計が狂っていたとき）は使わない
  return ts.filter(t => t >= from).length >= BAK_SOLVED && dayKey() >= addDays(BAK_DAYS, dayKey(from));
}
// 消えにくい保存：ホーム画面から開いたとき、まだなら起動ごとに1回だけ頼み直す（Android の Chrome は確認の窓を出さない）
async function askPersist() {
  try {
    const st = navigator.storage;
    if (!isOwner || !st || !st.persist || !(matchMedia("(display-mode: standalone)").matches || navigator.standalone)) return;
    const ok = (st.persisted && await st.persisted()) || await st.persist();
    if (S.pack && !!S.pack.persisted !== !!ok) await commitState(s => { if (s.pack) s.pack.persisted = !!ok; }, { silent: true });
  } catch (_) {}
}

// ---------- タイムアウト付き取得（応答ヘッダだけでなく本文読み込み完了まで制限） ----------
async function fetchTimed(url, opts, ms, bodyReader) {
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const t = ac ? setTimeout(() => ac.abort(), ms) : null;
  try {
    const res = await fetch(url, Object.assign({}, opts, ac ? { signal: ac.signal } : {}));
    const val = bodyReader ? await bodyReader(res) : res;
    return { res, val };
  } finally {
    if (t) clearTimeout(t);
  }
}

// ---------- 問題パック ----------
let PACK = null, ITEMS = {}, REMOTE = null, AUDIO = {};
let PLAY_CACHE = null;
const cacheName = ver => `eigo-pack-${PACK_ID}-${ver}`;
const isOurPackCache = k => k.startsWith(`eigo-pack-${PACK_ID}-`) || k.startsWith(`pack-${PACK_ID}-`);
async function loadPack(prune) {
  const wantPack = S.pack;
  if (wantPack && "caches" in window) {
    try {
      if (await caches.has(wantPack.cache)) {
        const r = await (await caches.open(wantPack.cache)).match(abs(`packs/${PACK_ID}/pack.json`));
        if (r) {
          const p = await r.json();
          if (inQuestion()) { deferredPack = { p, cache: wantPack.cache }; return; }
          setPack(p, wantPack.cache);
          if (prune) pruneCaches(true);
          checkSaved();
          return;
        }
      }
    } catch (_) {}
    if (isOwner) await commitState(s => { if (s.pack && s.pack.cache === wantPack.cache) s.pack = null; }, { silent: true });
  }
  const { res: r, val: p } = await fetchTimed(`packs/${PACK_ID}/pack.json`, { cache: "no-cache" }, 15000, async res => {
    if (!res.ok) throw new Error("pack.json " + res.status);
    return res.json();
  });
  if (!r.ok) throw new Error("pack.json " + r.status);
  if (inQuestion()) { deferredPack = { p, cache: null }; return; }
  setPack(p, null);
}
const LEGACY_EXAM_PACKS = ["p-c54016d2bcc4", "p-460df7e72b87"];
const LEGACY_AUDIO_HASHES = {
  "audio/sz1-001.m4a": "f0e0bb9aa254cd2a12511a0c0ddc846d2b6febf77bfd23700e81ecaf6ee062d5",
  "audio/sz1-002.m4a": "f7314b1c61224a24c03f8a378827bff73631ccb95c229f6861a8344032be3388",
  "audio/sz1-003.m4a": "335790490ef19a2216c504ce77291dac8304090a00ff9f7a5e89c0eabdf033ba",
  "audio/sz1-004.m4a": "e0aeff1efebf0399fa9c41fa8f9fa54a9a4fcfc3545a3706e356014b4ad46f1c",
  "audio/sz1-005.m4a": "515c3812ee7f3f47ba9587ef1a329e20233b64a36d5722b250a3a79c27878313",
  "audio/sz1-006.m4a": "5dd070729fdeac34ef7cc5dbf9a77742413e04b78e9f791b3139430786242fbb",
  "audio/sz1-007.m4a": "84e8202ea8ed7bb88ea7e92a6b2566a8b928c13cd173bd29d1da0459a6b621a2",
  "audio/sz1-008.m4a": "91c35dd3d7d1039a723b64d624ad5f90b32f46bc4ce637db312b591f68966405",
  "audio/sz1-009.m4a": "c26a9a5a5377272a0bb9c5607d60a7eeab5dceb58d73b6053054d26a2eea9a78",
  "audio/sz1-010.m4a": "73adada95e374f80aea72d02115dade051bee3148283c81ee7f589641ca567d9",
  "audio/sz1-011.m4a": "78370b52e0753a2072a0dedbc2d796a0020e85588e094f4a2c773a05ae5c0fc8",
  "audio/sz1-012.m4a": "f849322151cfe5d305729118fce130fe9587553b9661bc7dd8f6f54c573e0713",
  "audio/sz1-013.m4a": "8e427617c1be5817e41c00878e29339505b993d085c40b5a3b51f6751654c805",
  "audio/sz1-014.m4a": "f88a07c8cd855d71f59e0754c13db839bfe1f00310434afe257a890439dab2db",
  "audio/sz1-015.m4a": "5665f6129557e047eb535e5faf23cdd8a9e75f68544c2e655fe91d384042e251",
  "audio/sz1-016.m4a": "9a306834c6e026de89b6f59aa9fc81285095a0f32ed6f7e5508a34e433b979d4",
  "audio/sz1-017.m4a": "2be341b0ed96aef5721e7baa926851ed008af929411f02de71475a3115a125e1",
  "audio/sz1-018.m4a": "b588fc2bb0d5c09218bf1c1da18c6e653ca11978920de0d860987d7026dd3c5f",
  "audio/sz1-019.m4a": "5aec09bfdea331ac57535e8b39489dc5534eee164a58adedb4c26ea18f71432a",
  "audio/sz1-020.m4a": "912d226e63644b4d6379f26be29d00e58e23e1616eb0944f8f0163f6de61ee77",
  "audio/sz1-021.m4a": "c35195e663863334c596db4f31bb45fabb6f9b3efde3c38ca31ebc02b5fe6c1b",
  "audio/sz1-022.m4a": "f3bcb6cb4327d2cad2dd23d05b48bc2daedfbfff39c1e37c1374ec5022165edc",
  "audio/sz1-023.m4a": "3e0c3d6a94b44c11d9a87923e0bb1461586eac8e4e31f01438f031e785abacf3",
  "audio/sz1-024.m4a": "86ab7f11c7acbac25db09c47d648a47a93964b1739f0325c767082ca0c5a8648",
  "audio/sz1-025.m4a": "94461617dc2a7269271bea11c658422258f71b9a081a4d22eaf9e3fcf2d2401f",
  "audio/sz1-026.m4a": "97d0121f7472d912fb39ed264efc477da32ce12dc3f1495785d6e0e26191a3e3",
  "audio/sz1-027.m4a": "efa59a20c81b1abcd1a818c6de32fd7a9afdefd8f450620743b96cff8fd007e5",
  "audio/sz1-028.m4a": "7dcb1401fa1634e478d0bce87399fb248a72ce17014b2c55bd527539581449ef",
  "audio/sz1-029.m4a": "cdbb5bbdd471d3ed9d8be8fd77e1df490353d054fbf61cee3f181e5c98eead63",
  "audio/sz1-030.m4a": "ce036149234ed5a24a9c89b9441470bf9773d04badd1cd22e556d9fd89c64386",
  "audio/sz1-031.m4a": "8b3d1296a365d1611c38b898b8e72b75e4aa07289fec6afb0bbe6d16dab5c121",
  "audio/sz1-032.m4a": "1a0e154ed5891f9d30eded761d4aca27c739fed042769599693eb4df1f9bb57c",
  "audio/sz1-033.m4a": "1b4422e627f976be7f4eae857ff2d8a9c134292758f22c319024d6a245980d83",
  "audio/sz1-034.m4a": "bf7261706453fbbf8f8e9e739b0e24c2f8301688ef6334daded41d97bc4e7d3d",
  "audio/sz1-035.m4a": "0305bfcf1362cd6c9a9ad40069b0ba1ae0be01a17ffb73e37d61cf6e23e72223",
  "audio/sz1-036.m4a": "ad50876693278a2521309619e6bbec36d5ca053c13738277fe19490e0bf60893",
  "audio/sz1-037.m4a": "1cc28e6722b0f313108e227642c5059ee806b2dbe539127738b4e274d73dd0f4",
  "audio/sz1-038.m4a": "a9c611392f0e76a57314ceb00c491cf04bdb37543a7e383192534eb8e4bb7f33",
  "audio/sz1-039.m4a": "e691848b948a8c810effabf189b9d5bbd6bde0772b6ff5b44adcbcd8005c3998",
  "audio/sz1-040.m4a": "b679b660153b705b81a41ee4cc37b0d47653bab4cabdc2a704dd8f82009f3aff",
  "audio/sz1-041.m4a": "03d2430e4bba8770cad4b201eac14323aaf4edbaeb136dc79633c82bea80859f",
  "audio/sz1-042.m4a": "8b4086a3fcc1efd00cd7bf243733718a7ff004127985c952b793edfb192c45b3",
  "audio/sz1-043.m4a": "5ef2b1452205f873bbca36e1e7c4a8ad0cfa96ab9b81b2516c7fcc08412b6030",
  "audio/sz1-044.m4a": "4bc2d8690e08083a4c5fe0a6c799aa274bc3f7bdfae69c086395c757a40e82eb",
  "audio/sz1-045.m4a": "b309181da06dfa6a7d49ea3f9e9e9bb732992f77ec928827795ebc06db572b6e",
  "audio/sz1-046.m4a": "2e8ccb9e915aa806df95234f61c4616fbbfc2456087a6b0c2a7e7c95e31365ce",
  "audio/sz1-047.m4a": "6d3177d05648f98ec13faa45f8d9bbda5cd2a87bf7b5a87468479a98bacc2520",
  "audio/sz1-048.m4a": "a9fea2ac9d8ba7e27b28e0745a9619318d0871713492458f9becfff0f4fa9078",
  "audio/sz1-049.m4a": "f69f887196feb44966e7d0747ba68fe39eaa7c97ff653e39d5f67756ff78c1d8",
  "audio/sz1-050.m4a": "2a50cfd39e0aebb72df9251dfed64d834ffe732541c56ee60883ea7e5bac2093",
  "audio/sz1-051.m4a": "c968df7cd09a13ae184444b6364ea33c47bc09cdc6442f5e3d68e492ec6c9366",
  "audio/sz1-052.m4a": "9d1021b54a514a4d0ea295223f088a7414199b880e0362fe3c7b8003717d75b1",
  "audio/sz1-053.m4a": "394d110ddf6b7ed2c4fd3f01eb00b880b7678ee0a410dd7169dd8c6534b7bef8",
  "audio/sz1-054.m4a": "09db79989c79ec4112eb3a3f17d194ba6725c86f4014e5d577645e443ee91624",
  "audio/sz1-055.m4a": "f8c404b5cf10ae8fa94b8923833c3a54e90991f5c3cf60c6579697f75e8593d7",
  "audio/sz1-056.m4a": "7761d554810dc8f6ebd98d3823762c498bc81afc5a3433d46f8acfc473ef6f8b",
  "audio/sz1-057.m4a": "22e7fd636d8e272455adf9d5dd3f90ad85d11f5bc5d338d46d0d652284f9e4a2",
  "audio/sz1-058.m4a": "a5f9dcce0e53b2004fd5b4b8afa162db4acdbe8d7150650c8046d7520ff6f7a3",
  "audio/sz1-059.m4a": "e3808bf55031ca8889b2ff03e01a8e6c17745092baa4a186341bbb18eb4f6288",
  "audio/sz1-060.m4a": "32d41520fe0c8d442359d8901414e7597e407e1bd3e0c690d462add0cbea54c5",
  "audio/sz1-061.m4a": "a3ec0ff546363953a067ad4029f9f53f8579b96b874f4faf58db7d9e6ab1c97d",
  "audio/sz1-062.m4a": "548709dd7e4dd180d654673aed25e628a49bee5c5a132c322f4e0407a4e07a91",
  "audio/sz1-063.m4a": "824475496aca99e4e645d2655f6bea5877f4c146af95c9c7ee3988f13107c8e9",
  "audio/sz1-064.m4a": "47e96c817d0e76f0bd7763b2bd2c1d701b19661b7057196c81f9a7e5ec6c3abb",
  "audio/sz1-065.m4a": "c82978bb6aa71bc931b256d25cd151f73f94775a09f97a2a7611814a527779c6",
  "audio/sz1-066.m4a": "3a5ad24b5b755157779751715da0878b7f130da2855484d3aa7bb7974ba8e9ef",
  "audio/sz1-067.m4a": "ac50eeb64b3fd4f1c171f977ea5179d8502c94f235b71fbd0881ff500ae751de",
  "audio/sz1-068.m4a": "501fd8db33396d89518ec58825148dea72b5da1771f45c5eb31f0c4e5cbadb23",
  "audio/sz1-069.m4a": "81e1afe5f4b81afba2bc48c55e85d884ed00f0d718630bf45c9f27620277ce65",
  "audio/sz1-070.m4a": "eedf15883a4921645722618181041a5f9dc9239b3a3bea2e61cb5a274d1e4626",
  "audio/sz2-001_q.m4a": "a3d7f15d41bc5867598b6d9ee94a5e989e59c88d4384aa42fdb0403f6b675eb3",
  "audio/sz2-001_speech.m4a": "3a39a73b601f1bd1d08e7d33ba7c7d904da2b06c243446f891ee600295fe27b8",
  "audio/sz2-002_q.m4a": "5374f4e496143db82ca76608acd7340c481c74a69b74f452d36bed5c0d90ded6",
  "audio/sz2-002_speech.m4a": "0ccb9b61a0783bfb9f7e827d6bcb0ad26939aa7b88cc4790a27fdc63d91d7653",
  "audio/sz2-003_q.m4a": "e8fc9d50327e2c9d1f5a4bdd25da5be597bf7f6c7aaacb309e111842f816a9a8",
  "audio/sz2-003_speech.m4a": "581fb36e68d04672632ae65677a93a4f5792fba3b37eaebc916759c7b2539008",
  "audio/sz2-004_q.m4a": "858cf47681e6f60e55feee91b839d908fe9075e53a15ac21d8b0dfb0f6b5330e",
  "audio/sz2-004_speech.m4a": "c4e303f096a7f8b210e2ca82d11acd2441cdda2903080ebe74d303ec7a8594f3",
  "audio/sz2-005_q.m4a": "f4e8df7a3b52ae4019a4ffd625f2b3f8126ccca8ea29c25184553470f2955798",
  "audio/sz2-005_speech.m4a": "1f3002183206cf0dac2a57843b7f98018b91adac24bf83b750194bd57cc92211",
  "audio/sz2-006_q.m4a": "f1669e693935aaacfb01b58c7d44a2231e36506039f6f0b5d92b8ac4ff2ad9ae",
  "audio/sz2-006_speech.m4a": "870eba2a49a81e77e2801c15f13d1a88d9c586ce69b76021892c9df586af312d",
  "audio/sz2-007_q.m4a": "2a721ba0d1cbabca285df35b305f56fdc2687eec5e6a6325359fed8282ab0035",
  "audio/sz2-007_speech.m4a": "6374e1191077a9e49248c70e395f64767895097b507bce7a59ffdf8291dfa2c0",
  "audio/sz2-008_q.m4a": "4fc6ccdfde4a4f45a7c0d491b4add3bf98e4f2e61b76fcd16c2b858ec945161a",
  "audio/sz2-008_speech.m4a": "572eec8feff8ede3641ebe59741aab225f7c376431391ba671c31eb4a9bb42a2",
  "audio/sz2-009_q.m4a": "8259a0ae886e43699266fa2df23574b957f1045ca55eb215771ce7db168c7132",
  "audio/sz2-009_speech.m4a": "2203d36644e1dfa2f81ae9b8ce155279b2feaae0a91b48cf33ccdb2b02d1ba73",
  "audio/sz2-010_q.m4a": "7e7201e1be1348be5868d69d62b4cc39da38c452818ceae5dcf506bc1193ddf0",
  "audio/sz2-010_speech.m4a": "85670b7c4a29beb19060cbcc6c19e772d3c79815dc18adb65b2164bef83f1239",
  "audio/sz2-011_q.m4a": "87c57100a814f3f751ace038f37cbb97a5af3a7e999f829cde77fa7ed84517d7",
  "audio/sz2-011_speech.m4a": "4c1d736147d586769e8c00e97cb9558531f277fb1a62e12bcbbeb4ac89f12b94",
  "audio/sz2-012_q.m4a": "b10293de3e1babb8776998257c25a4939700f5e7df93c0d0bc092a3b3d4c7446",
  "audio/sz2-012_speech.m4a": "45341b0db1234ed849bc69a9d9cea6d7d845cd420b3ad2d2b242b5873b7581a7",
  "audio/sz2-013_q.m4a": "8bf23a30a1a7861b77cf357192b83f8cae7abe499c78a4b65db8a9452724e7b9",
  "audio/sz2-013_speech.m4a": "15bb1414ede70924eda467a7bcd4a0ebe6d7714c63a122854e94915308c3eceb",
  "audio/sz2-014_q.m4a": "55357eba6bfd3b3ba2341cc97bb5056455cbb55d0324dbb88da771db4b20f5f3",
  "audio/sz2-014_speech.m4a": "784255d26a5e543460e770b9889159cefe7fcf1ef48bd9d4b9f47476f8f93fea",
  "audio/sz2-015_q.m4a": "a61993f5a0b936b4880843b4855bb77a2e06b4859cc23986ba315c42f6722ace",
  "audio/sz2-015_speech.m4a": "0f64b7e24f43ab2600d56bc0f77989507565f5328a110b0c4c1192654d83e50e",
  "audio/sz2-016_q.m4a": "f57778277ff5141bdac0cbfa73dc77fa749823adbf994e05a4e31f6eff6e3593",
  "audio/sz2-016_speech.m4a": "1a14a0e0c85d23e3fea09f7f9a018f3b0cee0100992dc6aa16a2b806f6960cee",
  "audio/sz2-017_q.m4a": "73ec5b6099a89b8b5f54b719c9f6e5ed8ed43958f12c93416be1e7ec75b804df",
  "audio/sz2-017_speech.m4a": "3e7b806226475f70ccfc837f938bfac1f2e41ce337dc397c446cdb9b19f5a84c",
  "audio/sz2-018_q.m4a": "5b9245f031c92dfa4b19e8634472b26fd707bb401a8566dde5ad3799bae3bc96",
  "audio/sz2-018_speech.m4a": "9bffdc21ff56ea984e2b39084c33094209a9fe0723f651b8280863a44e61be11",
  "audio/sz2-019_q.m4a": "d1f2ef93037b909863e5d1855d2a931b94940d42de7ef2a4faf1ae832a37334d",
  "audio/sz2-019_speech.m4a": "6cdc8be5e5169818fd92dc09cf7ac1ba0e347f7fe34185a14b9a9dd82a36dab4",
  "audio/sz2-020_q.m4a": "b0c9bf8c02c5b84497d985676f6c38205459712fdd4c644e143513890216e958",
  "audio/sz2-020_speech.m4a": "02f3b0f6dd4e90b160f29e3562d0000a206014c230f359e3dc8947bcd64d5f7a",
  "audio/sz2-021_q.m4a": "56f39ed4739e990b757f721a5b43fe5fdd9f3ef5a214a84f7afe251c0fea9f72",
  "audio/sz2-021_speech.m4a": "fb7456b84e837e19b2e8ffd6c67d9c53ae90f2ef3e4196bfce3f1fa51beca5b6",
  "audio/sz2-022_q.m4a": "2ec32d2cf6c416dae2a72dad425870aaf63ac27f99f5b54e6a654213b939e0b2",
  "audio/sz2-022_speech.m4a": "1cc48c41e5e4b442688435abf837dc64942225a284bd3ad0e0587e8b19f18c8c",
  "audio/sz2-023_q.m4a": "a91dcccf40fbf0cc3c65643fd2c9f070a6a8981135294f34671a1bd251001e69",
  "audio/sz2-023_speech.m4a": "efe413d4e83ae19cfe766a0bed20cb6f07efe207f5acf8a006a855286523429a",
  "audio/sz2-024_q.m4a": "eddeeacf1aaf4ecc3f8881a86d04ed3c91cd325f59527bd284a72342e8d266e9",
  "audio/sz2-024_speech.m4a": "45baad578bb8e4c8d1293cd57bd9f70f12a036c7496256e765859e6e5ab603ae",
  "audio/sz2-025_q.m4a": "5de80762c10bc350a298d261ab6ef709de067f13d27b15541edc640941671ddb",
  "audio/sz2-025_speech.m4a": "fe9a0bd81f18f85e8f1c5e8d8102522508dbbc76074fc3d61f321dfd43279c5b",
  "audio/sz2-026_q.m4a": "870c87e2efa95fefeccec6b74737628d10b2831e5167e3703f9acc7fdf18397f",
  "audio/sz2-026_speech.m4a": "64d9ef64516adfc1830b08e5e443c5fe21100113be5f48400f090800fb68096c",
  "audio/sz2-027_q.m4a": "2530bc2b9ef0e02f073e12bed1e734e95857750de7981e0aef84137d41e1e6d5",
  "audio/sz2-027_speech.m4a": "2f4f16953a816c21507097031d4872436131c170d916aff31e8cb9764cc6278e",
  "audio/sz2-028_q.m4a": "cd844f1defae14113e90b5207779320cc105538925ac89afbb0bf01185e27958",
  "audio/sz2-028_speech.m4a": "05a623c27a9485168f0b0522a36f962f794c82ab74a81f63b6ed2d1945f7e2f6",
  "audio/sz2-029_q.m4a": "15a55842efc4a3eea6660f6a9402045ba2814beb61dbb38e2bbeeb1e2e34c991",
  "audio/sz2-029_speech.m4a": "901e399ea05a64eb095b6ac994868d868801d4fc2c779c42a79a8fb6f371995e",
  "audio/sz2-030_q.m4a": "fd0623172a406ab5911488151026837bb6f84008b14d006100d2d80d8bbdca8f",
  "audio/sz2-030_speech.m4a": "1df0a859278e765d81321c3b1926b87f912d03eb1543b340abf7da44de70790d",
  "audio/sz2-031_q.m4a": "bed7856800222f0751d863609a6e9f1c286f3e06a410d5411ec29df2be1cbf2c",
  "audio/sz2-031_speech.m4a": "cc58cf2bf44425eeecc6a1bcef66ce35e487b9c1eea7fa07512ec6b6dfd7467e",
  "audio/sz2-032_q.m4a": "2be06c43ab6bfb19eeb6cbb0327d3ddce3ebf2eda92b7a04a121e55a85841973",
  "audio/sz2-032_speech.m4a": "5f9ad2995edf6358f0dcef8a598bae75e3431f2d697eaa5b1fb660476bfb405f",
  "audio/sz2-033_q.m4a": "76fbb3f2b8528052bfd94ee3c81356a024e86ee2c34096e339d430baed37aaac",
  "audio/sz2-033_speech.m4a": "e9e1e489a3e958b9a796452da6e21986befd52e64e2c8af5ea00b3ba65b8027f",
  "audio/sz2-034_q.m4a": "eb8376c3037c3d616c7d773ef49fa9bf4e5d96e3095c921d7c51465350a8cfbd",
  "audio/sz2-034_speech.m4a": "89c9fbb50f2e5aa752805d8f256a23c041bbee2b97253710afbeebfb67b20727",
  "audio/sz2-035_q.m4a": "eb1034215a1b555eb497743a69a8c1954a0d2d627f0290a1cffcd80585233bba",
  "audio/sz2-035_speech.m4a": "1fb5806b22032d17d0bf59603746cb09a25063ead6634b0fa13edbaa67210f89",
  "audio/sz2-036_q.m4a": "10f0695a247829d8a3422af95bf142e58096a3aaa6ec2608c7ed9d5845c3e7bf",
  "audio/sz2-036_speech.m4a": "367507f7bf0bd3fdccb6bc31d880b8d3e8b9d6ac7a1aa7a9eec1bc3a4b025d2c",
  "audio/sz2-037_q.m4a": "de4eb319900f2be2ccfbba742239a53b66362301f1c9b0551e6f1907423f3417",
  "audio/sz2-037_speech.m4a": "652d5093c67b8bd440d260ac031caa0f56598d90ef7a37f410d9dcd857a8fad4",
  "audio/sz2-038_q.m4a": "291cc4729c3f78745360568cf37f474781cefe81a99716e616b703b7d509a129",
  "audio/sz2-038_speech.m4a": "a99b589b962a7685ea83e0e2de4ac8f06658acd0f57da511d996873f49656cf7",
  "audio/sz2-039_q.m4a": "d80a81a07f7e65e504f071c939d8e813271635eec87aef9fdc907bf5e9eacc60",
  "audio/sz2-039_speech.m4a": "25714816909f72a38469dcad39b7a2cdce30860aec4aa519fc139e453d111e6a",
  "audio/sz2-040_q.m4a": "f8af86e9217657a6fb690278d9df1a8796a32adcfecfd3a298faac208ad229eb",
  "audio/sz2-040_speech.m4a": "36f44058df15776df90f6b9a8802610126e7ee663414db4150263b548b1bbcb5",
};
const LEGACY_PACK_HASHES = {
  "p-c54016d2bcc4": LEGACY_AUDIO_HASHES,
  "p-460df7e72b87": LEGACY_AUDIO_HASHES,
};
function expectedAudio(pack, file, entry) {
  const e = entry || AUDIO[file] || {};
  const legacy = pack && LEGACY_PACK_HASHES[pack.version];
  return { bytes: e.bytes || 0, sha256: e.sha256 || (legacy && legacy[file]) || "" };
}
function setPack(p, cache) {
  PACK = p; PLAY_CACHE = cache || null; ITEMS = {}; AUDIO = {};
  if (curUrl && curUrl.startsWith("blob:")) URL.revokeObjectURL(curUrl);
  curUrl = null; curFile = null;   // 版の切り替え時に前の版の音声要素を使い回さない
  for (const it of p.items) { ITEMS[it.id] = it; for (const a of Object.values(it.audio || {})) AUDIO[a.file] = a; }
  fillLegacyExamIds(S.exams);
}
// いまの版では、旧タブや旧画面のオフライン再生保護のため、完了済み旧パックキャッシュは非破壊で温存する
async function pruneCaches() {
  /* 非破壊：別タブ・旧画面が使っている完了済み旧パックキャッシュは削除しない */
}
let checking = null;
function checkSaved() { return checking || (checking = (async () => {
  const s = S.pack; if (!s || !PACK || PLAY_CACHE !== s.cache) return;
  let miss = 0;
  try {
    const files = audioFiles(PACK);
    if (!(await caches.has(s.cache))) miss = files.length;
    else {
      const c = await caches.open(s.cache);
      for (const f of files) {
        const ex = expectedAudio(PACK, f, AUDIO[f]);
        if (!(await goodAudio(await c.match(abs(`packs/${PACK_ID}/${f}`)), ex.bytes, ex.sha256))) miss++;
      }
    }
  } catch (_) { return; }
  if (!S.pack || S.pack.cache !== s.cache || (S.pack.broken || 0) === miss) return;
  S.pack.broken = miss;
  if (isOwner) await commitState(st => { if (st.pack && st.pack.cache === s.cache) st.pack.broken = miss; }, { silent: true });
  if (!inQuestion()) render();
})().finally(() => { checking = null; })); }
// 配信の一覧を照会する＝?fresh=1 で SW の保存済み一覧を通さない（保存済みの一覧を「配信中の版」と読まない）。
// 返り値＝この照会で取れた一覧の項目（取れなければ null）。保存処理はこの返り値を最後まで使い、途中で REMOTE が変わっても影響を受けない
async function checkRemote() {
  const ac = "AbortController" in window ? new AbortController() : null;
  const t = ac ? setTimeout(() => ac.abort(), 5000) : null;
  let found = null;
  try {
    const r = await fetch("packs/index.json?fresh=1", { cache: "no-store", signal: ac ? ac.signal : undefined });
    if (r.ok) {
      const ix = await r.json();
      found = (ix.packs || []).find(p => p.id === PACK_ID) || null;
    }
  } catch (_) { found = null; } finally { clearTimeout(t); }
  REMOTE = found;
  return found;
}
function audioFiles(p) {
  const out = new Set();
  for (const it of p.items) for (const a of Object.values(it.audio || {})) out.add(a.file);
  return [...out];
}
function audioInfo(p) {
  const out = {};
  for (const it of p.items) for (const a of Object.values(it.audio || {})) out[a.file] = { bytes: a.bytes || 0, sha256: a.sha256 || "" };
  return out;
}
async function sha256Hex(b) {
  if (!(window.crypto && crypto.subtle)) return null;
  try {
    const d = await crypto.subtle.digest("SHA-256", await b.arrayBuffer());
    return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, "0")).join("");
  } catch (_) { return null; }
}
async function goodAudio(r, bytes, sha) {
  if (!r || !r.ok || !sha) return null;
  const type = (r.headers.get("Content-Type") || "").toLowerCase();
  if (type.includes("text/html")) return null;
  const b = await r.blob();
  if (!b.size || (bytes && b.size !== bytes)) return null;
  const h = await sha256Hex(b);
  if (!h || h !== sha) return null;
  return b;
}
let saving = null;
// 音声の保存と引き継ぎの排他：保存は始めから終わりまで "eigo-pack-save" のロックを持ち、引き継ぎ（takeoverOwner）は同じロックが空いているときだけ書く。
// 保存の間は所有者が替わらないので、キャッシュへ書くのは「ロックを取った後に IDB で所有を確かめたタブ」だけになる
const PACK_SAVE_LOCK = "eigo-pack-save";
function holdPackSaveLock() {
  if (!hasLocks()) return Promise.resolve(() => {});
  return new Promise(resolve => {
    try {
      navigator.locks.request(PACK_SAVE_LOCK, { ifAvailable: true }, lock => {
        if (!lock) { resolve(null); return; }
        return new Promise(release => resolve(release));
      }).catch(() => resolve(null));
    } catch (_) { resolve(null); }
  });
}
async function ownerInDb() {
  try { const cur = await queuedTx("readonly", store => idbGet(store, MAIN_KEY)); return !!(cur && cur.owner === TAB_ID); }
  catch (_) { return false; }
}
// 保存が止まったわけ。端末が返す英語の文や番号は、そのまま見せない
function sayWhy(e) {
  const m = String((e && e.message) || e);
  if ((e && e.name === "QuotaExceededError") || /quota/i.test(m)) return "スマホの空きが足りません";
  return /[ぁ-ん]/.test(m) ? m : "電波が弱いか、つながりにくくなっています";
}
async function savePack() {
  if (!isOwner) { toast(roMsg(), 3500); return; }
  if (saving && !saving.failed) return;
  if (!("caches" in window)) { toast("このブラウザは保存に対応していません"); return; }
  const releaseSave = await holdPackSaveLock();
  if (!releaseSave) { toast(TXT.lockFail, 4000); return; }
  if (!(await ownerInDb())) { releaseSave(); reconcileState(); toast(roMsg(), 3500); return; }   // ロックを取った後に所有を確かめる（取る前に引き継がれていたら書かない）
  saving = { done: 0, total: 0, err: null };
  render();
  try {
    // 保存を始めたときの一覧（remote）を最後まで使う。版が合わないときも、キャッシュは消さない（使用中の完了済みの保存を守る）
    const remote = await checkRemote();
    if (!remote) throw new Error("ネットにつながっていません");
    const name = cacheName(remote.version);
    const c = await caches.open(name);
    const packUrl = abs(`packs/${PACK_ID}/pack.json`);
    let p = null;
    const old = await c.match(packUrl);
    if (old) { try { p = await old.json(); } catch (_) { p = null; } }
    if (p && p.version !== remote.version) p = null;   // 名前と中身の合わない pack.json は使わない（取り直して上書きする）
    if (!p) {
      const { val: txt } = await fetchTimed(`packs/${PACK_ID}/pack.json?fresh=1`, { cache: "no-store" }, 15000, async res => {
        if (!res.ok) throw new Error("pack.json " + res.status);
        return res.text();
      });
      try { p = JSON.parse(txt); } catch (_) { throw new Error("問題のファイルが壊れています（もう一度）"); }
      if (!isObj(p) || p.version !== remote.version) throw new Error("問題を新しくしている途中です（少し待ってから）");   // 書く前に照らす
      await c.put(packUrl, new Response(txt, { headers: { "Content-Type": "application/json" } }));
    }
    const files = audioFiles(p), info = audioInfo(p);
    saving.total = files.length;
    for (const f of files) {
      const u = abs(`packs/${PACK_ID}/${f}`), ex = expectedAudio(p, f, info[f]);
      const have = await c.match(u);
      if (!have || !(await goodAudio(have, ex.bytes, ex.sha256))) {
        const { val: b } = await fetchTimed(`packs/${PACK_ID}/${f}?fresh=1`, { cache: "no-store" }, 15000, res => goodAudio(res, ex.bytes, ex.sha256));
        if (!b) throw new Error("音声の一部を取れませんでした");
        await c.put(u, new Response(b, { headers: { "Content-Type": "audio/mp4" } }));
      }
      saving.done++;
      if (saving.done % 5 === 0 || saving.done === files.length) paintSaving();
    }
    let miss = 0;
    for (const f of files) {
      const ex = expectedAudio(p, f, info[f]);
      if (!(await goodAudio(await c.match(abs(`packs/${PACK_ID}/${f}`)), ex.bytes, ex.sha256))) miss++;
    }
    if (miss) throw new Error("保存が " + miss + " 本足りません");
    await c.put(abs("packs/index.json"), new Response(JSON.stringify({ packs: [remote] }), { headers: { "Content-Type": "application/json" } }));
    let persisted = false;
    try { persisted = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch (_) {}
    const packMeta = { version: p.version, cache: name, files: files.length, at: Date.now(), persisted };
    const savedRes = await commitState(st => { st.pack = packMeta; }, { silent: true });
    if (!savedRes.ok) throw new Error("保存状態の記録に失敗しました（もう一度お試しください）");
    if (inQuestion()) deferredPack = { p, cache: name };
    else { setPack(p, name); await pruneCaches(); }
    saving = null;
    retryAud();
    toast("オフラインで使えます（音声 " + files.length + " 本）");
  } catch (e) {
    saving.err = sayWhy(e);
    saving.failed = true;
  } finally {
    releaseSave();
  }
  if (inQuestion()) paintSaving(); else render();
}
let deferredPack = null;   // { p, cache }
const inQuestion = () => ["q", "exam", "examEnd", "flowPlay", "shadow"].includes(V.name);
const isLoopView = () => V.name === "flowPlay" || V.name === "shadow";
const hasPlayer = () => ["q", "exam", "flowPlay", "shadow"].includes(V.name);
function paintSaving() {
  const b = document.getElementById("saveBar"), t = document.getElementById("saveTxt");
  if (b && saving) b.style.width = (saving.total ? saving.done / saving.total * 100 : 0) + "%";
  if (t && saving) t.textContent = `保存中 ${saving.done} / ${saving.total || "…"}（画面を開いたままにしてください）`;
}

// ---------- 再生（audio 要素は1つ・検証済みの音声を Blob で流す） ----------
const au = $("#au");
let curFile = null, curUrl = null, pending = null, playTok = 0, srcAt = 0;
async function audioUrl(file) {
  const a = expectedAudio(PACK, file), u = abs(`packs/${PACK_ID}/${file}`), net = `${u}?v=${encodeURIComponent(PACK.version)}`;
  if (PLAY_CACHE && "caches" in window) {
    let b = null;
    try { if (a.sha256 && await caches.has(PLAY_CACHE)) b = await goodAudio(await (await caches.open(PLAY_CACHE)).match(u), a.bytes, a.sha256); } catch (_) {}
    if (b) return URL.createObjectURL(b);
    try { await checkRemote(); } catch (_) {}
    if (REMOTE && REMOTE.version !== PACK.version) throw new Error("ver");
    if (!a.sha256) throw new Error("gone");
    let got = null;
    try {
      const out = await fetchTimed(`${u}?fresh=1`, { cache: "no-store" }, 15000, async res => {
        const ct = (res.headers.get("Content-Type") || "").toLowerCase();
        const blob = res.ok && !ct.includes("text/html") ? await goodAudio(res.clone(), a.bytes, a.sha256) : null;
        return { ct, blob };
      });
      got = out.val;
    } catch (_) {}
    // 再生のときは保存を書き換えない（自己補修はやめた）。この版の大きさと SHA-256 に合うネットの音声だけをその場で鳴らし、
    // 保存の直しは「保存し直す」（savePack）だけが行う
    if (got && got.blob) {
      checkSaved();
      return URL.createObjectURL(got.blob);
    }
    checkSaved();
    throw new Error("gone");
  }
  // 未保存時のオンライン再生でも、版付き取得＋サイズ・SHA-256 検証を必ず通してから Blob で再生する
  if (!a.sha256) {
    try { await checkRemote(); } catch (_) {}
    if (REMOTE && REMOTE.version !== PACK.version) throw new Error("ver");
    throw new Error("gone");
  }
  let r = null, got = null;
  try {
    const out = await fetchTimed(net, { cache: "no-store" }, 15000, async res => {
      const ct = (res.headers.get("Content-Type") || "").toLowerCase();
      const blob = res.ok && !ct.includes("text/html") ? await goodAudio(res.clone(), a.bytes, a.sha256) : null;
      return { ct, blob };
    });
    r = out.res; got = out.val;
  } catch (_) {}
  if (got && got.blob) return URL.createObjectURL(got.blob);
  if (r && r.ok && got && !got.ct.includes("text/html")) {
    try { await checkRemote(); } catch (_) {}
    if (REMOTE && REMOTE.version !== PACK.version) throw new Error("ver");
  }
  throw new Error("gone");
}
let slowNow = false;   // 解説の「ゆっくり」で鳴らしている間だけ true（選んだ速さの保存は変えない）
function finish(v) {
  const p = pending; pending = null;
  clearInterval(segTimer); segTimer = null; clearTimeout(segEnd); segEnd = null;   // 鳴り終わった・止めた・鳴らせなかった＝止める所の見張りも終える
  if (slowNow) { slowNow = false; applyRate(); }
  if (p) p.res(v);
}
function whenMeta() {
  if (au.readyState >= 1) return Promise.resolve();
  return new Promise(res => {
    const done = () => { au.removeEventListener("loadedmetadata", done); au.removeEventListener("error", done); clearTimeout(t); res(); };
    const t = setTimeout(done, 3000);
    au.addEventListener("loadedmetadata", done); au.addEventListener("error", done);
  });
}
let lastSeg = false;
// opts＝解説の「聞く」からだけ渡す：run（鳴らしている印＝XP）・slow（ゆっくり）
async function playFile(file, from = 0, to = null, opts = null) {
  const tok = ++playTok;
  if (XP && XP !== (opts && opts.run)) endXp();   // ほかの所から鳴らし始めた＝解説の「聞く」は終わり
  finish(false);
  if (curFile !== file) {
    let url;
    try { url = await audioUrl(file); }
    catch (e) {
      const why = e && e.message === "ver" ? TXT.verChanged : TXT.audioGone;
      setAudState(file, why);
      if (tok === playTok) failPlay(why);
      return false;
    }
    setAudState(file, "ok");
    if (tok !== playTok) { if (url.startsWith("blob:")) URL.revokeObjectURL(url); return false; }
    if (curUrl && curUrl.startsWith("blob:")) URL.revokeObjectURL(curUrl);
    curUrl = url; curFile = file; au.src = url; srcAt = performance.now();
    if (from > 0) { await whenMeta(); if (tok !== playTok) return false; }
  }
  slowNow = !!(opts && opts.slow);
  applyRate();
  // いつも位置を合わせてから鳴らす（近いからと省かない）。先に位置・後から play＝音はその位置から出る
  try { au.currentTime = from; } catch (_) {}
  lastSeg = to != null;
  return new Promise(res => {
    pending = { res, to, tok };
    if (to != null) watchSeg();
    if (V.name === "exam" && (V.paused || document.hidden)) { examHold(); return; }
    if (isLoopView() && V.paused) return;   // 流し聞き・②〜④：音を取りに行っている間に一時停止を押した＝▶（ACT.play）が、待っているこの音を鳴らす
    startPlay(tok);
  });
}
const isAbort = err => !!err && err.name === "AbortError";   // 止めた・切り替えたせいで前の play() が失敗しただけ＝知らせない
const playErr = err => { if (!isAbort(err)) failPlay(); };
function startPlay(tok) {
  progressAt = performance.now();
  const pr = au.play();
  if (pr && pr.catch) pr.catch(err => { if (isAbort(err)) return; if (pending && pending.tok === tok) { failPlay(); } });
}
function examHold() {
  if (V.name !== "exam" || V.finished) return;
  const was = V.paused;
  V.paused = true; au.pause();
  if (!was) { V.held = V.held ?? V.cue; cue("止まりました。▶ で続けます"); mountPlayer(vPlayer()); }
}
let progressAt = 0, lastT = -1, watchAt = 0;
setInterval(() => {
  const now = performance.now(), gap = now - watchAt; watchAt = now;
  if (!pending || au.paused || au.ended || !curFile) return;
  if (gap > 2500) { progressAt = now; return; }
  if (now - progressAt > (au.readyState < 3 ? 20000 : 8000)) { failPlay(TXT.stall); au.pause(); }
}, 1000);
function failPlay(msg) {
  toast(msg || "再生できませんでした（もう一度押してください）");
  if (curUrl && curUrl.startsWith("blob:")) URL.revokeObjectURL(curUrl);
  curUrl = null; curFile = null; unlocked = false;
  finish(false); if (V.name === "q") V.st.wait = false;
}
// 聞いた回数（右上の丸）＝頭から鳴らすと決めた印（st.wait）があって、本文が本当に鳴り出したときに1つ増やす。鳴り出す前の押し直し・失敗・質問への切り替えでは増えない
function countPlay() {
  const st = V.name === "q" && V.st; if (!st || !curFile || au.paused) return;
  st.on = curFile;   // この回で鳴らした音声（前の回に読んだ音声が残っているだけのときと分ける）
  if (!st.wait || curFile !== mainFile(curItem())) return;
  st.wait = false; st.full = false; st.plays++;
  document.querySelectorAll(".dots i").forEach((x, k) => x.classList.toggle("on", st.plays > k));
  const g = document.querySelector(".guide"); if (g) g.classList.add("off");
}
function stopAudio() { playTok++; loopTok++; endXp(); au.pause(); finish(false); }
// 区間の終わりの見張り。残りが少なくなったら残り時間ちょうどのタイマーも掛ける（40ミリ秒の刻みの分だけ次の文へはみ出さない）
// 位置を動かしている途中（seeking）は、前の位置の時刻を返すことがあるので見ない
let segTimer = null, segEnd = null;
const segDone = () => !!pending && pending.to != null && !au.seeking && au.currentTime >= pending.to - 0.005;
function endSeg() { au.pause(); finish(true); }
function watchSeg() {
  clearInterval(segTimer);
  segTimer = setInterval(() => {
    if (!pending || pending.to == null) { clearInterval(segTimer); segTimer = null; return; }
    if (segDone()) { endSeg(); return; }
    const left = (pending.to - au.currentTime) / (au.playbackRate || 1) * 1000;
    if (left < 60 && !au.seeking && !au.paused && !segEnd) segEnd = setTimeout(() => { segEnd = null; if (segDone()) endSeg(); }, Math.max(0, left));
  }, 40);
}

// ---------- 再生の速さ（端末に保存・次に開いても続く） ----------
const clampRate = x => Math.min(2.0, Math.max(0.8, x));
function curRate() {
  const p = +ratePreview;
  if (isNum(p) && p > 0) return clampRate(p);
  const r = +S.settings.rate;
  return isFinite(r) && r > 0 ? clampRate(r) : RATE_DEFAULT;
}
const slowOf = r => Math.max(0.6, r * 0.75);   // 「ゆっくり」＝選んでいる速さの 0.75倍
function activeRate() {
  if ((V.name === "exam" || V.name === "examEnd") && isNum(V.rate) && V.rate > 0) return clampRate(V.rate);
  return slowNow ? slowOf(curRate()) : curRate();
}
const toDisp = r => r / RATE_BASE;
const toReal = d => Math.round(d * RATE_BASE * 1000) / 1000;
const snapDisp = d => Math.min(DISP[DISP.length - 1], Math.max(DISP[0], Math.round(d * 10) / 10));
function fmtRate(r) { const d = toDisp(r), d1 = Math.round(d * 10) / 10; return Math.abs(d - d1) < 0.005 ? d1.toFixed(1) : d.toFixed(2); }
let rateFix = 0, rateFixT = null;
function applyRate() {
  const r = activeRate();
  try { au.preservesPitch = true; au.webkitPreservesPitch = true; au.mozPreservesPitch = true; } catch (_) {}
  try {
    if (Math.abs(au.defaultPlaybackRate - r) > 0.001) au.defaultPlaybackRate = r;
    if (Math.abs(au.playbackRate - r) > 0.001) au.playbackRate = r;
  } catch (_) {}
}
au.addEventListener("loadedmetadata", applyRate);
au.addEventListener("play", applyRate);
au.addEventListener("ratechange", () => {
  const r = activeRate();
  if (Math.abs(au.playbackRate - r) < 0.001 && Math.abs(au.defaultPlaybackRate - r) < 0.001) return;
  if (++rateFix > 3) return;
  clearTimeout(rateFixT); rateFixT = setTimeout(() => { rateFix = 0; }, 1000);
  applyRate();
});
const rateP = r => Math.min(1, Math.max(0, (toDisp(r) - DISP[0]) / (DISP[DISP.length - 1] - DISP[0])));
const onTick = (x, r) => Math.abs(x - toDisp(r)) < 0.005;
function syncRateUi() {
  const r = curRate(), v = snapDisp(toDisp(r));
  document.querySelectorAll(".rateui").forEach(ui => {
    ui.style.setProperty("--p", rateP(r));
    ui.classList.remove("drag");
    ui.querySelectorAll(".rateNow, .bubble").forEach(x => { x.textContent = fmtRate(r); });
    ui.querySelectorAll(".ticks span").forEach(x => x.classList.toggle("on", onTick(+x.dataset.r, r)));
    const inp = ui.querySelector("input[data-rate]");
    if (inp) { inp.value = String(v); inp.setAttribute("aria-valuetext", fmtRate(r) + "倍"); }
    const off = ui.querySelector(".rateOff");
    if (DISP.some(x => onTick(x, r))) { if (off) off.remove(); }
    else if (!off) { const note = ui.querySelector("p.small:not(.rateOff)"); if (note) note.insertAdjacentHTML("beforebegin", `<p class="small rateOff" style="margin:0">${esc(TXT.rateOff)}</p>`); }
  });
  paintRate(r);
}
function paintRate(r) {   // バーの外に出ている速さの字
  document.querySelectorAll('[data-act="rate"], .rateLbl').forEach(b => { b.textContent = fmtRate(r) + "倍"; });
  document.querySelectorAll(".examRateTxt").forEach(x => { x.textContent = TXT.examRate(fmtRate(r)); });
}
function vRatePanel() {
  const r = curRate(), v = snapDisp(toDisp(r)), p = (v - DISP[0]) / (DISP[DISP.length - 1] - DISP[0]);
  return `<div class="rateui" style="--p:${p}">
    <div class="rateval num"><b class="rateNow">${fmtRate(r)}</b><span>倍</span></div>
    <div class="rangewrap"><span class="bubble num" aria-hidden="true">${fmtRate(r)}</span>
      <input type="range" class="rate" data-rate data-v0="${v}" min="${DISP[0]}" max="${DISP[DISP.length - 1]}" step="0.1" value="${v}" ${isOwner ? "" : "disabled"} aria-label="再生の速さ" aria-valuetext="${fmtRate(r)}倍">
      <div class="ticks num" aria-hidden="true">${DISP.map(x => `<span class="${onTick(x, r) ? "on" : ""}" data-r="${x}">${x.toFixed(1)}</span>`).join("")}</div></div>
    ${DISP.some(x => onTick(x, r)) ? "" : `<p class="small rateOff" style="margin:0">${esc(TXT.rateOff)}</p>`}
    <p class="small" style="margin:0">${esc(TXT.rateNote)}</p></div>`;
}
function onRateInput(el, done) {
  if (!isOwner) return;
  if (el.dataset.v0 !== undefined) { if (+el.value === +el.dataset.v0) return; delete el.dataset.v0; }
  const r = clampRate(toReal(snapDisp(+el.value)));
  ratePreview = r; rateFix = 0; applyRate();
  pendingRate = { rate: r };
  const ui = el.closest(".rateui");
  if (ui) {
    ui.style.setProperty("--p", rateP(r));
    ui.querySelectorAll(".rateNow, .bubble").forEach(x => { x.textContent = fmtRate(r); });
    ui.querySelectorAll(".ticks span").forEach(x => x.classList.toggle("on", onTick(+x.dataset.r, r)));
    ui.classList.toggle("drag", !done);
  }
  el.setAttribute("aria-valuetext", fmtRate(r) + "倍");
  paintRate(r);
  document.querySelectorAll(".rateOff").forEach(x => x.remove());
  if (done) flushPending(); else scheduleSave();
}
au.addEventListener("play", () => { progressAt = performance.now(); });
au.addEventListener("timeupdate", () => {
  if (au.currentTime !== lastT) { lastT = au.currentTime; progressAt = performance.now(); }
  if (segDone()) endSeg();
  countPlay(); studyTick(); paintPlayer();
});
au.addEventListener("ended", () => {
  if (V.name === "q" && curFile && curFile === mainFile(curItem())) V.st.full = true;  // 終わりまで聞いた＝次に「最初から再生」を押したら、聞いた回数に数える
  studyTick(); finish(true); paintPlayer();
});
au.addEventListener("error", () => { if (pending) failPlay("音声を読み込めませんでした（もう一度押してください）"); });
const SILENT = (() => {
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
  b.fill(128, 44);
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return "data:audio/wav;base64," + btoa(s);
})();
let clickSeq = 0, unlockSeq = -1;
function unlockAudio() {
  if (unlockSeq === clickSeq) return;
  unlockSeq = clickSeq;
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) { beep.ctx = beep.ctx || new C(); if (beep.ctx.resume) beep.ctx.resume(); }
  } catch (_) {}
  try {
    playTok++; finish(false);
    if (curUrl && curUrl.startsWith("blob:")) URL.revokeObjectURL(curUrl);
    curUrl = null; curFile = null;
    au.src = SILENT; srcAt = performance.now();
    const p = au.play(); if (p && p.catch) p.catch(() => {});
  } catch (_) {}
}
au.addEventListener("playing", () => { countPlay(); studyTick(); paintPlayer(); });
au.addEventListener("pause", () => {
  studyTick();
  if (XP && pending && pending.to != null && au.paused && !au.ended && !segDone()) finish(false);   // 解説の「聞く」の途中で、下の一時停止や端末の都合で止まった＝そこで終わり
  if (V.name === "exam" && pending && !V.paused && !au.ended && !(pending.to != null && au.currentTime >= pending.to)) {
    V.held = V.held ?? V.cue;
    V.paused = true;
    cue("止まりました。▶ で続けます");
    mountPlayer(vPlayer());
  }
  if (isLoopView() && pending && !V.paused && !au.ended && performance.now() - srcAt > 400 && !(pending.to != null && au.currentTime >= pending.to)) {
    V.paused = true;
    mountPlayer(vPlayer());
  }
  paintPlayer();
});

// ---------- 3段の解説の「聞く」 ----------
// XP＝いま解説から鳴らしているもの { key ボタンの名前, sid いまの文 }。ボタンの名前＝readExplain の plays（"k"・"oア"・"k1"・"t1"）・"s:文"（その文だけ）・末尾の "~" は「ゆっくり」
let XP = null;
const audStates = {};   // 版/音声 → "wait" 確かめている・"ok" 鳴らせる・それ以外は鳴らせないわけの文
const audKey = file => (PACK ? PACK.version : "") + "/" + file;
const audState = file => (curFile === file ? "ok" : audStates[audKey(file)] || "");
function setAudState(file, v) { audStates[audKey(file)] = v; paintXp(); }
// 読めなかった印を消して、いま出ている解説の音声を確かめ直す（音声の保存が済んだとき）
function retryAud() {
  for (const k of Object.keys(audStates)) if (audStates[k] !== "ok" && audStates[k] !== "wait") delete audStates[k];
  if (V.name === "q" && document.querySelector("[data-xp]")) primeXp();
}
function endXp() { if (XP) { XP = null; paintXp(); } }
// 解説を出したら、その問題の音声を先に確かめて（大きさと SHA-256）audio 要素へ入れておく＝押した操作の中でそのまま鳴る。
// 合わない・確かめられない音声は、その問題の「聞く」を押せないままにして、わけを出し続ける（下の ▶ で読み込めたら直る）。
// 読めなかった音声は、解説を開き直したとき（次に解いたとき）と保存が済んだときに、もう一度確かめる。同じ解説の描き直しでは確かめ直さない
async function primeXp() {
  const file = mainFile(curItem()), was = audState(file);
  if (was === "ok" || was === "wait" || (was && primeXp.st === V.st)) return;
  primeXp.st = V.st;
  setAudState(file, "wait");
  let url;
  try { url = await audioUrl(file); }
  catch (e) { if (audState(file) === "wait") setAudState(file, e && e.message === "ver" ? TXT.verChanged : TXT.audioGone); return; }
  for (let i = 0; i < 20 && !curFile && !pending && !au.paused; i++) await new Promise(r => setTimeout(r, 50));   // 解錠の無音（0.1秒）が鳴り終わるのを待つ
  const still = V.name === "q" && V.st.done && mainFile(curItem()) === file;
  if (still && curFile !== file && !pending && au.paused) {
    if (curUrl && curUrl.startsWith("blob:")) URL.revokeObjectURL(curUrl);
    curUrl = url; curFile = file; au.src = url; srcAt = performance.now();
    whenMeta().then(paintPlayer);   // 下の時間（0:00 / 0:32）は長さが分かってから出し直す
  } else URL.revokeObjectURL(url);
  setAudState(file, "ok");
}
// 区間を順に鳴らす。続きでない所は 0.4秒あける。鳴っているボタンをもう一度押すと止まる
async function runXp(key, sid, spans, slow) {
  if (XP && XP.key === key) { stopAudio(); return; }
  stopAudio();
  const file = mainFile(curItem()), run = XP = { key, sid };
  paintXp();
  for (let i = 0; i < spans.length; i++) {
    if (i) await new Promise(r => setTimeout(r, 400));
    if (XP !== run) return;
    const ok = await playFile(file, spans[i].start, spans[i].end, { run, slow });
    if (XP !== run) return;
    if (!ok) break;
  }
  endXp();
}
// 解説の画面の、鳴っている印・押せる押せない・音声の知らせを、いまの状態にそろえる（描き直さない）
function paintXp() {
  const root = V.name === "q" ? document.querySelector("[data-xp]") : null, it = root && curItem(), x = root && explainOf(it);
  if (!x) return;
  const file = mainFile(it), aud = audState(file);
  let sid = XP ? XP.sid : "";
  if (curFile === file && !au.paused && !au.seeking) {   // いま鳴っている文（全部を通して聞いているときも）
    const t = au.currentTime + 0.05, tr = x.track;
    let k = -1; for (let i = 0; i < tr.length; i++) if (tr[i].start <= t) k = i;
    sid = k >= 0 && t < (k + 1 < tr.length ? Math.min(tr[k + 1].start, tr[k].end + 1) : tr[k].end + 0.3) ? tr[k].sid : "";
    if (XP) XP.sid = sid;
  }
  const key = XP ? XP.key : "", now = [aud, key, sid].join("|");
  if (root.dataset.seen === now) return;
  root.dataset.seen = now;
  root.querySelectorAll("[data-xb]").forEach(b => { b.disabled = aud !== "ok"; b.classList.toggle("on", !!key && b.dataset.xb === key); });
  root.querySelectorAll("[data-sid]").forEach(b => b.classList.toggle("now", !!sid && b.dataset.sid === sid));
  const note = root.querySelector(".xpAud");
  if (note) { const wait = !aud || aud === "wait"; note.hidden = aud === "ok"; note.classList.toggle("wait", wait); note.textContent = aud === "ok" ? "" : wait ? TXT.xpWait : aud; }
  root.querySelectorAll("[data-cap]").forEach(c => {   // 「この文から続けて聞く」「聞き比べる」の間だけ、いま鳴っている文をボタンの下に出す
    const on = !!key && c.dataset.cap === key, s = on && sid ? x.by[sid] : null;
    c.hidden = !on;
    if (!on) c.textContent = "";
    else if (s) c.innerHTML = `${xpName(it, s.who) ? `<span class="w">${esc(xpName(it, s.who))}</span>` : ""}<span lang="en">${xpMarked(s.text, (x.marks[key] || []).filter(m => m.sid === sid))}</span>${s.ja ? `<span class="jl xpJ">${esc(s.ja)}</span>` : ""}`;
  });
}

let wake = null;
async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); }
    if (!on && wake) { await wake.release(); wake = null; }
  } catch (_) { wake = null; }
}
document.addEventListener("visibilitychange", () => {
  studyTick();   // 隠れる前までの分も、このあとの保存に入れる
  if (!document.hidden) {
    if (V.name === "q" || V.name === "exam" || V.name === "shadow") keepAwake(true);
    reconcileState();
  } else {
    if (V.name === "exam") examHold();
    syncSaveOnLeave();
  }
});
window.addEventListener("focus", () => { reconcileState(); });

// ---------- 画面の状態 ----------
let V = { name: "home" };
let TAB = "home";
let rateOpen = false;
let reloadPending = false;
let reloadPackLater = false;
function go(v) {
  studyTick();   // ここまでの分を、離れる画面の分として足す
  const outside = !["q", "exam", "examEnd", "flowPlay", "shadow"].includes(v.name), kept = outside ? flushPending() : null;   // 数える画面を離れたら、ここまでの秒をすぐ書く
  if (reloadPending && outside && v.name !== "end") { kept.finally(() => location.reload()); return; }
  if (deferredPack && outside) { setPack(deferredPack.p, deferredPack.cache); deferredPack = null; reloadPackLater = false; pruneCaches(); }
  if (reloadPackLater && outside) { reloadPackLater = false; loadPack().then(() => { if (!inQuestion()) render(); }).catch(() => {}); }
  rateOpen = false;
  if (v.name === "end") openEnd(v);
  V = v; newScene(); mediaKeys(); window.scrollTo(0, 0); render(); syncHist();
}

// 解説を見返す画面を開く。見るだけ＝「記録ずみ」の印を付けた写しを出すので、記録・苦手の箱・点・自分で採点は変わらない
function openReview(id, st, ret) {
  ret.backY = window.scrollY;
  go({ name: "q", review: true, mode: "practice", label: "", ids: [id], i: 0, results: [], ret, xpJa: ret.xpJa, t0: Date.now(), st: Object.assign({}, st, { recorded: true, submitting: false, doneAt: null, open: {}, fb: null }) });
  keepAwake(true);
}
const reviewBack = () => (V.ret && V.ret.name === "shadow" ? TXT.toRead : TXT.toEnd);
// 結果の画面に入るたび（②や解説から戻ったときも）：輪の動きの始まり・「めやすを上げてみる？」・保存の案内を決める。描くだけの所（vEnd）では決めない＝描き直しで変わらない
function openEnd(E) {
  const now = todaySec();
  E.from = E.seen ?? E.sec0 ?? now; if (E.from > now) E.from = 0;   // 前に見せた所から、今の所まで（途中で日が替わったら 0 から）
  E.seen = now;
  if (!isOwner) return;
  const n = E.ask ? 0 : goalAsk();
  if (n) {   // 聞いた時刻は、答えなくても残す（7日に1回まで）
    E.ask = { n, min: S.goal.min, next: goalNext() }; S.goal.askAt = Date.now();
    commitState(s => { s.goal.askAt = Date.now(); }, { silent: true });
  }
  if (E.mode === "today" && !S.pack && !S.saveAsk && !todayLeft()) {   // 音声を保存しないまま、はじめて「今日の3問」が終わった＝1回だけ案内
    E.save = true; S.saveAsk = Date.now();
    commitState(s => { s.saveAsk = Date.now(); }, { silent: true });
  }
}
const todayLeft = () => (S.today && S.today.date === dayKey() ? S.today.ids.filter(id => !S.today.done.includes(id)).length : 0);   // 今日の3問で、まだの数

// ---------- 端末の「戻る」（Android の戻るボタン・画面の端からのスワイプ） ----------
// ホームのほかの画面にいる間だけ、履歴の控えを1つ上に持つ。「戻る」で控えが外れたら、その画面に見えている「戻る／やめる」と同じことをして（backStep）、
// まだホームのほかなら history.forward() で控えの上に戻る。ホームでは控えを片づけておく＝いままでどおりアプリが閉じる。
// 戻るたびに積み直す（pushState）と、画面にさわらずに続けて戻ったとき、Chrome が「さわらずに積まれた履歴」を飛ばして、アプリごと閉じる（本物の Chrome で確かめた）
const H = window.history, hist = { n: 0, move: 0, fwd: false };   // move＝自分で動かしている間（その知らせでは画面を動かさない）・fwd＝控えが1つ上に残っている
if (H && "scrollRestoration" in H) H.scrollRestoration = "manual";   // 戻ったときの画面の位置は、アプリが決める（任せておくと、ブラウザが後から、離れた画面のほうの位置へ動かしてしまう）
const histUp = () => !!(H.state && H.state.up);
function syncHist() {
  if (!H || !H.pushState || hist.move) return;
  const want = V.name !== "home";
  if (want === histUp()) return;
  if (want && !hist.fwd) { H.pushState({ up: 1 }, ""); return; }
  const id = hist.move = ++hist.n;
  if (want) H.forward(); else H.back();
  setTimeout(() => {   // 知らせが来ない（控えが無くなっていた）＝いまの所から数え直す
    if (hist.move !== id) return;
    hist.move = 0; hist.fwd = false;
    if (histUp() && V.name === "home") H.replaceState(null, ""); else syncHist();
  }, 1500);
}
window.addEventListener("popstate", () => {
  const mine = hist.move; hist.move = 0; hist.fwd = !histUp();
  if (!mine && !histUp() && V.name !== "home" && !uiBusy()) backStep();   // 保存の確定待ちの間は、画面のボタンと同じく何もしない
  syncHist();
});
// いまの画面に見えている「戻る／やめる」と同じ動き
function backStep() {
  if (rateOpen) { rateOpen = false; mountPlayer(vPlayer()); paintPlayer(); return; }   // 速さの小窓が開いていれば、まず閉じる
  switch (V.name) {
    case "settings": case "examIntro": ACT.back(); break;
    case "shadow": case "flowPlay": ACT.loopStop(); break;
    case "end": ACT.home(); break;
    case "practice": case "flow": stopAudio(); ACT.home(); break;
    case "q": if (V.review) ACT.endBack(); else ACT.quit(); break;
    case "exam": {   // 「やめる」と同じ2段の確かめ。1回目は見せるだけ（3秒で元に戻る）
      const el = document.querySelector('[data-act="examQuit"]') || { dataset: {} }, again = performance.now() - (V.backAt ?? -1e9) < 3000;
      V.backAt = performance.now();
      if (again) { el.dataset.sure = "1"; ACT.examQuit({}, el); break; }
      if (el.dataset.sure !== "1") ACT.examQuit({}, el);
      toast(TXT.backAgain, 3000); break;
    }
    case "examEnd": ACT.examLeave(); break;
  }
}

// 直前に「一度も聞いていない回」を通せるように、本番の形の後ろ3回分のまだ解いていない問題は、選ぶ順のいちばん最後（前に解いた問題より後ろ）に置く
// （今日の3問・もう3問・形式別の選び方だけ。隠さない＝本番の形の一覧からはいつでも解ける）
const lastExamIds = () => new Set((PACK.exams || []).slice().sort((a, b) => a.no - b.no).slice(-3).flatMap(e => [...e.sz1, e.sz2]));
// 1つ前の回（今日の3問・もう3問）で解いた最後の n 問（対話2・スピーチ1）に、はじめて解いた問題が1つも無かったか。履歴から読む
function onlyReview(pool, n) {
  const got = pool.flatMap(id => (S.rec[id] ? S.rec[id].hist : []).filter(h => h.mode === "today").map(h => ({ t: h.t, first: h === S.rec[id].hist[0] })));
  return got.length >= n && !got.sort((a, b) => b.t - a.t).slice(0, n).some(x => x.first);
}
// 今日の3問＝対話2問＋スピーチ1話。順＝復習の日が来た苦手 → まだ解いていない → 前に解いた → 直前用に残した3回分。
// ただし、2回続けて復習だけにはしない＝1つ前の回にはじめての問題が無かったら、1問はまだ解いていない問題にする（対話もスピーチも。残っていなければ、そのまま）。
// 日の来た復習が多くたまっている間（対話は 5×2＝10問・スピーチは 5×1＝5話 を超える間）は、これをやめて復習を先に減らす＝苦手の箱が増え続けないように
const DUE_FIRST = 5;
function pickToday() {
  const t = S.today;
  const isSz1 = id => ITEMS[id].type === "sz1-pick";
  if (t && t.date === dayKey() && Array.isArray(t.ids) && t.ids.every(id => ITEMS[id])) {
    const n1 = t.ids.filter(isSz1).length;
    if (n1 === TODAY_SZ1 && t.ids.length - n1 === TODAY_SZ2) return t;
  }
  const sz1 = PACK.items.filter(i => i.type === "sz1-pick").map(i => i.id);
  const sz2 = PACK.items.filter(i => i.type === "sz2-fill").map(i => i.id);
  const done = t && t.date === dayKey() && Array.isArray(t.ids) && Array.isArray(t.done) ? t.done.filter(id => ITEMS[id] && t.ids.includes(id)) : [];
  const last = lastExamIds();
  const choose = (pool, n, keep) => {
    const due = pool.filter(isDue).sort((a, b) => S.rec[a].box.due.localeCompare(S.rec[b].box.due));
    const [fresh, saved] = [false, true].map(k => mixKinds(pool.filter(id => !S.rec[id] && last.has(id) === k)));
    const old = [...pool.filter(id => S.rec[id] && !inBox(id)).sort((a, b) => S.rec[a].last - S.rec[b].last),
      ...pool.filter(id => inBox(id) && !isDue(id)).sort((a, b) => S.rec[a].box.due.localeCompare(S.rec[b].box.due))];
    const out = keep.slice(0, n);
    if (due.length && due.length <= DUE_FIRST * n && fresh.length && onlyReview(pool, n)) due.splice(Math.max(0, n - 1 - out.length), 0, fresh[0]);   // 最後の1問に、まだ解いていない問題
    for (const id of [...due, ...fresh, ...old, ...saved]) { if (out.length >= n) break; if (!out.includes(id) && !done.includes(id)) out.push(id); }
    return out;
  };
  const ids = [...choose(sz1, TODAY_SZ1, done.filter(isSz1)), ...choose(sz2, TODAY_SZ2, done.filter(id => !isSz1(id)))];
  const nextToday = { date: dayKey(), ids, done: done.filter(id => ids.includes(id)) };
  S.today = nextToday;
  if (isOwner) {
    commitState(s => {
      if (!s.today || s.today.date !== nextToday.date || String(s.today.ids) !== String(nextToday.ids)) s.today = cloneObj(nextToday);
    }, { silent: true });
  }
  return S.today;
}
function mixKinds(ids) {
  const by = {};
  for (const id of ids) (by[ITEMS[id].pattern || "sz2"] ||= []).push(id);
  const out = []; let left = true;
  while (left) { left = false; for (const k of Object.keys(by)) if (by[k].length) { out.push(by[k].shift()); left = true; } }
  return out;
}
function pickKind(kind, n) {
  const pool = PACK.items.filter(i => kind === "sz2" ? i.type === "sz2-fill" : i.pattern === kind).map(i => i.id);
  // まだ解いていない → 復習の日が来た（日の早い順）→ 前に解いた（古い順）→ 直前用に残した3回分。日の来ていない苦手の箱の問題は「前に解いた」と同じ扱い
  // ＝いちばん前に置くと、1週間後の確かめを待つ間、毎回同じ5問になる
  const last = lastExamIds(), [fresh, saved] = [false, true].map(k => pool.filter(id => !S.rec[id] && last.has(id) === k));
  const box = pool.filter(isDue).sort((a, b) => S.rec[a].box.due.localeCompare(S.rec[b].box.due));
  const old = pool.filter(id => S.rec[id] && !isDue(id)).sort((a, b) => S.rec[a].last - S.rec[b].last);
  const out = [];
  for (const id of [...fresh, ...box, ...old, ...saved]) { if (!out.includes(id)) out.push(id); if (out.length >= n) break; }
  return out;
}
// 自分で採点の途中がたまらないように、スピーチの入る回と本番の形は、始める前にホームへ戻して、本人に「続ける」か「記録して閉じる」を選んでもらう。
// ここを通らずに2つ目の途中ができたとき（2つのタブを行き来したときなど）も、前の途中は閉じずに取っておく（putDraft）
function draftFirst(ids) {
  if (!isOwner || !vDraft() || !ids.some(id => ITEMS[id] && ITEMS[id].type === "sz2-fill")) return false;
  stopAudio(); keepAwake(false); TAB = "home"; go({ name: "home" }); window.scrollTo(0, 0); toast(TXT.draftFirst, 5000);
  return true;
}
function startSession(ids, mode, label) {
  if (!isOwner) { toast(roMsg(), 3500); return; }
  if (!ids.length) { toast("この中の問題はありません"); return; }
  if (draftFirst(ids)) return;
  go({ name: "q", mode, label, ids, i: 0, results: [], st: freshQ(), t0: Date.now(), sec0: todaySec() });   // t0＝この回の始まり（結果の画面が、この回に解いた記録だけを読む）・sec0＝始める前の今日の秒（輪の動き）
  keepAwake(true);
}
// 二度押し：同じ場所のボタンが次の役に替わった直後（0.7秒）の押しは、前のボタンの続きと見て何もしない
// 画面が替わる（次の問題・答えたあと・別の画面）と scene が進む。替わった直後に、いま押した所と同じ場所（指1本ぶん）をもう一度押した物は、何のボタンに当たっても効かせない
// ＝「次へ」の続きで速さの箱が開く・「結果を見る」の続きで下のタブに当たる、も起きない。ほかの場所なら、すぐ押せる
// 「やめる → 本当にやめる」のような2回押しの確かめも、1回目で scene を進める＝速い二度押しで、確かめの字を読む前に通り抜けない
const TWICE = 700;
let scene = 0, sceneAt = -1e9, tapped = null;
let loadBad = false;   // 問題のファイルを取れなかった＝「読み込み中」と出し続けない（下のタブを押しても、わけが残る）
const newScene = () => { scene++; sceneAt = performance.now(); };
const tooSoon = t => performance.now() - t < TWICE;
function freshQ() { return { at: performance.now(), sel: null, done: false, submitting: false, ansId: fbRid(), plays: 0, full: false, wait: false, on: "", qplays: 0, inputs: {}, grade: null, self: {}, paper: !!S.settings.paper, fb: null, flowAsked: false, showJa: false, showFullJa: false, open: {} }; }   // open＝解説の開いた見出し（毎回閉じた所から）
function fbState() {
  const host = V.name === "q" && V.st ? V.st : V;
  return host.fb || (host.fb = { open: false, kind: "", text: "" });
}
function fbTake() { const ta = $("#fbTxt"); if (ta) fbState().text = ta.value; }
function fbBuild() {
  fbTake();
  const f = fbState(), inQ = V.name === "q";
  if (!f.kind) { toast(TXT.fbPickKind); return null; }
  return { rid: fbRid(), id: inQ ? curItem().id : "", t: Date.now(), kind: f.kind, text: f.text.trim().slice(0, FB_MAX), pack: PACK.version, shell: APP_VER, from: inQ ? "問題" : "設定", sent: 0 };
}

// ---------- 描画 ----------
const plhObs = "ResizeObserver" in window ? new ResizeObserver(es => { for (const e of es) if (e.target.offsetHeight) setPlh(e.target.offsetHeight); }) : null;   // 隠している間（高さ0）は、下の余白をそのままにする＝画面が跳ねない
function setPlh(h) { document.documentElement.style.setProperty("--plh", h + "px"); }
function mountPlayer(html) {
  const host = $("#playerHost");
  if (plhObs) plhObs.disconnect();
  host.innerHTML = html; syncBar();
  const p = host.firstElementChild;
  if (!p || p.offsetHeight) setPlh(p ? p.offsetHeight : 0);
  if (p && plhObs) plhObs.observe(p);
}
// 記述の欄に文字を打っている間は、下のバーを隠す（キーボードの上で、欄や文に重ならないように）。欄から欄へ移る間にちらつかないよう、離れてから0.15秒待って戻す。
// Android の「戻る」でキーボードだけを閉じたときは、欄にカーソルが残ったまま＝見えている高さが戻ったことで知って、バーを出す（答えるボタンが消えたままにならないように）
let barT = null, kbShut = false, kbH = 0;
function syncBar() {
  clearTimeout(barT);
  const el = document.activeElement, on = !!(el && el.matches && el.matches("[data-in]")) && !el.readOnly && !el.disabled && !kbShut && !(V.name === "exam" && V.paused);   // 本番が止まったときは、続けるボタンを見せる
  $("#playerHost").classList.toggle("typing", on);
}
const viewH = () => (window.visualViewport ? window.visualViewport.height * window.visualViewport.scale : 0);
document.addEventListener("focusin", e => { if (e.target.matches && e.target.matches("[data-in]")) { kbShut = false; kbH = viewH(); syncBar(); } });
document.addEventListener("focusout", e => { if (e.target.matches && e.target.matches("[data-in]")) { clearTimeout(barT); barT = setTimeout(syncBar, 150); } });
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => {
  const h = viewH();
  if (kbShut ? h < kbH - 100 : h > kbH + 100) { kbShut = !kbShut; kbH = h; syncBar(); } else kbH = kbShut ? Math.max(kbH, h) : Math.min(kbH, h);
});
// キーボードの「次へ」＝次の欄へ・「完了」＝打ち終わり（キーボードが閉じて、答えるボタンが出る）
document.addEventListener("keydown", e => {
  const el = e.key === "Enter" && !e.isComposing && e.target.matches && e.target.matches("[data-in]") && e.target; if (!el) return;
  e.preventDefault();
  const all = [...document.querySelectorAll("[data-in]")], next = all[all.indexOf(el) + 1];
  if (next) next.focus(); else el.blur();
});
function vRoBanner() {
  if (storageErr) return `<div class="robar err" id="roBanner"><b>${esc(TXT[storageWhy])}</b></div>`;
  if (!storageReady || isOwner) return "";
  if (claimFull) return `<div class="robar" id="roBanner"><div><b>${esc(TXT.saveFail)}</b><div class="sub">${esc(TXT.roFullSub)}</div></div><button class="btn sm pri" data-act="takeover">${esc(TXT.roFullBtn)}</button></div>`;
  return `<div class="robar" id="roBanner"><div><b>${esc(TXT.readOnlyTitle)}</b><div class="sub">${esc(TXT.readOnlySub)}</div></div><button class="btn sm pri" data-act="takeover">${esc(TXT.takeoverBtn)}</button></div>`;
}
function render() {
  applyAccent();
  const app = $("#app");
  const tabs = $("#tabs");
  const inQ = hasPlayer();
  const noTabs = inQ || V.name === "examEnd";
  tabs.classList.toggle("hide", noTabs);
  app.classList.toggle("noTab", noTabs);
  for (const b of tabs.querySelectorAll("button")) b.classList.toggle("on", b.dataset.tab === TAB);
  if (!PACK) { app.innerHTML = vRoBanner() + `<div class="stack"><h1>${loadBad ? "開けませんでした" : "読み込み中"}</h1>${loadBad ? `<p class="sub">${TXT.loadBad}</p>` : ""}</div>`; mountPlayer(""); return; }
  const html = { home: vHome, practice: vPractice, flow: vFlow, settings: vSettings, q: vQ, end: vEnd, examIntro: vExamIntro, exam: vExam, examEnd: vExamEnd, flowPlay: vFlowPlay, shadow: vShadow }[V.name]();
  const back = focusedAct();
  app.innerHTML = vRoBanner() + html;
  mountPlayer(inQ ? vPlayer() : "");
  paintPlayer(); paintSaving();
  if (back) { const b = document.querySelector(back); if (b) b.focus({ preventScroll: true }); }
  if (V.name === "q" && document.querySelector("[data-xp]")) { paintXp(); primeXp(); }
}
// キーボードで押しているときだけ：描き直しても、押していたボタンにフォーカスを残す（指で押しているときは何もしない）
function focusedAct() {
  const el = document.activeElement;
  if (!el || !el.dataset || !el.dataset.act || !el.matches(":focus-visible")) return "";
  return ["act", "q", "v", "k", "m", "id"].filter(k => el.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join("");
}

// ホームのお知らせ＝同時に1つだけ。採点の途中 → 保存の壊れ → 新しい版 → 記録の控え（7日に1回・押せば消える）→ 保存していない
// ＝「保存していない」はずっと出たままになりうるので、記録を守る声かけを先にする。置く場所も、これだけは「今日の3問」の下＝開いて最初に見える物を「はじめる」にする
const vNotice = () => vDraft() || vBroken() || vNewPack() || vBak();
const vBroken = () => (S.pack && S.pack.broken ? `<div class="notice ac stack"><span class="sub">${esc(TXT.packBroken(S.pack.broken))}</span>${saveBox("保存し直す")}</div>` : "");
const vNewPack = () => (S.pack && REMOTE && REMOTE.version !== S.pack.version
  ? `<div class="notice ac stack"><b>新しい問題の版があります</b><span class="sub">更新すると全部を取り直します（約${Math.round(REMOTE.bytes / 1e6)}MB・Wi-Fi で）。学習の記録は消えません。</span>${saveBox("更新する")}</div>` : "");
// まだ保存していない：1行と小さいボタン。「はじめる」より目立たせない（保存しないと始められない、と読ませない）。手順は「くわしく」の中
function vUnsaved() {
  if (S.pack) return "";
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), mb = REMOTE ? `（${Math.round(REMOTE.bytes / 1e6)}MB）` : "";   // 大きさは、つながって一覧を取れたときだけ書く
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone, busy = saving && !saving.failed;
  return `<div class="notice save"><div class="sv"><b>${esc(TXT.saveLead).replace(/^(.*でも)(.*)$/, '<span class="ib">$1</span><span class="ib">$2</span>')}</b>${busy ? "" : `<button class="btn sm" data-act="save"${isOwner ? "" : " disabled"}>保存${mb}</button>`}</div>${busy ? saveBox() : saveFail()}
    ${vMore("save", `${standalone ? "" : `<p class="sub">① 先に<b>ホーム画面に追加</b>（${ios ? "Safari の共有ボタン →「ホーム画面に追加」" : "Chrome のメニュー →「ホーム画面に追加」"}）。追加したアイコンから開き直してから ② を押すと、保存が消えにくくなります。</p>${installEvt ? `<button class="btn sm" data-act="install">ホーム画面に追加</button>` : ""}`}
      <p class="sub">${standalone ? "" : "② "}「保存」を押すと、問題と音声を端末に保存します（Wi-Fi で・数分）。保存が終わるまでは、ネットにつないだまま使えます。</p>`)}
  </div>`;
}
const saveFail = () => (saving && saving.failed ? `<span class="sub" style="color:var(--ng)">保存が止まりました：${esc(saving.err)}（もう一度押すと続きから）</span>` : "");
function saveBox(label) {   // 保存している間は進み具合・そのほかは（止まったわけと）ボタン
  if (saving && !saving.failed) return `<div class="stack"><div class="prog"><i id="saveBar"></i></div><span class="sub" id="saveTxt"></span></div>`;
  return `${saveFail()}<button class="btn pri" data-act="save"${isOwner ? "" : " disabled"}>${label}</button>`;
}

// 今週の丸（ホームと結果の画面で同じ部品）。やらなかった日を数えない・×を付けない
function vWeek() {
  const w = weekDays(), done = w.filter(d => d.done).map(d => d.name).join("・");
  return `<div class="wk" role="img" aria-label="${esc(TXT.wkTitle)}：${esc(done || TXT.wkNone)}">${w.map(d => `<span class="${d.state}${d.done ? " done" : ""}"><i>${d.done ? checkIcon() : ""}</i>${d.name}</span>`).join("")}</div>`;
}
const vdLines = s => esc(s).replace(/(数や場所.*)$/, '<span class="ib">$1</span>');   // 「合っていた」の線と「違っていた」の線を、入らないときは別の行に
const twoLines = s => esc(s).replace(/。(.+)$/, '。<span class="ib">$1</span>');   // 2つの文でできた一言。入らないときは、文の切れ目で折り返す
const checkIcon = () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.5 4.5 8.5-9.5"/></svg>`;
// 今日の輪。中＝今日の練習の分・下＝めやす。届いたら輪がいっぱいになって色が変わり、超えても数字だけ増える。入試の直前は「めやす」を出さず、輪は今日やったかだけ
// from＝輪を動かす始まりの秒（結果の画面に入ったときの1回だけ）
function vRing(from = null) {
  const sec = todaySec(), hide = goalHidden(), min = minText(sec), part = x => (hide ? (x > 0 ? 1 : 0) : Math.min(1, x / goalSec())).toFixed(4);
  return `<div class="ring${(hide ? sec > 0 : sec >= goalSec()) ? " full" : ""}${from != null && part(from) !== part(sec) ? " run" : ""}${sec > 0 ? "" : " zero"}" style="--a:${part(from || 0)};--b:${part(sec)}" role="img" aria-label="${esc(TXT.endToday(min))}${hide ? "" : "・" + esc(TXT.goal(goalMin()))}">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" pathLength="1"/></svg><b class="nums${min.length > 4 ? " long" : ""}">${esc(min).replace(/(時間|分)(?=.)/, "$1<br>")}</b></div>`;
}
// 今日の練習（輪）と、今週やった日（丸）。ホームと結果の画面で同じ部品
const vToday = (from, sum = "") => `<div class="card td"><div class="tdL"><div class="lab">${esc(TXT.todayTitle)}</div>${vRing(from)}${goalHidden() ? "" : `<span class="gl nums">${esc(TXT.goal(goalMin()))}</span>`}</div>
    <div class="tdR"><div class="lab">${esc(TXT.wkTitle)}</div>${vWeek()}${sum}</div></div>`;
function vBak() {   // 記録の控えの声かけ
  return bakAsk() ? `<div class="notice stack bak"><div><b>${esc(TXT.bakTitle)}</b><br><span class="sub">${esc(TXT.bakSub)}</span></div>
    <div class="row"><button class="btn sm" data-act="bakSave">${esc(TXT.bakSave)}</button><button class="btn sm ghost" data-act="bakLater">${esc(TXT.bakLater)}</button></div></div>` : "";
}
// 苦手の箱の問題（復習する日の早い順＝日の来たものから）
const BOX_ONCE = 5;   // 「苦手の箱」を1回押して解く数。日の来た問題がこれより多いときは、たまった数を言わずに「まず 5問」と出す（責めて見せない）
const boxIds = () => Object.keys(S.rec).filter(id => ITEMS[id] && inBox(id)).sort((a, b) => S.rec[a].box.due.localeCompare(S.rec[b].box.due));
// 「苦手の箱」を押したときに解く順＝きょうまだ解いていない問題が先（日の早い順）・きょう解いた問題は後ろ（解いた時刻の古い順）
// ＝続けて押しても、同じ問題ばかりにならない。全部きょう解いた問題なら、そのまま後ろの並びで出す（断らない）
function boxTurn() {
  const today = dayKey(), at = id => S.rec[id].last || 0, late = id => dayKey(at(id)) === today, ids = boxIds();
  return [...ids.filter(id => !late(id)), ...ids.filter(late).sort((a, b) => at(a) - at(b))];
}
function vHome() {
  const t = pickToday();
  const left = t.ids.filter(id => !t.done.includes(id));
  const w = weekStats(), all = allStats();
  const box = boxIds(), boxN = box.length, dueN = box.filter(isDue).length;
  const nextDue = boxN ? S.rec[box[0]].box.due : "";
  const dis = isOwner ? "" : " disabled", untouched = left.length === t.ids.length, rest = untouched && afterBreak(), again = left.filter(isDue).length;
  const talks = left.filter(id => ITEMS[id].type === "sz1-pick").length, inside = [talks && `対話 ${talks}問`, left.length - talks && `スピーチ ${left.length - talks}話`].filter(Boolean).join("＋");   // これから解く分の中身
  // 今日の3問の説明：おわり → 休み明け → 入試の直前 → ふだん（これから解く分に入っている復習の数）
  const about = !left.length ? "今日の3問はおわり" : rest ? TXT.breakBack : goalHidden() ? TXT.lastDays : again ? `復習 ${again}問を含む` : inside, notice = vNotice();
  return `<div class="stack">
    <div class="row"><div><div class="lab">静岡県入試の対策・オリジナル問題</div><h1>ホーム</h1></div><span class="gap"></span>
      <button class="btn sm ghost" data-act="settings" aria-label="設定">設定</button></div>
    ${notice}
    <div class="today">
      <h2>今日の3問${untouched ? `<span class="sub">（約5分）</span>` : ""}</h2>
      <div class="cnt"><span class="bignum">${t.ids.length - left.length}<span class="sub"> / ${t.ids.length}</span></span><span class="sub about">${twoLines(about)}</span></div>
      <button class="btn${left.length ? " pri" : ""} big" data-act="today"${dis}>${left.length ? (untouched ? "はじめる" : "つづける") : "もう3問（別の問題）"}</button>
      ${rest ? `<button class="btn ghost" data-act="one"${dis}>${esc(TXT.breakOne)}</button>` : ""}
    </div>
    ${notice ? "" : vUnsaved()}
    ${vToday(null, w.sec > 0 || w.n ? `<span class="sub nums">${esc(TXT.wkSum(minText(w.sec), w.n))}</span>` : "")}
    ${all.n ? `<div class="card allCard"><div class="lab">${esc(TXT.allTitle)}</div><div class="nums big"><b>${esc(minText(all.sec))}</b><b>${all.n}問</b></div>
      ${all.out ? `<span class="sub">${esc(TXT.allOut(all.out))}</span>` : ""}${all.bg > 0 ? `<span class="small">${esc(TXT.bgSum(minText(all.bg)))}</span>` : ""}</div>` : ""}
    ${boxN ? `<button class="card tap kind" data-act="box" style="min-height:0;width:100%"${dis}><div class="row" style="width:100%"><div><div class="lab">復習</div><b>苦手の箱 ${boxN}問</b></div><span class="gap"></span><span class="sub">${dueN > BOX_ONCE ? `まず ${BOX_ONCE}問` : dueN ? `今日 ${dueN}問` : `次は ${mdOf(nextDue)}`}</span></div></button>` : ""}
  </div>`;
}

function vPractice() {
  const count = k => {
    const pool = PACK.items.filter(i => k === "sz2" ? i.type === "sz2-fill" : i.pattern === k);
    const last = lastExamIds(), left = pool.filter(i => !S.rec[i.id]);
    return { all: pool.length, done: pool.length - left.length, kept: left.length > 0 && left.every(i => last.has(i.id)) };   // kept＝まだ解いていないのは、直前用に取ってある本番の形の問題だけ
  };
  const best = e => { const b = (S.exams || {})[e.no]; return b && String(b.ids) === String([...e.sz1, e.sz2]) ? `${b.best}<span class="sub"> / 14点</span>` : `<span class="sub">—</span>`; };
  const dis = isOwner ? "" : " disabled";
  return `<div class="stack">
    <div><h1>問題を解く</h1></div>
    <div class="hd"><h2>えらんで解く（5問ずつ）</h2><p class="sub">まだ解いていない問題から出ます（スピーチは1話）。</p></div>
    <div class="grid2">${KINDS.map(k => { const c = count(k.key); return `<button class="card tap kind" data-act="kind" data-kind="${esc(k.key)}"${dis}><b>${esc(k.label)}</b><span class="nums sub">${c.done} / ${c.all}${k.key === "sz2" ? "話" : "問"}</span>${c.kept ? `<span class="small">${esc(TXT.keptLeft)}</span>` : ""}</button>`; }).join("")}</div>
    <div class="hd next"><h2>本番の形で通す（1回 約7分）</h2><p class="sub">放送と同じ順番と間で進みます。14点満点。</p></div>
    <div class="exams">${PACK.exams.map(e => `<button class="exam" data-act="exam" data-no="${e.no}"><span class="lab">No.</span><b>${e.no}</b><span class="nums">${best(e)}</span></button>`).join("")}</div>
  </div>`;
}

function vFlow() {
  const wk = Date.now() - 7 * 864e5;
  const reg = (S.flow || []).filter(id => ITEMS[id]);
  const recent = reg.filter(id => S.rec[id] && S.rec[id].last >= wk);
  const list = recent.length ? recent : reg;
  const solved = type => Object.keys(S.rec).filter(id => ITEMS[id] && ITEMS[id].type === type).sort((a, b) => inBox(b) - inBox(a) || S.rec[b].last - S.rec[a].last);   // 苦手の箱の問題 → 新しく解いた順
  const sp = solved("sz2-fill"), dl = solved("sz1-pick"), bg = sumSecs(S.bg);
  const row = id => `<button class="r rbtn" data-act="shadow" data-id="${esc(id)}">${titleHtml(id)}<span class="sub">${inBox(id) ? "苦手の箱・" : ""}${mdOf(dayKey(S.rec[id].last))}　›</span></button>`;
  const group = (key, name, ids) => { const all = V.open && V.open[key]; return ids.length ? `<h2>${name}</h2><div class="textlist">${(all ? ids : ids.slice(0, 5)).map(row).join("")}</div>${!all && ids.length > 5 ? `<button class="btn" data-act="more" data-k="${key}">もっと見る</button>` : ""}` : ""; };
  return `<div class="stack">
    <div class="hd"><h1>聞いて読む</h1><p class="sub">解いた問題を、読む → 重ねて読む → 追いかけて言う の順でやってみよう</p></div>
    ${vMore("how", `<p class="ja">意味の分からない英語を流すだけでは、聞く力はあまり伸びません。<b>① 解く → ② 英文と和訳を読んで確かめる → ③ 音に重ねて読む（オーバーラッピング）→ ④ 少し遅れて追いかけて言う（シャドーイング）</b>の順が効きます。①は「問題を解く」のタブで。②〜④は、下の一覧から1つ選んで進めます。</p>
      <ol class="steps">${["read", "over", "shadow"].map((m, i) => `<li><b>${esc(TXT.modeName[m])}</b><span class="sub">${esc([TXT.stepRead, TXT.stepOver, TXT.stepShadow][i])}</span></li>`).join("")}</ol>`)}
    ${sp.length || dl.length ? group("sp", "スピーチ", sp) + group("dl", "対話", dl) : `<p class="sub">${esc(TXT.shadowEmpty)}</p>`}
    <div class="hd next"><h2>流し聞き</h2><p class="sub">${list.length ? (list.length < reg.length ? `登録したスピーチ ${reg.length}本のうち、この1週間に解いた ${list.length}本を、くり返し流します。` : `登録したスピーチ ${list.length}本を、くり返し流します。`) : "スピーチの解説で「登録する」を押すと、ここに入ります。"}</p></div>
    ${list.length ? `<button class="btn big" data-act="flowStart">流す（くり返し）</button>` : ""}
    ${list.length < reg.length ? `<button class="btn" data-act="flowStart" data-all="1">${esc(TXT.flowAll(reg.length))}</button>` : ""}
    ${bg > 0 ? `<p class="small" style="margin:0">${esc(TXT.bgSum(minText(bg)))}</p>` : ""}
    ${vMore("bg", `<p class="ja">${esc(TXT.flowNote)}</p>${list.length ? `<div class="textlist">${list.map(id => `<div class="r">${titleHtml(id)}</div>`).join("")}</div>` : ""}`)}
  </div>`;
}
// 「くわしく」＝開くと長い説明が出る。開けたかどうかは画面ごとに覚える（描き直しても閉じない）
const vMore = (key, body, label = "くわしく") => `<details class="more" data-more="${key}"${V.open && V.open[key] ? " open" : ""}><summary><span>${label}</span></summary><div class="stack">${body}</div></details>`;

// ---------- 流し聞きとシャドーイング ----------
let loopTok = 0;
// 話と話の間・声に出す間。回数ではなく時計で減らす＝画面を消すとタイマーが1秒おきなどにまとめられるので、回数で数えると間が何倍にも延びる
async function loopWait(sec) {
  const tok = loopTok; let left = sec * 1000, at = performance.now();
  while (left > 0) {
    await new Promise(r => setTimeout(r, 100));
    if (tok !== loopTok) throw new Error("stop");
    const now = performance.now();
    if (!V.paused) left -= now - at;
    at = now;
  }
}
async function untilResumed() { const tok = loopTok; while (V.paused) { await new Promise(r => setTimeout(r, 100)); if (tok !== loopTok) throw new Error("stop"); } }
function setMedia(title, album) {
  try { navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "英語リスニング", album }); } catch (_) {}
}
// ロック画面とイヤホンのボタン。本人が押した物なので「さわった」に入れる（アプリが自分で鳴らす・止めるときは、ここを通らない）
const MEDIA = {
  play() {
    if (isLoopView()) { if (V.paused || au.paused) ACT.play(); }   // 流れている途中の無音（③の声に出す間など）で押した＝止める
    else if (V.name === "exam") { if (V.paused) ACT.examPause(); }
    else au.play().catch(() => {});
  },
  pause() {
    if (isLoopView()) { if (!V.paused) ACT.play(); }
    else if (V.name === "exam") examHold();
    else au.pause();
  },
  nexttrack() { if (V.name === "flowPlay") ACT.flowNext(); },
  previoustrack() { if (V.name === "flowPlay") ACT.flowJump({ i: (V.i + V.ids.length - 1) % V.ids.length }); },
};
function mediaKeys() {   // 画面が替わるたびに呼ぶ。「次・前」は、くり返し流す画面だけ（ほかの画面のロック画面に、何も起きないボタンを出さない）
  const ms = navigator.mediaSession;
  if (ms) for (const [k, f] of Object.entries(MEDIA)) try { ms.setActionHandler(k, k === "play" || k === "pause" || isLoopView() ? () => { study.touch = performance.now(); f(); } : null); } catch (_) {}
}
async function runFlow() {
  const tok = ++loopTok, E = V;
  try {
    for (;;) {
      const it = ITEMS[E.ids[E.i]];
      setMedia(itemTitle(it), "流し聞き");
      paintLoop();
      const ok = await playFile(it.audio.speech.file);
      if (tok !== loopTok) return;
      if (!ok) { E.paused = true; E.stalled = true; mountPlayer(vPlayer()); paintPlayer(); await untilResumed(); E.stalled = false; continue; }
      await loopWait(1.5);
      E.i = (E.i + 1) % E.ids.length;
      if (E.i === 0) E.round++;
    }
  } catch (e) { if (String(e.message) !== "stop") toast(TXT.stopped); }
}
const SENT_CACHE = {};
function splitSentences(t) {
  const out = []; let cur = "";
  for (const w of String(t).trim().split(/\s+/)) {
    cur = cur ? cur + " " + w : w;
    if (/[.!?]["')]?$/.test(w) && !/^(Mr|Mrs|Ms|Mt|Dr|St)\.$/.test(w)) { out.push(cur); cur = ""; }
  }
  if (cur) out.push(cur);
  return out;
}
async function silenceGaps(file) {
  const url = await audioUrl(file);
  try {
    const buf = await (await fetch(url)).arrayBuffer();
    const C = window.AudioContext || window.webkitAudioContext;
    beep.ctx = beep.ctx || new C();
    const ab = await new Promise((res, rej) => { const p = beep.ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
    const d = ab.getChannelData(0), sr = ab.sampleRate, win = Math.max(1, Math.round(sr * 0.01)), thr = 0.01, minRun = 0.9;
    const gaps = []; let run = null;
    for (let i = 0; i * win < d.length; i++) {
      let m = 0; for (let j = i * win, e = Math.min(d.length, j + win); j < e; j++) { const v = d[j] < 0 ? -d[j] : d[j]; if (v > m) m = v; }
      const t = i * win / sr;
      if (m < thr) { if (run == null) run = t; }
      else if (run != null) { if (t - run >= minRun && run > 0.3) gaps.push([run, t]); run = null; }
    }
    return gaps;
  } finally { if (url.startsWith("blob:")) URL.revokeObjectURL(url); }
}
const mainAudio = it => (it && it.audio ? (it.type === "sz1-pick" ? it.audio.main : it.audio.speech) : null);
const squash = t => String(t == null ? "" : t).replace(/\s+/g, " ").trim();
const segRow = s => ({ text: s.text, who: s.who, kind: s.kind, head: true, start: Math.max(0, s.start - 0.05), end: s.start + s.sec + 0.1 });
// パックの文ごとの区間（sents）。形がおかしい・いまの台本と文が違う・音声の長さをはみ出すものは使わない（null＝いままでの区切り方）
function sentsOf(it) {
  const a = mainAudio(it), s = a && a.sents;
  if (!Array.isArray(s) || !s.length) return null;
  const seen = new Set(); let end = 0;
  for (const x of s) {
    if (!isObj(x) || !isNonEmptyStr(x.sid) || seen.has(x.sid) || !isNonEmptyStr(x.text) || !isNum(x.start) || !isNum(x.end)) return null;
    if (x.start < end - 0.001 || x.end - x.start < 0.1) return null;
    seen.add(x.sid); end = x.end;
  }
  if (isNum(a.sec) && end > a.sec + 0.05) return null;
  const want = it.type === "sz1-pick" ? (it.dialog || []).map(d => d.text).join(" ") : it.speech;
  return squash(s.map(x => x.text).join(" ")) === squash(want) ? s : null;
}
// 1文ずつの行（「文だけ聞く」と②〜④で使う）。対話は、名前を話し手が替わる行（head）にだけ出し、最後に質問の行を足す。sents が無ければ null
function sentRows(it) {
  const s = sentsOf(it);
  if (!s) return null;
  if (it.type !== "sz1-pick") return s.map(x => ({ sid: x.sid, text: x.text, start: x.start, end: x.end }));
  return [...s.map((x, k) => ({ sid: x.sid, who: x.who, kind: "dialog", head: !k || s[k - 1].who !== x.who, text: x.text, start: x.start, end: x.end })),
    ...it.audio.main.segments.filter(g => g.kind === "question").map(segRow)];
}
async function sentencesOf(it) {
  const rows = sentRows(it);
  if (rows) return rows;
  if (it.type === "sz1-pick") return it.audio.main.segments.map(segRow);
  const a = it.audio.speech;
  if (SENT_CACHE[a.file]) return SENT_CACHE[a.file];
  const texts = splitSentences(it.speech);
  let gaps = null;
  try { gaps = await silenceGaps(a.file); } catch (_) {}
  let out;
  if (gaps && gaps.length === texts.length - 1) {
    out = texts.map((text, k) => ({ text, start: k ? gaps[k - 1][1] - 0.1 : 0, end: k < gaps.length ? gaps[k][0] + 0.1 : a.sec }));
  } else {
    const lens = texts.map(t => t.length + 20), sum = lens.reduce((x, y) => x + y, 0);
    let acc = 0.2;
    out = texts.map((text, k) => { const start = acc; acc += (a.sec - 0.2) * lens[k] / sum; return { text, start, end: acc, approx: true }; });
  }
  return (SENT_CACHE[a.file] = out);
}
// 和訳を英文の1文ずつにそろえる（対話＝行ごと・スピーチ＝「。」で区切って数が合うときだけ。合わなければ全文を1つの箱に）
function jaSplit(t) {
  const out = []; let cur = "";
  for (const ch of String(t || "")) {
    if ("」』）".includes(ch) && !cur && out.length) { out[out.length - 1] += ch; continue; }
    cur += ch;
    if ("。！？".includes(ch)) { out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function jaOf(it, sents) {
  // 解説の文ごとの和訳（パックの和訳を文に切り分けたもの）が全部の文にあれば、それを使う
  const tr = isObj(it.explain) && isObj(it.explain.trans) ? it.explain.trans : null;
  const bySid = tr && sents.every(s => s.kind === "question" || (s.sid && isNonEmptyStr(tr[s.sid])));
  if (it.type === "sz1-pick") {
    const dj = Array.isArray(it.dialog_ja) ? it.dialog_ja : [], qj = it.question_ja || "";
    const all = [...dj, qj].filter(isNonEmptyStr).join("\n");
    if (bySid) return { lines: sents.map(s => s.kind === "question" ? qj : tr[s.sid]), all };
    if (!sents.some(s => s.sid)) {   // 発言ごとの行
      let d = 0;
      const lines = sents.map(s => s.kind === "question" ? qj : (dj[d++] || ""));
      return { lines: lines.every(isNonEmptyStr) ? lines : null, all };
    }
    // 1文ずつの行で、文ごとの和訳が無い：発言の中の文の数が合えば1文ずつ・合わなければ、その発言の最後の文の下に発言の和訳を全部
    const lines = sents.map(() => "");
    let d = -1;
    for (let i = 0; i < sents.length; i++) {
      if (sents[i].kind === "question") { lines[i] = qj; continue; }
      if (!sents[i].head) continue;
      d++;
      let j = i; while (j + 1 < sents.length && sents[j + 1].kind !== "question" && !sents[j + 1].head) j++;
      const parts = jaSplit(dj[d]);
      if (parts.length === j - i + 1) parts.forEach((p, k) => { lines[i + k] = p; }); else lines[j] = dj[d] || "";
    }
    return { lines: d + 1 === dj.length && lines.some(isNonEmptyStr) ? lines : null, all };
  }
  if (bySid) return { lines: sents.map(s => tr[s.sid]), all: it.speech_ja || "" };
  const parts = jaSplit(it.speech_ja);
  return { lines: parts.length === sents.length ? parts : null, all: it.speech_ja || "" };
}

// ---------- 3段の解説（パックの explain）の読み取り ----------
// 画面で使う形にそろえる。文ごとの区間（sents）が使えない・決め手の文を指せない問題は null＝いままでの解説の画面のまま。
// ほかの欄（ほかの答えの理由・コツ・疑問・表・語句）は、形がおかしいものだけ出さない
const X_CACHE = new WeakMap();
function explainOf(it) {
  if (!it || !isObj(it.explain)) return null;
  if (!X_CACHE.has(it)) { let x = null; try { x = readExplain(it); } catch (_) {} X_CACHE.set(it, x); }
  return X_CACHE.get(it);
}
function readExplain(it) {
  const ex = it.explain, sents = sentsOf(it);
  if (!sents) return null;
  const tr = isObj(ex.trans) ? ex.trans : {}, by = Object.create(null);
  sents.forEach((s, k) => { by[s.sid] = { sid: s.sid, k, who: s.who, text: s.text, start: s.start, end: s.end, ja: isNonEmptyStr(tr[s.sid]) ? tr[s.sid] : "" }; });
  const str = v => (isNonEmptyStr(v) ? v.trim() : "");
  const list = v => (Array.isArray(v) ? v : []);
  const sidsOk = v => (Array.isArray(v) && v.length > 0 && v.every(id => typeof id === "string" && by[id]) ? v : null);
  const faqOf = v => list(v).filter(f => isObj(f) && str(f.q) && str(f.a)).map(f => ({ q: str(f.q), a: str(f.a) }));
  const okOf = v => str(v).replace(/^正解[。．]\s*/, "");   // 見出しに「正解」と出すので、文の頭の「正解。」は重ねない
  const keyOf = src => (isObj(src) && sidsOk(src.sids) && str(src.text)
    ? { sids: src.sids, text: str(src.text), rows: src.sids.map((sid, i) => ({ sid, role: str(list(src.roles)[i]), quote: str(list(src.quote)[i]) })) } : null);
  // plays＝聞くボタンの名前 → 鳴らす文（台本の順）／marks＝そのボタンで鳴らしている間、文の中で色を付ける所
  // track＝鳴っている文を探す並び（対話は質問の放送も）
  const x = { by, track: sents.map(s => by[s.sid]), plays: Object.create(null), marks: Object.create(null), vocab: list(ex.vocab).filter(v => isObj(v) && str(v.en) && str(v.ja)).map(v => ({ en: str(v.en), ja: str(v.ja) })) };
  const addPlay = (name, sids, key, ref) => {
    if (!sidsOk(sids)) return false;
    x.plays[name] = sids;
    x.marks[name] = [...key.rows.map(r => ({ sid: r.sid, quote: r.quote, key: true })), ...(ref && ref.quote ? [{ sid: ref.sid, quote: ref.quote, key: false }] : [])];
    return true;
  };
  // 誤答の理由・聞き比べが指している文。まちがえやすい文のことも、正解につながる文のこともある（会話に出てこない選択肢など）＝画面では決めつけた言葉や色を付けない
  const refOf = t => (isObj(t) && by[t.sid] ? { sid: t.sid, quote: str(t.quote) } : null);
  if (it.type === "sz1-pick") {
    x.key = keyOf(ex.key);
    if (!x.key) return null;
    addPlay("k", x.key.sids, x.key);
    const g = it.audio.main.segments.find(z => z.kind === "question");   // 質問は印刷されず放送だけ＝解説では文字と和訳を出し、押すと聞ける
    if (g && !by.q) { const r = segRow(g); by.q = { sid: "q", k: sents.length, who: g.who, text: g.text, start: r.start, end: r.end, ja: str(it.question_ja) || str(ex.q_ja) }; x.track.push(by.q); }
    x.ok = okOf(ex.ok); x.tips = str(ex.tips); x.faq = faqOf(ex.faq); x.others = {};
    for (const m of MARKS) {
      const o = isObj(ex.others) ? ex.others[m] : null;
      if (m === it.answer || !isObj(o) || !str(o.text)) continue;
      const ref = refOf(o);
      x.others[m] = { text: str(o.text), quote: ref ? ref.quote : "", play: addPlay("o" + m, o.play, x.key, ref), prev: !!ref && Array.isArray(o.play) && o.play[0] !== ref.sid };   // prev＝指している文より前（文脈の文）から鳴らす
    }
    const t = ex.table;
    x.table = isObj(t) && Array.isArray(t.headers) && t.headers.length && Array.isArray(t.rows) && t.rows.length
      && t.rows.every(r => Array.isArray(r) && r.length === t.headers.length) ? { headers: t.headers.map(squash), rows: t.rows.map(r => r.map(squash)) } : null;
    return x;
  }
  x.q = {};
  for (const q of it.questions || []) {
    const e = list(ex.questions).find(z => isObj(z) && z.no === q.no), key = keyOf(e);
    if (!key) return null;   // 1問でも欠けていたら、いままでの画面にそろえる（質問ごとに形が違う画面を作らない）
    const ref = refOf(e.trap);
    addPlay("k" + q.no, key.sids, key);
    x.q[q.no] = { key, ok: okOf(e.ok), tips: str(e.tips), faq: faqOf(e.faq), pair: ref && addPlay("t" + q.no, e.play, key, ref) ? ref : null,
      blanks: q.blanks.map((_, i) => str((list(e.blanks).find(b => isObj(b) && b.n === i + 1) || {}).text)) };
  }
  return x;
}
// 続けて鳴らす区間。台本で続いていて、区間のあいだにすき間も無い文だけを1続きにする（すき間は中身を確かめていない所なので鳴らさない）
const JOIN_GAP = 0.0101;
function spansOf(x, sids) {
  const out = [];
  for (const sid of sids) {
    const s = x.by[sid], last = out[out.length - 1];
    if (last && s.k === last.k + 1 && s.start - last.end <= JOIN_GAP) { last.end = s.end; last.k = s.k; }
    else out.push({ start: s.start, end: s.end, k: s.k });
  }
  return out;
}
// 英文の中の目印の語を分ける（[文, 目印の種類]の並び）。目印が文の中に無ければ、そのまま
function markParts(text, marks) {
  const hits = marks.map(m => ({ i: m.quote ? text.indexOf(m.quote) : -1, n: m.quote.length, cls: m.key ? "key" : "ref" })).filter(h => h.i >= 0).sort((a, b) => a.i - b.i || b.n - a.n);
  const out = []; let p = 0;
  for (const h of hits) {
    if (h.i < p) continue;   // 重なる目印は先の1つだけ
    if (h.i > p) out.push([text.slice(p, h.i), ""]);
    out.push([text.slice(h.i, h.i + h.n), h.cls]); p = h.i + h.n;
  }
  if (p < text.length || !out.length) out.push([text.slice(p), ""]);
  return out;
}
// 通して鳴らし、読まれる少し前に次の文へ色を移す（④シャドーイングと②の通し聞き）
async function playTracked(E, tok, file, from, to) {
  const lead = () => 0.3 * curRate();
  const iv = setInterval(() => {
    if (tok !== loopTok || V !== E) { clearInterval(iv); return; }
    if (curFile !== file || au.paused) return;
    const t = au.currentTime + lead();
    let k = E.k;
    while (k + 1 < E.sents.length && E.sents[k + 1].start <= t && (to == null || E.sents[k + 1].start < to - 0.2)) k++;
    if (k !== E.k) { E.k = k; paintLoop(); }
  }, 100);
  try { return await playFile(file, from, to); } finally { clearInterval(iv); }
}
async function stalledWait(E) { E.paused = true; E.stalled = true; mountPlayer(vPlayer()); paintPlayer(); await untilResumed(); E.stalled = false; }
async function runShadow() {
  const tok = ++loopTok, E = V;
  try {
    if (!E.sents) {
      E.phase = "prep"; paintLoop();
      const sents = await sentencesOf(ITEMS[E.id]);
      if (tok !== loopTok) return;
      E.sents = sents; E.phase = "ready"; render();
    }
    if (!E.started) return;   // ▶ を押すまでは読むだけ
    const it = ITEMS[E.id], file = mainFile(it);
    setMedia(`${itemTitle(it)}・${TXT.modeName[E.mode]}`, TXT.modeName[E.mode]);
    if (E.mode === "over") {   // ③＝次の文に先に色→音に重ねて読む→（間ありなら）同じ長さだけ止めてなぞって言う
      for (;;) {
        for (; E.k < E.sents.length; E.k++) {
          const s = E.sents[E.k];
          E.phase = "ready"; paintLoop();
          await loopWait(0.7);
          E.phase = "read"; paintLoop();
          const ok = await playFile(file, s.start, s.end);
          if (tok !== loopTok) return;
          if (!ok) { await stalledWait(E); E.k--; continue; }
          if (E.gap) { E.phase = "say"; paintLoop(); await loopWait(Math.max(1, (s.end - s.start) / curRate())); }
        }
        E.k = 0; E.round++;
        E.phase = "ready"; paintLoop();
        await loopWait(1.5);
      }
    }
    for (;;) {   // ②（1回通すか1文だけ）と④（止まらずに通す→最後だけ数秒待つ→くり返す）
      E.phase = "listen"; paintLoop();
      const one = E.mode === "read" && E.one;
      const ok = await playTracked(E, tok, file, E.sents[E.k].start, one ? E.sents[E.k].end : null);
      if (tok !== loopTok) return;
      if (!ok) { await stalledWait(E); continue; }
      if (E.mode === "read") {
        E.started = false; E.paused = true; E.one = false; if (!one) E.k = 0; E.phase = "ready";
        mountPlayer(vPlayer()); paintLoop(); return;
      }
      E.phase = "wait"; E.k = E.sents.length; paintLoop();
      await loopWait(3);
      E.k = 0; E.round++;
    }
  } catch (e) { if (String(e.message) !== "stop") toast(TXT.stopped); }
}
function vFlowPlay() {
  const E = V;
  return `<div class="stack"><div class="qhead"><button class="close" data-act="loopStop" aria-label="やめる">✕</button>
    <span class="pos">流し聞き</span><span class="gap"></span><span class="sub num" id="loopRound"></span></div>
    <div>${E.ids.map((id, i) => `<button class="ln${i === E.i ? " now" : ""}" data-act="flowJump" data-i="${i}">${esc(fullTitle(id))}</button>`).join("")}</div></div>`;
}
function vShadow() {
  const E = V, it = ITEMS[E.id];
  const nameOf = w => (it.speakers ? (it.speakers.find(s => s.id === w) || {}).name : it.speaker.name) || "質問";
  const enOn = E.mode === "over" || E.showEn, jaOn = E.showJa;
  const ja = E.sents ? jaOf(it, E.sents) : null;
  const perLine = jaOn && ja && ja.lines;
  const tog = (act, on, label, lock) => `<button class="tog${on ? " on" : ""}" data-act="${act}" aria-pressed="${on}"${lock ? " disabled" : ""}>${on ? "✓ " : ""}${label}</button>`;
  const modes = ["read", "over", "shadow"].map(m => `<button class="seg${E.mode === m ? " on" : ""}" data-act="shadowMode" data-m="${m}" aria-pressed="${E.mode === m}">${esc(TXT.modeName[m]).replace(" ", "<br>").replace(/(オーバー|シャドー)(.+)$/, '<span class="ib">$1</span><span class="ib">$2</span>')}</button>`).join("");
  const note = { read: TXT.noteRead, over: TXT.stepOver, shadow: TXT.noteShadow }[E.mode];
  const ln = (s, k) => {
    const cls = k === E.k ? " now" : k < E.k ? " past" : "";
    const en = enOn ? `<span class="en">${esc(s.text)}</span>` : "";
    const jl = perLine && ja.lines[k] ? `<span class="jl">${esc(ja.lines[k])}</span>` : "";
    return `<button class="ln${cls}" data-act="shadowJump" data-k="${k}">${s.who && s.head ? `<span class="w">${esc(nameOf(s.who))}</span>` : ""}${en}${jl}</button>`;
  };
  let body;
  if (!E.sents) body = `<p class="sub">文の区切りを調べています…</p>`;
  else if (!enOn && !perLine) {
    body = jaOn ? `<div class="jaBox"><p class="ja" style="margin:0;white-space:pre-line">${esc(ja.all)}</p></div>` : `<p class="sub">英文は出していません（上の「英文」で出せます）。</p>`;
  } else {
    body = `${E.sents.some(s => s.approx) ? `<p class="small" style="margin:0">${esc(TXT.approx)}</p>` : ""}<div class="lyrics">${E.sents.map(ln).join("")}</div>
      ${jaOn && !ja.lines ? `<div class="lab">和訳（全文）</div><div class="jaBox"><p class="ja" style="margin:0;white-space:pre-line">${esc(ja.all)}</p></div>` : ""}`;
    const x = E.mode === "read" ? explainOf(it) : null;
    if (x && x.vocab.length) body += `<div class="card stack"><h2>${esc(TXT.xpVocab)}</h2>${xpVocab(x.vocab)}</div>`;
  }
  return `<div class="stack"><div class="qhead">${E.ret ? `<button class="btn sm" data-act="loopStop">← ${E.ret.name !== "q" ? TXT.toEnd : E.ret.review ? "解説に戻る" : "問題に戻る"}</button>` : `<button class="close" data-act="loopStop" aria-label="やめる">✕</button>`}
    <span class="pos">${esc(TXT.modeName[E.mode])}</span><span class="gap"></span><span class="sub num" id="loopRound"></span></div>
    <div class="who">${esc(fullTitle(E.id))}</div>
    <div class="segs">${modes}</div>
    <p class="small" style="margin:0">${esc(note)}</p>
    <div class="togs">${tog("togEn", enOn, "英文", E.mode === "over")}${tog("togJa", jaOn, "和訳")}${E.mode === "over" ? tog("togGap", !!E.gap, "文ごとに間をあける") : ""}${E.mode === "read" && !(E.ret && E.ret.name === "q") ? `<button class="tog" data-act="toXp">${esc(TXT.xpSee)}　›</button>` : ""}</div>
    <div class="cue${E.started ? "" : " hint"}" id="shCue">${esc(cueText(E))}</div>${body}</div>`;
}
const CUE = {
  read: { listen: "聞きながら読む", ready: "▶ で通して聞く・文を押すとその文だけ" },
  over: { ready: "次の文（色の付いた文）", read: "音に重ねて読む", say: "もう一度なぞって言う" },
  shadow: { listen: "追いかけて言う", wait: "言い終えたら、また最初から", ready: "▶ で始める" }
};
const cueText = E => E.phase === "prep" ? "" : (E.started ? (CUE[E.mode] || {})[E.phase] : E.mode === "over" ? "▶ で始める（色の付いた文から）" : (CUE[E.mode] || {}).ready) || "";
function paintLoop() {
  const E = V;
  const r = document.getElementById("loopRound"); if (r) r.textContent = E.round > 1 ? `${E.round}周目` : "";
  if (E.name === "flowPlay") document.querySelectorAll(".ln").forEach((b, i) => b.classList.toggle("now", i === E.i));
  if (E.name === "shadow") {
    const c = document.getElementById("shCue");
    if (c) { c.textContent = cueText(E); c.classList.toggle("hint", !E.started); }   // 押せない案内は小さい灰色
    document.querySelectorAll(".lyrics .ln").forEach((b, k) => { b.classList.toggle("now", k === E.k); b.classList.toggle("past", k < E.k); });
    const now = document.querySelector(".lyrics .ln.now");
    if (now && now !== paintLoop.last) { paintLoop.last = now; try { now.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } catch (_) {} }
  }
  paintPlayer();
}

function vSettings() {
  const st = S.pack && S.pack.broken ? esc(TXT.packBroken(S.pack.broken)) : S.pack ? esc(TXT.packSaved(S.pack.files, S.pack.persisted)) : "まだ保存していない（ネットから読んでいます）";
  const dis = isOwner ? "" : " disabled";
  return `<div class="stack">
    <div class="row"><button class="btn sm" data-act="back">← 戻る</button></div>
    <div><h1>設定</h1></div>
    <div class="card stack"><h2>アクセントの色</h2>
      <div class="colors">${ACCENTS.map((a, i) => `<button data-act="accent" data-i="${i}" style="background:${a.c}" aria-label="${a.name}" aria-pressed="${S.settings.accent === i}"${dis}></button>`).join("")}</div></div>
    <div class="card stack"><h2>再生の速さ</h2>${vRatePanel()}</div>
    ${goalHidden() ? "" : `<div class="card stack"><h2>${esc(TXT.goalSetTitle)}</h2><div class="goals" role="group" aria-label="${esc(TXT.goalSetTitle)}">${GOALS.map(m => `<button class="btn" data-act="goalSet" data-m="${m}" aria-pressed="${S.goal.min === m}"${dis}>${m}分</button>`).join("")}</div>
      <span class="sub">${esc(TXT.goalWhat(S.goal.min, goalWork(S.goal.min)))}<br>${esc(TXT.goalSetNote)}</span></div>`}
    <div class="card"><label class="paper"><input type="checkbox" data-act="okSound" ${S.settings.okSound === false ? "" : "checked"}${dis}><span><b>${esc(TXT.okSound)}</b><br>${esc(TXT.okSoundNote)}</span></label></div>
    <div class="card stack"><h2>オフラインの保存</h2><span class="sub">${st}</span>${S.pack ? `<button class="btn sm" data-act="resave"${dis}>保存し直す</button>` : ""}${vNewPack() || vUnsaved()}</div>
    <div class="card stack"><h2>学習の記録</h2>
      <span class="sub">機種を替えるときや、保存が消えたときのために書き出せます（端末の中だけに入っています）。</span>
      <span class="sub">${esc(TXT.studyNote)}</span>
      <div class="row"><button class="btn sm" data-act="export">書き出す</button><button class="btn sm" data-act="importOpen"${dis}>読み込む</button></div>
      <div id="ioBox"></div></div>
    ${vFbCard()}
    <p class="small">問題・音声はすべてオリジナル（過去の入試の文・音声は使っていません）。音声は合成音声です。アプリの版 ${APP_VER}／問題の版 ${esc(PACK.version)}</p>
  </div>`;
}

// 場面の札の文。札は細くて、1行に5字ほどしか入らない＝行の変わり目を読みやすい所に寄せる
// 「男の子」は割らない／漢字とカタカナの前で折れる（「お」「ご」のあとは折らない）／1行に入らない長い語は「たたいて・いる」「サッカー・ボール」「コンピュー・ター」の所で折れる
const softJa = s => esc(s).replace(/[男女]の子/g, '<span class="ib">$&</span>').replace(/([ぁ-ぉか-こさ-ん])(?=[一-龥ァ-ヶ])(?!子)/g, "$1<wbr>")
  .replace(/([ぁ-ん]{3,}[てで])(?=い[るた])/g, "$1<wbr>").replace(/[ァ-ヶー]{6,}/g, w => w.replace(/^(.{3,}?ー)(?=..)/, "$1<wbr>"));

// ----- 図（4枚のカード／図1枚＋ア〜エ） -----
function vFigure(it, st, locked) {
  const ans = st.done ? it.answer : null;
  const cls = m => (ans ? (m === ans ? " ok" : (m === st.sel ? " ng" : "")) : "");
  if (it.figure_kind === "four-cards") {
    const cs = MARKS.map(m => it.choices[m]), own = cs.every(c => PICON[c.icon]);   // 自分で描いた絵は、4つともあるときだけ（絵文字と混ぜない）
    const all = own || cs.every(c => (c.icon ? ICON[c.icon] : propSvg(it, c)));   // 絵は4枚そろったときだけ出す＝絵の有り無しで答えが分からない
    return `<div class="choices">${MARKS.map(m => {
      const c = it.choices[m];
      const ic = all && !own && c.icon ? ICON[c.icon] : "";
      const pic = own ? picSvg(PICON[c.icon]) : all && !ic ? propSvg(it, c) : "";
      return `<button class="choice${cls(m)}${pic ? " haspic" : ""}" data-act="pick" data-m="${m}" aria-pressed="${st.sel === m}" aria-label="${m}：${esc(c.label_ja)}" ${locked ? "disabled" : ""}><span class="mk">${m}</span>${ic ? `<span class="ic" aria-hidden="true">${ic}</span>` : ""}${pic}<span class="lb">${esc(c.label_ja)}</span></button>`;
    }).join("")}</div>`;
  }
  const f = it.figure || {};
  let body = "";
  if (f.kind === "calendar") body = calendarSvg(f);
  else if (f.kind === "scene") {
    const ppl = [...f.people].sort((a, b) => a.pos - b.pos);
    body = `<div class="items row4">${ppl.map(p => `<div class="it${cls(p.mark)}${!ans && st.sel === p.mark ? " on" : ""}"${locked ? "" : ` data-act="pick" data-m="${p.mark}"`}><span class="mk">${p.mark}</span><span class="person" aria-hidden="true">🧍</span>${softJa(p.desc_ja)}</div>`).join("")}</div>`;
  } else if (f.kind === "map" && f.grid) {
    body = mapSvg(f, st.done ? it.answer : null, st.sel);
  } else if (f.kind === "map") {
    body = `<div class="items" style="grid-template-columns:1fr 1fr">${f.places.map(p => `<div class="it" style="text-align:left"><span class="mk" style="display:inline;margin-right:6px">${p.mark}</span><b>${esc(p.name_ja)}</b><br><span class="sub">${esc(p.where_ja)}</span></div>`).join("")}</div>`;
  }
  return `<div class="fig"><div class="ttl">${esc(f.title_ja || "")}</div>${body}</div>
    <div class="marks">${MARKS.map(m => `<button class="choice${cls(m)}" data-act="pick" data-m="${m}" aria-pressed="${st.sel === m}" ${locked ? "disabled" : ""}>${m}</button>`).join("")}</div>`;
}
function calendarSvg(f) {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][f.month - 1];
  const first = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(f.first_weekday);
  const markOf = {}; for (const [m, d] of Object.entries(f.marks)) markOf[d] = m;
  const W = 46, H = 33, top = 28;
  const rows = Math.ceil((first + days) / 7);
  let s = `<svg viewBox="0 0 ${W * 7 + 8} ${top + H * rows + 2}" role="img" aria-label="${f.month}月のカレンダー">`;
  ["日", "月", "火", "水", "木", "金", "土"].forEach((d, i) => { s += `<text x="${i * W + W / 2}" y="18" text-anchor="middle" font-size="13" fill="${i === 0 || i === 6 ? "var(--ng)" : "var(--sub)"}">${d}</text>`; });
  for (let d = 1; d <= days; d++) {
    const k = first + d - 1, x = (k % 7) * W, y = top + Math.floor(k / 7) * H;
    const m = markOf[d];
    if (m) s += `<circle cx="${x + W / 2}" cy="${y + H / 2 - 2}" r="13.5" fill="none" stroke="var(--ac)" stroke-width="2"/><text x="${x + W / 2 + 22}" y="${y + H / 2 + 3}" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ac)">${m}</text>`;
    s += `<text x="${x + W / 2}" y="${y + H / 2 + 3}" text-anchor="middle" font-size="15" fill="var(--t)" font-family="ui-monospace,Consolas,monospace">${d}</text>`;
  }
  return s + `</svg>`;
}

// ----- 地図（座標から描く） -----
function mapSvg(f, ans, sel) {
  const S = 44, [W, H] = f.grid;
  const cx = c => c[0] * S + S / 2, cy = c => c[1] * S + S / 2;
  const fit = (t, w, max) => Math.min(max, Math.floor((w - 6) / Math.max(1, [...t].length)));
  const lab = (t, x0, y, fs, col = "#1E293B", w = 700) => { const half = [...t].length * fs / 2 + 2, x = Math.max(half, Math.min(W * S - half, x0)); return `<text x="${x}" y="${y}" dy="0.35em" text-anchor="middle" font-size="${fs}" font-weight="${w}" fill="${col}" stroke="#F8FAFC" stroke-width="3" paint-order="stroke">${esc(t)}</text>`; };
  const marksIn = new Set(f.places.filter(p => p.in).map(p => p.at.join(",")));
  let s = `<svg class="map" viewBox="0 0 ${W * S} ${H * S}" role="img" aria-label="${esc(f.title_ja || "地図")}・目印：${esc([...f.landmarks.map(l => l.name_ja), ...f.places.filter(p => p.show_name).map(p => p.name_ja)].join("・"))}">`;
  s += `<rect width="${W * S}" height="${H * S}" rx="8" fill="#F8FAFC"/>`;
  for (const st of f.streets) {
    const [x1, y1] = st.from, [x2, y2] = st.to;
    const x = Math.min(x1, x2) * S, y = Math.min(y1, y2) * S, w = (Math.abs(x2 - x1) + 1) * S, h = (Math.abs(y2 - y1) + 1) * S;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#CBD5E1"/>`;
  }
  for (const st of f.streets) if (st.name_ja && st.from[1] === st.to[1]) s += lab(st.name_ja, (Math.min(st.from[0], st.to[0]) + Math.abs(st.to[0] - st.from[0]) / 2) * S + S / 2, st.from[1] * S + S / 2, 12, "#475569", 600);
  for (const l of f.landmarks) {
    const w = (l.w || 1) * S, h = (l.h || 1) * S, x = l.at[0] * S, y = l.at[1] * S;
    s += `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="6" fill="#E2E8F0" stroke="#64748B" stroke-width="1.5"/>`;
    const free = [];
    for (let i = 0; i < (l.w || 1); i++) for (let j = 0; j < (l.h || 1); j++) if (!marksIn.has(`${l.at[0] + i},${l.at[1] + j}`)) free.push([l.at[0] + i, l.at[1] + j]);
    const lx = free.length ? free.reduce((a, c) => a + cx(c), 0) / free.length : x + w / 2;
    const ly = free.length ? free.reduce((a, c) => a + cy(c), 0) / free.length : y + h - 9;
    const room = free.length ? Math.max(S, (free.length > 1 && free.every(c => c[1] === free[0][1]) ? free.length * S : S)) : w;
    s += lab(l.name_ja, lx, ly, fit(l.name_ja, room, 14));
  }
  for (const p of f.places) {
    const x = p.at[0] * S, y = p.at[1] * S, named = p.show_name;
    if (!p.stop && !p.in) s += `<rect x="${x + 3}" y="${y + 3}" width="${S - 6}" height="${S - 6}" rx="6" fill="${named ? "#E2E8F0" : "#FFFFFF"}" stroke="${named ? "#64748B" : "#334155"}" stroke-width="1.5"/>`;
    const showName = named || ans;
    const ccy = showName && !p.stop ? y + 16 : y + S / 2;
    const fill = ans ? (p.mark === ans ? "#16A34A" : (p.mark === sel ? "#EA580C" : "#1E293B")) : "#1E293B";
    s += `<circle cx="${x + S / 2}" cy="${ccy}" r="${showName && !p.stop ? 12 : 14}" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>`;
    s += `<text x="${x + S / 2}" y="${ccy}" dy="0.35em" text-anchor="middle" font-size="${showName && !p.stop ? 14 : 16}" font-weight="800" fill="#FFFFFF">${p.mark}</text>`;
    if (showName) s += lab(p.name_ja, x + S / 2, p.stop ? y + S + 2 : y + S - 9, named ? Math.max(11, fit(p.name_ja, S, 12)) : 11, named ? "#1E293B" : "#0F172A", named ? 700 : 600);
  }
  if (f.start) {
    const [x, y] = [cx(f.start.at), cy(f.start.at)];
    const rot = { N: 0, E: 90, S: 180, W: 270 }[f.start.facing] || 0;
    s += `<g transform="translate(${x} ${y}) rotate(${rot})"><polygon points="0,-17 12,6 4,3 4,15 -4,15 -4,3 -12,6" fill="#DC2626" stroke="#FFFFFF" stroke-width="1.5"/></g>`;
    s += lab("現在地", x + (f.start.at[0] + 1 < W ? S * 0.95 : -S * 0.95), y, 11, "#DC2626");
  }
  return s + `</svg>`;
}

// ----- 2つの性質の絵 -----
const PCOL = { black: "#23272E", white: "#F3F4F6", brown: "#9A6A3F", blue: "#3B82F6", pink: "#F472B6", green: "#22C55E", red: "#EF4444", yellow: "#FACC15", orange: "#FB923C" };
const PEMO = { dog: "🐕", cat: "🐈", guitar: "🎸", birds: "🐦", fish: "🐟", stars: "⭐", hearts: "❤️", animals: "🦁", space: "🪐",
  "Mt. Fuji": "🗻", sea: "🌊", "rice ball": "🍙", sandwich: "🥪", strawberry: "🍓", chocolate: "🍫", sleeping: "💤", "playing with a ball": "⚽" };
const PBASE = [[/T-shirt/i, "shirt"], [/lunch box/i, "lunchbox"], [/for lunch/i, "tray"], [/poster/i, "poster"], [/ice cream/i, "icecream"],
  [/picture/i, "frame"], [/umbrella/i, "umbrella"], [/\bcup\b/i, "cup"], [/\bbook\b/i, "book"], [/\bbike\b/i, "bike"], [/\bcake\b/i, "cake"],
  [/\bshow\b/i, "ticket"], [/\bbag\b/i, "bag"], [/\bdog\b/i, "dog"], [/\bclock\b/i, "clock"], [/\btowel\b/i, "towel"], [/\bflowers\b/i, "flowers"], [/\bnotebook\b/i, "notebook"]];
const PKNOWN = { color: v => PCOL[v], size: v => v === "big" || v === "small", picture: (v, b) => (b === "towel" || b === "notebook" ? PMARK : PEMO)[v], shape: v => v === "round" || v === "square", pattern: v => PEMO[v], topic: v => PEMO[v],
  animal: v => PEMO[v], action: v => PEMO[v], kind: (v, b) => (b === "flowers" ? PFLOWER : PEMO)[v], food: v => PEMO[v], words: v => v === "English" || v === "Japanese",
  language: v => v === "English" || v === "Japanese", flavor: v => v === "vanilla" || v === "chocolate", container: v => v === "cone" || v === "cup",
  drink: v => v === "orange juice" || v === "milk", basket: v => v === "yes" || v === "no", day: v => v === "Saturday" || v === "Sunday",
  time: v => v === "morning" || v === "afternoon" };
// ----- 自分で描いた絵の部品＝絵文字に無い物・端末で形が変わると見分けにくい物。大きさは propSvg と同じ 100×80 -----
const PLN = `stroke="#4B5563" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const picSvg = g => `<svg class="pic" viewBox="0 0 100 80" aria-hidden="true">${g}</svg>`;
// 品物に付ける柄（真ん中が 0,0・幅30ほど）。色は品物だけに付け、柄はどれも白＝色と柄の2つが混ざらない
const PMARK = { __proto__: null,   // __proto__: null＝JavaScript が元から持つ名前（constructor など）を「在る」と数えない
  cat: `<path d="M-14 0 L-13.5 -16 L-6 -10.5 Q0 -12.5 6 -10.5 L13.5 -16 L14 0 Q14 13 0 13 Q-14 13 -14 0Z" fill="#FFFFFF" ${PLN}/><circle cx="-5.5" cy="-1" r="2" fill="#1F2937"/><circle cx="5.5" cy="-1" r="2" fill="#1F2937"/><path d="M-1.8 3 L1.8 3 L0 5Z" fill="#1F2937" ${PLN}/><path d="M0 5 Q-1.5 8.5 -4.5 7.2 M0 5 Q1.5 8.5 4.5 7.2 M-9 3.5 L-19 1.8 M-9 6 L-19 7.8 M9 3.5 L19 1.8 M9 6 L19 7.8" fill="none" ${PLN}/>`,
  dog: `<path d="M-10 -9 Q-7 -14 0 -14 Q7 -14 10 -9 Q13 -2 11 5 Q8 13 0 13 Q-8 13 -11 5 Q-13 -2 -10 -9Z" fill="#FFFFFF" ${PLN}/><path d="M-9 -11.5 Q-18 -13 -18.5 -1 Q-18.5 8 -14.5 8 Q-10.5 7 -10.5 -3Z M9 -11.5 Q18 -13 18.5 -1 Q18.5 8 14.5 8 Q10.5 7 10.5 -3Z" fill="#6B7280" ${PLN}/><circle cx="-4.8" cy="-3" r="2" fill="#1F2937"/><circle cx="4.8" cy="-3" r="2" fill="#1F2937"/><ellipse cx="0" cy="2.4" rx="3.4" ry="2.5" fill="#1F2937"/><path d="M0 4.8 L0 7.2 M0 7.2 Q-2 9.8 -5 8.4 M0 7.2 Q2 9.8 5 8.4" fill="none" ${PLN}/>`,
  star: `<path d="M0 -16 L4.4 -5.4 L15.8 -4.6 L7 2.8 L9.8 13.9 L0 7.8 L-9.8 13.9 L-7 2.8 L-15.8 -4.6 L-4.4 -5.4Z" fill="#FFFFFF" ${PLN}/>`,
  bird: `<path d="M-1 10 L-1 15.5 M4 9.5 L4 15.5" ${PLN}/><path d="M13.6 -9.6 L19.5 -6.4 L13.2 -4.4Z" fill="#FFFFFF" ${PLN}/><path d="M-19 -6 L-10.5 -2.5 Q-6 -5.5 0 -6.5 Q1 -14.5 8 -14.5 Q14.5 -14 14.5 -7.5 Q14.5 -4 12 -1.5 Q12.5 10.5 1 10.8 Q-8 10.8 -12 3.5 L-19.5 2Z" fill="#FFFFFF" ${PLN}/><path d="M-6.5 0 Q0 -3.5 5.5 0.5 Q1.5 7.5 -6.5 0Z" fill="none" ${PLN}/><circle cx="9" cy="-8.6" r="1.7" fill="#1F2937"/>`,
};
// 花＝頭（真ん中が 0,0・幅24ほど）と葉。茎の並びはどちらも同じ
const PFLOWER = { __proto__: null,
  roses: { head: ink => `<path d="M-12 1 Q-14 -6 -7 -9 Q-3 -14 3 -11.5 Q10 -11 11 -4 Q14 2 9 7 Q5 12.5 -2 11 Q-10 11 -12 1Z" ${PLN}/><path d="M0 0 Q-2.5 -3 1 -4 Q5 -3.5 4.5 1 Q3 5.5 -2.5 4.5 Q-7 2 -5.5 -3.5 Q-2.5 -8.5 3.5 -7.5 Q8.5 -5 8 1.5" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`,
    leaf: `<path d="M50 58 Q41 47 32 52 Q38 62 50 58Z M50 62 Q59 51 68 56 Q62 66 50 62Z" fill="#22C55E" ${PLN}/>` },
  tulips: { head: ink => `<path d="M-10 -11 Q-13 3 -7 8.5 Q0 13 7 8.5 Q13 3 10 -11 L5 -5.5 L0 -13 L-5 -5.5Z" ${PLN}/><path d="M-5 -5.5 Q-6.5 3 0 10.8 Q6.5 3 5 -5.5" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`,
    leaf: `<path d="M49 74 Q31 66 30 42 Q44 52 49 74Z M51 74 Q69 66 70 42 Q56 52 51 74Z" fill="#22C55E" ${PLN}/>` },
};
// 「物を1つ選ぶ」の絵。1つの問題の4つが全部ここにあるときだけ使う（絵文字と混ぜない）
const PICON = { __proto__: null,
  map: `<path d="M12 21 L37 13 L63 21 L88 13 L88 60 L63 68 L37 60 L12 68Z" fill="#F3F4F6"/><path d="M12 21 L37 13 L37 34 Q24 34 12 42Z" fill="#86EFAC"/><path d="M12 53 Q27 39 45 45 T88 31 L88 37 Q63 57 45 51 Q27 45 12 59Z" fill="#60A5FA"/><path d="M50 17.6 L46 62.4 M72 40.5 L87.2 48" fill="none" stroke="#FBBF24" stroke-width="3"/><path d="M12 21 L37 13 L63 21 L88 13 L88 60 L63 68 L37 60 L12 68Z M37 13 L37 60 M63 21 L63 68" fill="none" ${PLN}/><path d="M72 43 Q61 31 61 24 Q61 14 72 14 Q83 14 83 24 Q83 31 72 43Z" fill="#EF4444" ${PLN}/><circle cx="72" cy="24" r="4" fill="#FFFFFF"/>`,
  camera: `<rect x="20" y="17" width="14" height="8" rx="2" fill="#EF4444" ${PLN}/><path d="M40 24 L44 14 L64 14 L68 24Z" fill="#6B7280" ${PLN}/><rect x="12" y="23" width="76" height="46" rx="7" fill="#374151" ${PLN}/><rect x="12.8" y="34" width="74.4" height="8" fill="#9CA3AF"/><circle cx="54" cy="46" r="18" fill="#E5E7EB" ${PLN}/><circle cx="54" cy="46" r="12" fill="#1F2937"/><circle cx="54" cy="46" r="6.5" fill="#3B82F6"/><circle cx="50" cy="42" r="2.6" fill="#FFFFFF"/><rect x="19" y="46" width="11" height="8" rx="2" fill="#FDE68A" ${PLN}/>`,
  umbrella: `<path d="M50 8.5 L50 15" stroke="#4B5563" stroke-width="3" stroke-linecap="round"/><path d="M50 44 L50 62" stroke="#4B5563" stroke-width="3"/><path d="M50 61 L50 69 Q50 75.5 44 75.5 Q38.5 75.5 38.5 70" fill="none" stroke="#B45309" stroke-width="4.4" stroke-linecap="round"/><path d="M8 46 Q12 14 50 14 Q88 14 92 46 Q82 39 71 46 Q61 39 50 46 Q39 39 29 46 Q18 39 8 46Z" fill="#3B82F6" ${PLN}/><path d="M50 14 Q31 24 29 46 M50 14 Q69 24 71 46 M50 14 L50 46" fill="none" ${PLN}/>`,
  "lunch box": `<rect x="11" y="15" width="78" height="52" rx="8" fill="#B45309" ${PLN}/><rect x="17" y="21" width="33" height="40" rx="4" fill="#FFFFFF" ${PLN}/><circle cx="33.5" cy="41" r="5.5" fill="#EF4444"/><rect x="54" y="21" width="29" height="18" rx="3" fill="#FACC15" ${PLN}/><path d="M68.5 21 L68.5 39" ${PLN}/><circle cx="60" cy="52" r="6" fill="#22C55E" ${PLN}/><circle cx="67" cy="48" r="6" fill="#22C55E" ${PLN}/><circle cx="76.5" cy="53" r="6" fill="#EF4444" ${PLN}/>`,
  pencil: `<g transform="rotate(-35 50 40)"><path d="M30 31.5 L89 31.5 Q91 31.5 91 33.5 L91 46.5 Q91 48.5 89 48.5 L30 48.5Z" fill="#FACC15" ${PLN}/><path d="M30 31.5 L9 40 L30 48.5Z" fill="#FDE7C7" ${PLN}/><path d="M17 36.8 L9 40 L17 43.2Z" fill="#1F2937" ${PLN}/><path d="M30 37 L91 37 M30 43 L91 43" ${PLN}/></g>`,
  eraser: `<path d="M18 33 L46 33 L46 61 L18 61 Q12 61 12 55 L12 39 Q12 33 18 33Z" fill="#FFFFFF" ${PLN}/><path d="M15 33.8 L23.5 22.5 Q24 22 25 22 L55 22 L46 33 L18 33Z" fill="#F3F4F6" ${PLN}/><path d="M12.8 50 L12.8 55 Q13 60.2 18 60.2 L29 60.2 Q18 58 12.8 50Z" fill="#9CA3AF"/><path d="M42 32 L80 32 L80 62 L42 62Z" fill="#3B82F6" ${PLN}/><path d="M42 32 L51 21 L89 21 L80 32Z" fill="#93C5FD" ${PLN}/><path d="M80 32 L89 21 L89 51 L80 62Z" fill="#E5E7EB" ${PLN}/><path d="M9 70 Q12 66 16 69 M22 72 Q26 68 30 71 M36 70 Q40 67 43 70" fill="none" ${PLN}/>`,
  scissors: `<path d="M67 6 L55.5 42 L49.8 52 L43 48.5 L46 39Z" fill="#E5E7EB" ${PLN}/><path d="M33 6 L44.5 42 L50.2 52 L57 48.5 L54 39Z" fill="#F3F4F6" ${PLN}/>${[["35 62", 28], ["65 62", -28]].map(([c, r]) => `<g transform="translate(${c}) rotate(${r})"><ellipse rx="8.5" ry="11" fill="none" stroke="#4B5563" stroke-width="8"/><ellipse rx="8.5" ry="11" fill="none" stroke="#EF4444" stroke-width="5"/></g>`).join("")}<circle cx="50" cy="43" r="2.8" fill="#9CA3AF" ${PLN}/>`,
  ruler: `<g transform="rotate(-20 50 40)"><rect x="6" y="28" width="88" height="24" rx="2" fill="#A5F3FC" ${PLN}/><path d="${Array.from({ length: 20 }, (_, i) => `M${12 + i * 4} 28 v${i % 5 ? 6 : 11}`).join(" ")}" fill="none" ${PLN}/><circle cx="89" cy="46" r="2" fill="#C9D0DA" ${PLN}/></g>`,
};
function propSvg(it, c) {
  const p = c.props || {};
  const base = (PBASE.find(([re]) => re.test(it.question || "")) || [])[1];
  if (!base || !Object.keys(p).length || Object.entries(p).some(([k, v]) => !PKNOWN[k] || !PKNOWN[k](v, base))) return "";
  const fill = PCOL[p.color] || "#C9CED6";
  const ln = `stroke="#4B5563" stroke-width="1.6" stroke-linejoin="round"`;
  const emo = (e, x, y, s = 22) => e ? `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" dominant-baseline="central">${e}</text>` : "";
  const sc = p.size === "small" ? 0.66 : 1;
  let g = "";
  switch (base) {
    case "shirt": g = `<path d="M34 14 L22 20 L12 32 L22 40 L28 35 L28 68 L72 68 L72 35 L78 40 L88 32 L78 20 L66 14 Q50 24 34 14Z" fill="${fill}" ${ln}/>${emo(PEMO[p.picture], 50, 46, 22)}`; break;
    case "bag": g = `<path d="M38 30 Q38 14 50 14 Q62 14 62 30" fill="none" stroke="${fill}" stroke-width="4"/><path d="M38 30 Q38 14 50 14 Q62 14 62 30" fill="none" ${ln} stroke-width="1"/><rect x="24" y="28" width="52" height="42" rx="7" fill="${fill}" ${ln}/>`; break;
    case "lunchbox": g = `<rect x="18" y="26" width="64" height="42" rx="8" fill="${fill}" ${ln}/><line x1="18" y1="38" x2="82" y2="38" ${ln}/><rect x="44" y="34" width="12" height="8" rx="2" fill="#E8EAED" opacity=".8"/>`; break;
    case "umbrella": { const e = PEMO[p.pattern]; g = `<path d="M10 44 Q50 2 90 44 Q80 38 70 44 Q60 38 50 44 Q40 38 30 44 Q20 38 10 44Z" fill="${fill}" ${ln}/><path d="M50 44 L50 70 Q50 76 44 76 Q39 76 39 71" fill="none" stroke="#4B5563" stroke-width="3" stroke-linecap="round"/>${emo(e, 30, 32, 13)}${emo(e, 50, 24, 13)}${emo(e, 70, 32, 13)}`; break; }
    case "cup": g = `<path d="M24 22 L70 22 L66 70 Q66 74 62 74 L32 74 Q28 74 28 70Z" fill="${fill}" ${ln}/><path d="M69 32 Q84 32 82 46 Q80 58 67 56" fill="none" stroke="#4B5563" stroke-width="4"/>${emo(PEMO[p.picture], 47, 47, 22)}`; break;
    case "book": { const t = p.language === "Japanese" ? "えほん" : "BOOK"; g = `<rect x="26" y="10" width="50" height="64" rx="4" fill="#4B5563" ${ln}/><rect x="26" y="10" width="7" height="64" fill="#374151"/><text x="54" y="26" font-size="${p.language === "Japanese" ? 10 : 11}" font-weight="700" text-anchor="middle" fill="#F3F4F6">${t}</text>${emo(PEMO[p.topic], 54, 50, 24)}`; break; }
    case "bike": g = `<circle cx="26" cy="56" r="15" fill="none" stroke="${fill}" stroke-width="4"/><circle cx="74" cy="56" r="15" fill="none" stroke="${fill}" stroke-width="4"/><path d="M26 56 L42 32 L66 32 L74 56 M42 32 L50 56 L66 32 M50 56 L26 56 M66 32 L64 22 L72 20 M42 32 L40 26 L34 26" fill="none" stroke="${fill}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${p.color === "white" || p.color === "black" ? `<path d="M26 56 L42 32 L66 32 L74 56" fill="none" ${ln} stroke-width=".8"/>` : ""}${p.basket === "yes" ? `<path d="M62 12 L82 12 L79 24 L65 24Z" fill="#C8A26B" ${ln}/>` : ""}`; break;
    case "cake": { const ch = p.kind === "chocolate"; g = `<g transform="translate(50 74) scale(${sc}) translate(-50 -74)"><rect x="20" y="36" width="60" height="38" rx="5" fill="${ch ? "#6B3E26" : "#FDF2F8"}" ${ln}/><path d="M20 46 Q35 52 50 46 Q65 52 80 46" fill="none" stroke="${ch ? "#3B2416" : "#F9A8D4"}" stroke-width="3"/>${emo(ch ? "🍫" : "🍓", 50, 28, 22)}</g>`; break; }
    case "dog": g = `<g transform="translate(50 72) scale(${sc}) translate(-50 -72)"><ellipse cx="52" cy="48" rx="24" ry="13" fill="${fill}" ${ln}/><circle cx="26" cy="34" r="11" fill="${fill}" ${ln}/><path d="M19 27 L16 40 L23 36Z" fill="${fill}" ${ln}/><rect x="34" y="56" width="6" height="16" rx="2" fill="${fill}" ${ln}/><rect x="64" y="56" width="6" height="16" rx="2" fill="${fill}" ${ln}/><path d="M76 44 Q88 34 86 26" fill="none" stroke="${fill}" stroke-width="4" stroke-linecap="round"/><circle cx="23" cy="33" r="1.6" fill="${p.color === "black" ? "#E8EAED" : "#111"}"/></g>`; break;
    case "poster": { const jp = p.words === "Japanese"; g = `<rect x="22" y="8" width="56" height="68" rx="3" fill="#F3F4F6" ${ln}/>${emo(PEMO[p.picture], 50, 36, 28)}<text x="50" y="66" font-size="${jp ? 10 : 9}" font-weight="800" text-anchor="middle" fill="#1F2937">${jp ? "ようこそ" : "WELCOME"}</text>`; break; }
    case "frame": g = `<rect x="12" y="12" width="76" height="60" rx="3" fill="#2A303B" stroke="#C8A26B" stroke-width="4"/>${emo(PEMO[p.animal], 40, 44, 28)}${emo(PEMO[p.action], 66, 40, 18)}`; break;
    case "icecream": { const sc2 = p.flavor === "chocolate" ? "#7B4A2E" : "#F6EBCB"; g = p.container === "cone"
      ? `<path d="M36 40 L50 76 L64 40Z" fill="#D9A55B" ${ln}/><circle cx="50" cy="32" r="16" fill="${sc2}" ${ln}/>`
      : `<path d="M30 44 L70 44 L64 72 L36 72Z" fill="#E5E7EB" ${ln}/><path d="M34 44 Q34 26 50 26 Q66 26 66 44Z" fill="${sc2}" ${ln}/>`; break; }
    case "tray": g = `<rect x="8" y="58" width="84" height="12" rx="6" fill="#4B5563"/>${emo(PEMO[p.food], 34, 44, 30)}<path d="M62 26 L80 26 L77 58 L65 58Z" fill="${p.drink === "milk" ? "#F3F4F6" : "#FB923C"}" ${ln}/>`; break;
    case "ticket": g = `<path d="M10 22 L90 22 L90 36 Q84 40 90 44 L90 62 L10 62 L10 44 Q16 40 10 36Z" fill="#F3F4F6" ${ln}/><text x="38" y="48" font-size="16" font-weight="800" text-anchor="middle" fill="#1F2937">${p.day === "Saturday" ? "SAT" : "SUN"}</text><line x1="60" y1="26" x2="60" y2="58" stroke="#9CA3AF" stroke-dasharray="3 3"/>${emo(p.time === "morning" ? "🌅" : "🌇", 75, 42, 18)}`; break;
    case "clock": { const ink = p.color === "black" ? "#E8EAED" : "#1F2937", sq = p.shape === "square", face = r => (sq ? `<rect x="${50 - r}" y="${40 - r}" width="${r * 2}" height="${r * 2}" rx="3"` : `<circle cx="50" cy="40" r="${r}"`);
      const tick = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, x = Math.sin(a), y = -Math.cos(a), k = sq ? 1 / Math.max(Math.abs(x), Math.abs(y)) : 1, at = r => `${(50 + x * k * r).toFixed(1)} ${(40 + y * k * r).toFixed(1)}`; return `<path d="M${at(sq ? 24 : 21)} L${at(i % 3 ? (sq ? 21.5 : 18.5) : (sq ? 18.5 : 15.5))}" stroke="${ink}" stroke-width="${i % 3 ? 1.6 : 2.6}" stroke-linecap="round"/>`; }).join("");
      g = `${face(sq ? 31 : 28)} fill="${fill}" ${ln}/>${face(sq ? 27 : 24)} fill="none" ${ln}/>${tick}<path d="M50 40 L40.5 33 M50 40 L62 26.5" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="40" r="2.6" fill="${ink}"/>`; break; }
    case "towel": g = `<path d="M8 11 L92 11" stroke="#4B5563" stroke-width="4" stroke-linecap="round"/><path d="M30 12 L80 12 L80 67 L30 67Z" fill="${fill}" ${ln}/><path d="M74 12 L79.2 12 L79.2 66.2 L74 66.2Z" fill="#1F2937" opacity=".28"/><path d="M22 75 L22 11 Q22 7 26 7 L70 7 Q74 7 74 11 L74 75Z" fill="${fill}" ${ln}/><path d="M22.8 60 L73.2 60 M22.8 66.5 L73.2 66.5" stroke="#FFFFFF" stroke-width="3"/><g transform="translate(48 34)">${PMARK[p.picture]}</g>`; break;
    case "flowers": { const f = PFLOWER[p.kind], ink = p.color === "red" ? "#7F1D1D" : "#6B7280"; g = `<path d="M23 28 Q28 56 50 75 M50 20 L50 75 M77 28 Q72 56 50 75" fill="none" stroke="#15803D" stroke-width="2.6" stroke-linecap="round"/>${f.leaf}<g fill="${fill}">${[[23, 26], [77, 26], [50, 18]].map(([x, y]) => `<g transform="translate(${x} ${y})">${f.head(ink)}</g>`).join("")}</g>`; break; }
    case "notebook": g = `<rect x="29" y="9" width="50" height="66" rx="4" fill="#F3F4F6" ${ln}/><rect x="25" y="6" width="50" height="66" rx="4" fill="${fill}" ${ln}/><path d="M20 14 h10 M20 23 h10 M20 32 h10 M20 46 h10 M20 55 h10 M20 64 h10" stroke="#4B5563" stroke-width="3" stroke-linecap="round"/><g transform="translate(53 38)">${PMARK[p.picture]}</g>`; break;
  }
  if (!g) return "";
  if (p.size && base !== "cake" && base !== "dog") g = `<g transform="translate(50 74) scale(${sc}) translate(-50 -74)">${g}</g>`;
  return `<svg class="pic" viewBox="0 0 100 80" aria-hidden="true">${g}</svg>`;
}

// ----- 問題画面 -----
function curItem() { return ITEMS[V.ids[V.i]]; }
function mainFile(it) { return it.type === "sz1-pick" ? it.audio.main.file : it.audio.speech.file; }
// 問題の名前（画面に sz1-001 などの番号を出さない）。対話＝「Kenta と Lucy の対話」・スピーチ＝「Yui のスピーチ」
function itemTitle(it) {
  if (!it) return "";
  if (it.type === "sz1-pick") return (it.speakers || []).map(s => s.name).join(" と ") + " の対話";
  return ((it.speaker || {}).name || "") + " のスピーチ";
}
const titleOf = id => ITEMS[id] ? itemTitle(ITEMS[id]) : "";
// 短い題（パックの topic_ja・無い問題もある）。解き終わった問題を出す所（結果・聞いて読むの一覧と見出し・見返す解説）だけに添える。
// 解く前の画面・苦手の箱・今日の3問には出さない（答えの手がかりになる）
const topicOf = it => (it && isNonEmptyStr(it.topic_ja) ? it.topic_ja.trim() : "");
const titleHtml = id => `<span class="tt"><span>${esc(titleOf(id))}</span>${topicOf(ITEMS[id]) ? ` <span>${esc(topicOf(ITEMS[id]))}</span>` : ""}</span>`;   // 一覧の行に出す形
const fullTitle = id => titleOf(id) + (topicOf(ITEMS[id]) ? "　" + topicOf(ITEMS[id]) : "");
const mdOf = s => (isYmd(s) ? +s.slice(5, 7) + "/" + +s.slice(8, 10) : "");
function vQ() {
  const it = curItem(), st = V.st;
  const head = V.review ? `<div class="qhead"><button class="btn sm" data-act="endBack">← ${esc(reviewBack())}</button></div>` : `<div class="qhead"><button class="close" data-act="quit" aria-label="やめる">✕</button>
    <span class="pos">${V.i + 1} / ${V.ids.length}</span><span class="sub">${esc(V.label)}</span><span class="gap"></span>
    <div class="dots" aria-label="聞いた回数">${[0, 1].map(k => `<i class="${st.plays > k ? "on" : ""}"></i>`).join("")}</div></div>`;
  return head + (it.type === "sz1-pick" ? vSz1(it, st) : vSz2(it, st));
}
const reviewTopic = it => (V.review && topicOf(it) ? `　${esc(topicOf(it))}` : "");
function speakersLine(it) { return `<div class="who">${it.speakers.map(s => `<b>${esc(s.name)}</b>`).join(" と ")} の対話${reviewTopic(it)}</div>`; }
function hasPracticeJa(it) {
  if (!it) return false;
  if (it.type === "sz1-pick") return isNonEmptyStr(it.question_ja);
  return Array.isArray(it.questions) && it.questions.some(q => isNonEmptyStr(q.q_ja) || isNonEmptyStr(q.frame_ja));
}
function hasFullJa(it) {
  if (!it) return false;
  if (it.type === "sz1-pick") return isNonEmptyStr(it.question_ja) || (Array.isArray(it.dialog_ja) && it.dialog_ja.some(isNonEmptyStr));
  return isNonEmptyStr(it.speech_ja);
}
const JA_UPDATE_NOTE = `<p class="small" style="margin:0">和訳は新しい問題パックに更新すると表示されます（ホームの「更新する」）。</p>`;
const CONF_JA = { sure: "自信あり", maybe: "たぶん" };
// 和訳の出し入れ＝どこでも「和訳」の切り替え（✓で状態）。解く前は質問の和訳・答えたあとは全文の和訳（1つのボタン）
const jaTog = (act, on) => `<div class="jaBar"><button class="tog${on ? " on" : ""}" data-act="${act}" aria-pressed="${!!on}">${on ? "✓ " : ""}和訳</button></div>`;
// 解説の画面から「聞いて読む」の②へ（同じ問題で②③④・終わると元の流れへ戻る）
const toReadBtn = (it, dis) => V.review && V.ret.name === "shadow" ? "" : `<button class="btn" data-act="toRead" data-id="${esc(it.id)}"${dis}>② 英文と和訳で確かめる</button>`;
function vSz1(it, st) {
  const inPractice = V.name === "q", hasJa = hasPracticeJa(it);
  let out = `<div class="stack">${speakersLine(it)}
    ${st.done ? "" : `<p class="sub guide${st.plays ? " off" : ""}">先に絵を見てから、下の ▶ で対話と質問を聞きます<span class="nb">（本番は2回）。</span></p>`}
    ${inPractice && !st.done ? (hasJa ? jaTog("toggleJa", st.showJa) : JA_UPDATE_NOTE) : ""}
    ${inPractice && hasJa && st.showJa && !st.done ? `<div class="jaBox"><div class="lab">質問の和訳</div><p class="ja" style="margin:0">${esc(it.question_ja || "")}</p></div>` : ""}
    ${vFigure(it, st, st.done || !isOwner)}`;
  if (st.done) { const x = inPractice ? explainOf(it) : null; out += x ? vXpSz1(it, x, st) : vExplainSz1(it, st); }
  return out + `</div>`;
}
// 「文だけ聞く」の行：sents があれば1文ずつ・無ければ、対話は発言ごと・スピーチは全文を1つ（文の区切りは②で音声から調べる）
function lineRows(it) {
  return sentRows(it) || (it.type === "sz1-pick" ? it.audio.main.segments.map(segRow) : [{ text: it.speech, start: 0, end: null }]);
}
function vExplainSz1(it, st) {
  const ok = st.sel === it.answer;
  const lines = lineRows(it);
  const nameOf = w => (it.speakers.find(s => s.id === w) || {}).name || "質問";
  const dLines = (it.dialog || []).map((d, k) => ({ name: nameOf(d.who), ja: (it.dialog_ja || [])[k] || "" }));
  const dis = isOwner ? "" : " disabled", inPractice = V.name === "q", hasFull = hasFullJa(it);
  return `<div class="sheet">
    <div class="xpH"><div class="xpHl">${resHead(ok, ok ? "正解" : "不正解", st)}</div></div>
    <div class="ansl"><span>正解：<b>${esc(it.answer)}</b></span>${st.plain ? "" : `<span>あなたの答え：<b>${esc(st.sel || "—")}</b>${CONF_JA[st.conf] ? `（${CONF_JA[st.conf]}）` : ""}</span>`}</div>
    <div class="lab">英文</div><p class="small" style="margin:0">文を押すと、その文だけ聞けます。</p>
    <div>${lines.map((s, k) => `<button class="ln${s.kind === "question" ? " q" : ""}" data-act="line" data-k="${k}">${s.head ? `<span class="w">${esc(nameOf(s.who))}</span>` : ""}${esc(s.text)}</button>`).join("")}</div>
    ${inPractice ? (hasFull ? jaTog("toggleFullJa", st.showFullJa) : (hasPracticeJa(it) ? JA_UPDATE_NOTE : "")) : ""}
    ${inPractice && hasFull && st.showFullJa ? `<div class="jaBox">${dLines.map(x => `<div class="jaLine"><span class="w">${esc(x.name)}</span>${esc(x.ja)}</div>`).join("")}<div class="jaLine"><span class="w">質問</span>${esc(it.question_ja || "")}</div></div>` : ""}
    <div class="lab">解説</div><p class="ja" style="margin:0">${esc(it.explanation_ja)}</p>
    ${it.distractors ? `<div class="lab">ほかの選択肢</div><div class="small">${MARKS.filter(m => it.distractors[m]).map(m => `${m}：${esc(it.distractors[m])}`).join("<br>")}</div>` : ""}
    ${inPractice ? toReadBtn(it, dis) : ""}
    ${vReport(it, st, dis)}
  </div>`;
}
function vReport(it, st, dis = "") {
  const f = fbState();
  if (!f.open) return `<button class="btn sm ghost" data-act="report"${dis}>問題の誤りを知らせる</button>`;
  return vFbForm(f, FB_KINDS_Q, dis);
}
function vFbForm(f, kinds, dis = isOwner ? "" : " disabled") {
  const inSet = V.name === "settings";
  return `<div class="stack fbf">
    <div class="fbk" role="group" aria-label="種類">${kinds.map((k, i) => `<button class="fbc" data-act="fbKind" data-k="${i}" aria-pressed="${f.kind === k}"${dis}>${esc(k)}</button>`).join("")}</div>
    ${f.kind === "音声がおかしい" ? `<p class="small fbwarn" style="margin:0">${esc(TXT.fbAudio)}</p>` : ""}
    <textarea id="fbTxt" maxlength="${FB_MAX}" placeholder="${esc(inSet ? TXT.fbPhSet : f.kind === FB_UNCLEAR ? TXT.fbPhUnclear : TXT.fbPhQ)}"${dis}>${esc(f.text)}</textarea>
    <p class="small" style="margin:0">${esc(TXT.fbNote)}${FEEDBACK_URL ? "<br>" + esc(inSet ? TXT.fbWhatSet : TXT.fbWhatQ) + "<br>" + esc(TXT.fbCost) : ""}</p>
    <div class="row">${FEEDBACK_URL ? `<button class="btn sm pri" data-act="fbGo"${dis}>送る</button>` : ""}<button class="btn sm${FEEDBACK_URL ? "" : " pri"}" data-act="fbSave"${dis}>端末に残す</button><button class="btn sm ghost" data-act="${inSet ? "fbOpen" : "report"}">閉じる</button></div>
  </div>`;
}
function vFbCard() {
  const f = fbState();
  const wait = S.reports.filter(r => !r.sent), sent = S.reports.length - wait.length;
  const cut = s => (s.length > 40 ? s.slice(0, 40) + "…" : s);
  const dis = isOwner ? "" : " disabled";
  const list = wait.slice().reverse().map(r => `<li class="fbi"><div><span class="sub num">${esc(fbDate(r.t))}${r.id ? "・" + esc(titleOf(r.id) || r.id) : ""}</span><br><b>${esc(r.kind)}</b>${r.text.trim() ? "：" + esc(cut(r.text.trim())) : ""}</div><button class="btn sm ghost" data-act="fbDel" data-rid="${esc(r.rid)}"${dis}>消す</button></li>`).join("");
  return `<div class="card stack"><h2>ご意見・不具合の報告</h2>
    <span class="sub">${FEEDBACK_URL ? `まだ送っていない報告 ${wait.length}件・送った報告 ${sent}件` : esc(TXT.fbCountLocal(wait.length))}</span>
    ${f.open ? vFbForm(f, FB_KINDS_SET, dis) : `<div class="row"><button class="btn sm" data-act="fbOpen"${dis}>書く</button>${FEEDBACK_URL && wait.length ? `<button class="btn sm pri" data-act="fbAll" ${fbBusy || !isOwner ? "disabled" : ""}>${fbBusy ? esc(TXT.fbSending) : "まとめて送る"}</button>` : ""}</div>`}
    ${wait.length ? `<ul class="fbl">${list}</ul>` : ""}
  </div>`;
}

// ---------- 3段の解説の画面（練習で答えたあと・explain のある問題だけ） ----------
// 最初に見えるのは、正誤と一言・決め手の文と「聞く」まで。残りは見出しだけを並べ、知りたい所だけ開く。
// 英文と和訳は決め手の文だけを出す。全文の英文と和訳は「② 英文と和訳で確かめる」の1か所（同じ文を2か所に出さない）
const xpName = (it, who) => (it.type === "sz1-pick" ? (who === "N" ? "質問" : ((it.speakers || []).find(s => s.id === who) || {}).name || "") : "");
const xpMarked = (text, marks) => markParts(text, marks).map(([t, c]) => (c ? `<mark class="${c}">${esc(t)}</mark>` : esc(t))).join("");
const stopIcon = () => `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2.5"/></svg>`;
const xpJaTog = () => { const on = V.xpJa !== false; return `<button class="tog${on ? " on" : ""}" data-act="xpJa" aria-pressed="${on}">${on ? "✓ " : ""}和訳</button>`; };
// 聞くボタン。鳴っている間は「止める」に替わる（2つの文字を重ねておき、幅を変えない）
const xpBtn = (name, label, cls = "") => `<button class="btn xpb${cls}" data-act="xpPlay" data-xb="${esc(name)}" disabled><span class="a">${playIcon()}${esc(label)}</span><span class="b">${stopIcon()}${esc(TXT.xpStop)}</span></button>`;
const xpCap = name => `<p class="xpCap" data-cap="${esc(name)}" hidden></p>`;
const xpFold = (st, id, title, body) => `<details class="xpF" data-fold="${esc(id)}"${st.open && st.open[id] ? " open" : ""}><summary>${esc(title)}</summary><div class="xpFb">${body}</div></details>`;
const xpFaq = (st, id, faq) => faq.map((f, i) => xpFold(st, `${id}${i}`, f.q, `<p class="ja">${esc(f.a)}</p>`)).join("");
const xpVocab = v => `<ul class="xpV">${v.map(w => `<li><b lang="en">${esc(w.en)}</b><span>${esc(w.ja)}</span></li>`).join("")}</ul>`;
// 正誤の見出し。正解のときは、丸の印と短い一言。丸は、答えた直後の1回だけ小さくふくらんで戻る（st.pop）
const resHead = (ok, label, st) => st.plain ? `<div class="res" tabindex="-1">${esc(TXT.xpTitle)}</div>` : `<div class="res ${ok ? "ok" : "ng"}" tabindex="-1">${ok ? `<i class="maru${st.pop ? " pop" : ""}" aria-hidden="true"></i>` : ""}${label}</div>${ok && st.cheer ? `<span class="cheer">${esc(st.cheer)}</span>` : ""}`;
const xpAud = () => `<p class="small xpAud" role="status" hidden></p>`;
// 1文（押すとその文だけ聞ける）
function xpRow(it, x, sid, o = {}) {
  const s = x.by[sid], w = (o.name ? esc(o.name) : "") + (o.role ? `<span class="xpRole">${esc(o.role)}</span>` : "");
  return `<button class="ln xpLn" data-act="xpLine" data-sid="${esc(sid)}" data-xb="s:${esc(sid)}" disabled>${w ? `<span class="w">${w}</span>` : ""}<span class="en" lang="en">${xpMarked(s.text, o.marks || [])}</span>${s.ja ? `<span class="jl xpJ">${esc(s.ja)}</span>` : ""}</button>`;
}
// 決め手：聞くボタン・短い説明・英文（名前は話し手が替わる所だけ、役割は種類が分かれるときだけ）
function xpKey(it, x, name, key, text, after = "") {
  let prev = "";
  const roles = new Set(key.rows.map(r => r.role)).size > 1;   // 全部「決め手」なら、見出しと同じ言葉を並べない
  const rows = key.rows.map(r => {
    const who = xpName(it, x.by[r.sid].who), show = who !== prev ? who : ""; prev = who;
    return xpRow(it, x, r.sid, { name: show, role: roles ? r.role : "", marks: [{ quote: r.quote, key: true }] });
  }).join("");
  return `<section class="xpK"><div class="xpKh"><h3>${esc(TXT.xpKey)}</h3><span class="gap"></span>${xpBtn(name, TXT.xpPlay, " pri")}${xpBtn(name + "~", TXT.xpSlow)}</div>
    ${text ? `<p class="ja">${esc(text)}</p>` : ""}<div>${rows}</div>${after}</section>`;
}
// 終わりの案内と、分からないとき・誤りの知らせ（欄は1つ）
function xpEnd(dis) {
  const f = fbState();
  return `<p class="small xpFoot">${esc(TXT.xpFoot)}</p>
    ${f.open ? vFbForm(f, FB_KINDS_Q, dis) : `<div class="xpEnd"><button class="btn ghost" data-act="xpUnclear"${dis}>${esc(FB_UNCLEAR)}</button><button class="btn ghost" data-act="report"${dis}>問題の誤りを知らせる</button></div>`}`;
}
function vXpSz1(it, x, st) {
  const ok = st.plain || st.sel === it.answer, mine = ok ? null : x.others[st.sel], dis = isOwner ? "" : " disabled";
  const lb = m => ((it.choices || {})[m] || {}).label_ja || "";
  const lead = ok ? x.ok : mine ? mine.text : "";
  const t = x.table, table = t ? `<div class="xpTw"><table class="xpT"><thead><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  // 自分の答えの理由は上の一言に出してある＝ここでは聞くボタンだけ
  const others = MARKS.filter(m => x.others[m]).map(m => {
    const o = x.others[m], me = o === mine, body = `${o.quote ? `<p class="xpQ" lang="en">“${esc(o.quote)}”</p>` : ""}${me ? "" : `<p class="ja">${esc(o.text)}</p>`}${o.play ? xpBtn("o" + m, o.prev ? TXT.xpFromPrev : TXT.xpFrom) + xpCap("o" + m) : ""}`;
    return { m, html: body && `<div class="xpO"><div class="xpOh"><b>${m}</b><span>${esc(lb(m))}</span>${me ? `<span class="xpMe">${esc(TXT.xpMine)}</span>` : ""}</div>${body}</div>` };
  }).filter(o => o.html);
  return `<div class="sheet${V.xpJa === false ? " noJa" : ""}" data-xp>
    <div class="xpH"><div class="xpHl">${resHead(ok, ok ? "正解" : "不正解", st)}</div>${xpJaTog()}</div>
    <div class="ansl">${ok && !st.plain ? "" : `<span>正解：<b>${esc(it.answer)}</b>　${esc(lb(it.answer))}</span>`}${st.plain ? "" : `<span>あなたの答え：<b>${esc(st.sel || "—")}</b>　${esc(lb(st.sel))}${CONF_JA[st.conf] ? `<span class="nb">（${CONF_JA[st.conf]}）</span>` : ""}</span>`}</div>
    ${lead ? `<p class="xpLead">${esc(lead)}</p>` : ""}
    ${xpAud()}
    ${x.by.q ? xpRow(it, x, "q", { name: "質問" }) : ""}
    ${xpKey(it, x, "k", x.key, lead && ok ? "" : x.key.text, table)}
    <div>${others.length ? xpFold(st, "others", TXT.xpOthers(others.map(o => o.m)), others.map(o => o.html).join("")) : ""}
    ${x.tips ? xpFold(st, "tips", TXT.xpTips, `<p class="ja">${esc(x.tips)}</p>`) : ""}${xpFaq(st, "faq", x.faq)}
    ${x.vocab.length ? xpFold(st, "vocab", TXT.xpVocab, xpVocab(x.vocab)) : ""}</div>
    ${toReadBtn(it, dis)}
    ${xpEnd(dis)}
  </div>`;
}
// 記述＝質問ごとの1枚に、答え・違う文字・決め手・自分で採点までをまとめる
function vXpSz2(it, x, st) {
  const sc = sz2Score(it, st), dis = isOwner ? "" : " disabled", inFlow = (S.flow || []).includes(it.id);
  return `<div class="stack${V.xpJa === false ? " noJa" : ""}" data-xp><div class="who"><b>${esc(it.speaker.name)}</b> のスピーチ${reviewTopic(it)}</div>
    <div class="xpH"><div class="xpHl">${resHead(sc.pt === 6, `${sc.pt} / 6 点`, st)}${sc.pending ? `<span class="sub">自分で採点 あと${sc.pending}</span>` : ""}</div>${xpJaTog()}</div>
    ${xpAud()}
    ${qHead()}
    <div class="qset">${it.questions.map(q => vXpQ(it, x, q, st)).join("")}</div>
    <div class="sheet">
      ${x.vocab.length ? `<div>${xpFold(st, "vocab", TXT.xpVocab, xpVocab(x.vocab))}</div>` : ""}
      ${toReadBtn(it, dis)}
      ${vFlowReg(inFlow, dis)}
      ${xpEnd(dis)}
    </div></div>`;
}
function vXpQ(it, x, q, st) {
  const e = x.q[q.no], r = qResult(it, q, st), self = st.self[q.no], n = q.blanks.length, keys = q.blanks.map((_, k) => q.no + "-" + k);
  const isOk = k => !!(st.grade[keys[k]] || {}).ok, anyNg = keys.some((_, k) => !isOk(k)), wait = !r.pt && self == null, empty = !r.pt && isEmptyQ(q, st);
  const no = k => (n > 1 ? `<span class="num">${"①②"[k]}</span> ` : "");
  const segs = (list, cls) => list.map(s => (s.d ? `<mark class="${cls}">${esc(s.t === " " ? "␣" : s.t)}</mark>` : esc(s.t))).join("");
  const tint = (...a) => { try { return colorDiff(...a); } catch (_) { return null; } };   // 色付けで思わぬ失敗をしても、解説の画面は出す（色が付かないだけ）
  const diff = q.blanks.map((b, k) => (st.paper || isOk(k) ? null : tint(st.inputs[keys[k]], b, q.no === 3)));
  // 枠＝自分の答えを文の中に（合っていない所の違う文字に色）。紙に書いたときは模範解答を入れる
  let at = 0;
  const frame = esc(q.frame).replace(/\([ 　]*[①②][ 　]*\)/g, () => {
    const k = at++, mine = String(st.inputs[keys[k]] || "").trim();
    if (st.paper || st.plain) return `<span class="xpA">${no(k)}${esc(q.blanks[k].answer)}</span>`;
    return `<span class="xpA ${isOk(k) ? "ok" : "ng"}">${no(k)}${diff[k] ? segs(diff[k].mine, "mine") : esc(mine || "—")}</span>`;
  });
  const verdict = st.plain ? "" : empty ? TXT.vdEmpty : self != null ? (r.pt ? "合っていた（2点）" : "違っていた（0点）") : r.pt ? "正解（2点）" : "";
  const model = st.paper || anyNg ? `<div class="model">模範解答：${q.blanks.map((b, k) => `<b>${diff[k] && !diff[k].alt ? segs(diff[k].model, "need") : esc(b.answer)}</b>`).join(" ／ ")}${diff.map(d => (d && d.alt ? `<br>${esc(TXT.xpAlt)}<b>${segs(d.model, "need")}</b>` : "")).join("")}</div>` : "";
  // いくつか打ってから紙に替えた＝打ってあった答えも見せる（文の中の（ ）は模範解答に替わっている・本番の結果と同じ行）
  const typed = st.paper && keys.some(k => String(st.inputs[k] || "").trim()) ? `<div class="model">${esc(TXT.typed)}${keys.map(k => `<b>${esc(String(st.inputs[k] || "").trim() || "—")}</b>`).join(" ／ ")}</div>` : "";
  // 空欄の一言＝合っていない空欄にだけ（紙に書いたときは「違っていた」を押したあと）
  const notes = r.pt ? [] : q.blanks.map((_, k) => (e.blanks[k] && (st.paper ? self === false : !isOk(k)) ? `<p class="ja">${n > 1 ? `${"①②"[k]}：` : ""}${esc(e.blanks[k])}</p>` : "")).filter(Boolean);
  const lead = r.pt ? e.ok : "";
  const selfLocked = !isOwner || st.recorded;
  const sbtn = (v, label) => `<button class="btn${self === v ? " pri" : ""}" data-act="self" data-q="${q.no}" data-v="${v ? 1 : 0}" aria-pressed="${self === v}"${selfLocked ? " disabled" : ""}>${label}</button>`;
  const ask = st.paper ? TXT.vdPaper : r.half ? TXT.vdSame2 : TXT.vdSame;
  return `<div class="qq xpQq"><div class="xpQh"><span class="lab">質問 ${q.no}</span><span class="gap"></span>${verdict ? `<span class="verdict ${r.pt ? "ok" : "ng"}">${verdict}</span>` : ""}</div>
    <div class="q" lang="en">${esc(q.q)}</div>${q.q_ja ? `<div class="jaSub xpJ">${esc(q.q_ja)}</div>` : ""}
    <div class="frame" lang="en">${frame}</div>
    ${wait && !st.paper ? `<div class="verdict ng">${esc(r.half ? TXT.vdHalf : TXT.vdDiff)}${esc(TXT.xpAgain)}</div>` : ""}
    ${model}${typed}${lead ? `<p class="xpLead">${esc(lead)}</p>` : ""}${notes.join("")}
    ${xpKey(it, x, "k" + q.no, e.key, lead ? "" : e.key.text)}
    ${anyNg && !empty ? `<div class="self"><span class="sub">${wait ? vdLines(ask) : "自分で採点："}</span>${sbtn(true, "合っていた")}${sbtn(false, "違っていた")}</div>` : ""}
    ${e.pair || e.tips || e.faq.length ? `<div>${e.pair ? xpFold(st, "pair" + q.no, TXT.xpPair, `${e.pair.quote ? `<p class="xpQ" lang="en">“${esc(e.pair.quote)}”</p>` : ""}${xpBtn("t" + q.no, TXT.xpPairPlay)}${xpCap("t" + q.no)}`) : ""}
    ${e.tips ? xpFold(st, "tips" + q.no, TXT.xpTips, `<p class="ja">${esc(e.tips)}</p>`) : ""}${xpFaq(st, `faq${q.no}-`, e.faq)}</div>` : ""}</div>`;
}
// 解説の中の所を、下のプレイヤーに隠れない位置へ見せる（見えていれば動かさない）
const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
function showXp(sel, block = "nearest") {
  const el = typeof sel === "string" ? document.querySelector(`[data-xp] ${sel}`) : sel, p = document.getElementById("player");
  if (p) setPlh(p.offsetHeight);   // 描き直した直後は、時間の行の分だけ低いままのことがある
  if (el) el.scrollIntoView({ block, behavior: smooth() });
}
// 押した物が、下のバー（「答える」の段が出て伸びる）に隠れたら、隠れた分だけ上へ送る
function seeAbove(el) {
  const p = document.getElementById("player"); if (!el || !p) return;
  setPlh(p.offsetHeight);
  const d = el.getBoundingClientRect().bottom + 10 - p.getBoundingClientRect().top;
  if (d > 0) window.scrollBy({ top: d, behavior: smooth() });
}
// 答えた直後＝正誤の見出しを上に出す（絵や入力欄の下に隠れたままにしない）。読み上げ・キーボードの続きも見出しから
function revealXp() {
  const h = document.querySelector("[data-xp] .res");
  if (!h) return;
  h.focus({ preventScroll: true });
  const box = h.closest(".sheet") || h;
  window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.scrollY - 12), behavior: smooth() });
}
// 自分で採点がのこっている質問のボタンを見せる
function showSelfLeft() {
  const it = curItem(), q = it.type === "sz2-fill" && it.questions.find(z => !qResult(it, z, V.st).pt && V.st.self[z.no] == null);
  const b = q && document.querySelector(`[data-xp] [data-act="self"][data-q="${q.no}"]`);
  if (b) showXp(b.closest(".self"), "center");
}
const vFlowReg = (inFlow, dis) => `<div class="notice"><b>流し聞きに登録しますか</b><br><span class="sub">英文で意味を確かめたスピーチだけを、あとで流し聞きできます。</span><br>
      <button class="btn sm${inFlow ? " pri" : ""}" data-act="flowReg" style="margin-top:8px"${dis}>${inFlow ? "登録しました" : "登録する"}</button></div>`;

// 質問の見出し。「質問を聞く」はここ（答える前もあとも同じ場所）
const qHead = () => `<div class="row qhd"><h2>質問</h2><span class="gap"></span><button class="btn sm" data-act="playQ">${playIcon()}質問を聞く</button></div>`;
// 記述
function vSz2(it, st) {
  const inPractice = V.name === "q", hasJa = hasPracticeJa(it);
  const dis = isOwner ? "" : " disabled";
  const x = inPractice && st.done ? explainOf(it) : null;
  if (x) return vXpSz2(it, x, st);
  let out = `<div class="stack"><div class="who"><b>${esc(it.speaker.name)}</b> のスピーチ${reviewTopic(it)}</div>
    ${!st.done ? `<p class="sub" style="margin:0">本番は「質問を1回 → スピーチを2回」。「質問を聞く」で質問、下の ▶ でスピーチを聞きます。</p>` : ""}
    ${!st.done ? `<label class="paper"><input type="checkbox" data-act="paper" ${st.paper ? "checked" : ""}${dis}>紙に書いて、あとで模範解答を見て自分で採点する</label>` : ""}
    ${inPractice && !st.done ? (hasJa ? jaTog("toggleJa", st.showJa) : JA_UPDATE_NOTE) : ""}
    ${qHead()}
    <div class="qset">${it.questions.map(q => vQBlock(it, q, st, inPractice && hasJa && !!st.showJa)).join("")}</div>`;
  if (st.done) out += vExplainSz2(it, st);
  return out + `</div>`;
}
function frameHtml(q, st, qi, last) {   // last＝いちばん後ろの質問か（キーボードの右下のボタンを「完了」にする）
  let k = 0;
  // 空欄の記号のまわりの空白＝半角・全角スペースだけ（問題を検査する道具と同じ定義・\s は使わない）
  return esc(q.frame).replace(/\([ 　]*[①②][ 　]*\)/g, () => {
    const key = qi + "-" + k, b = q.blanks[k]; k++;
    const res = st.grade && st.grade[key];
    const wide = q.no === 3 ? " wide" : "";
    if (st.paper && !st.done) return `<span class="num">（　${k === 1 ? "①" : "②"}　）</span>`;
    if ((st.paper || st.plain) && st.done) return `<span class="num">（ <b>${esc(b.answer)}</b> ）</span>`;
    return `<input class="${wide}${res ? (res.ok ? " ok" : " ng") : ""}" data-in="${key}" value="${esc(st.inputs[key] || "")}" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="${last && k === q.blanks.length ? "done" : "next"}" ${st.done || !isOwner ? "readonly" : ""} aria-label="質問${q.no}の空欄${k}">`;
  });
}
function vQBlock(it, q, st, showJa = false) {
  const qi = q.no;
  let tail = "";
  if (st.done && !st.plain) {
    const r = qResult(it, q, st);
    const keys = q.blanks.map((_, k) => qi + "-" + k);
    const anyNg = keys.some(k => !(st.grade[k] || {}).ok);
    const selfLocked = !isOwner || (V.name === "examEnd" && V.saved) || (V.name === "q" && st.recorded), empty = !r.pt && isEmptyQ(q, st);
    tail = `<div class="verdict ${r.pt ? "ok" : "ng"}">${empty ? esc(TXT.vdEmpty) : st.self[qi] != null ? (r.pt ? "合っていた（2点）" : "違っていた（0点）") : r.pt ? "正解（2点）" : vdLines(r.half ? TXT.vdHalf + TXT.vdSame2 : st.paper ? TXT.vdPaper : TXT.vdDiff + TXT.vdSame)}</div>`;
    // 紙に書いたときも「模範解答：」の行を出す＝文の中の（ ）が模範解答だと分かるように
    tail += `<div class="model">模範解答：${q.blanks.map(b => `<b>${esc(b.answer)}</b>`).join(" ／ ")}${keys.map(k => st.grade[k] && st.grade[k].near ? `<br>綴りが近い：<b>${esc(st.inputs[k])}</b>（ここが違う）` : "").join("")}</div>`;
    // いくつか打ってから「紙に書いた」を選んだ＝打ってあった答えも見せる（文の中の（ ）は模範解答に替わっていて、見くらべられないため）
    if (st.paper && keys.some(k => st.inputs[k])) tail += `<div class="model">${esc(TXT.typed)}${keys.map(k => `<b>${esc(String(st.inputs[k] || "").trim() || "—")}</b>`).join(" ／ ")}</div>`;
    if (anyNg && !empty) tail += `<div class="self"><span class="sub">自分で採点：</span><button class="btn sm${st.self[qi] === true ? " pri" : ""}" data-act="self" data-q="${qi}" data-v="1" aria-pressed="${st.self[qi] === true}"${selfLocked ? " disabled" : ""}>合っていた</button><button class="btn sm${st.self[qi] === false ? " pri" : ""}" data-act="self" data-q="${qi}" data-v="0" aria-pressed="${st.self[qi] === false}"${selfLocked ? " disabled" : ""}>違っていた</button></div>`;
  }
  return `<div class="qq"><div class="lab">質問 ${q.no}</div><div class="q">${esc(q.q)}</div>${showJa && q.q_ja ? `<div class="jaSub">${esc(q.q_ja)}</div>` : ""}<div class="frame">${frameHtml(q, st, qi, q === it.questions[it.questions.length - 1])}</div>${showJa && q.frame_ja ? `<div class="jaSub">${esc(q.frame_ja)}</div>` : ""}${tail}</div>`;
}
function vExplainSz2(it, st) {
  const sc = sz2Score(it, st);
  const inFlow = (S.flow || []).includes(it.id);
  const dis = isOwner ? "" : " disabled", inPractice = V.name === "q", hasFull = hasFullJa(it);
  return `<div class="sheet">
    <div class="xpH"><div class="xpHl">${resHead(sc.pt === 6, `${sc.pt} / 6 点`, st)}${sc.pending ? `<span class="sub">自分で採点 あと${sc.pending}</span>` : ""}</div></div>
    <div class="lab">英文</div>
    ${lineRows(it).map((s, k) => `<button class="ln" data-act="line" data-part="speech" data-k="${k}">${esc(s.text)}</button>`).join("")}
    ${inPractice ? (hasFull ? jaTog("toggleFullJa", st.showFullJa) : (hasPracticeJa(it) ? JA_UPDATE_NOTE : "")) : ""}
    ${inPractice && hasFull && st.showFullJa ? `<div class="jaBox"><p class="ja" style="margin:0">${esc(it.speech_ja || "")}</p></div>` : ""}
    <div class="lab">解説</div><p class="ja" style="margin:0">${esc(it.explanation_ja)}</p>
    ${inPractice ? toReadBtn(it, dis) : ""}
    ${vFlowReg(inFlow, dis)}
    ${vReport(it, st, dis)}
  </div>`;
}

// 採点（大文字小文字・末尾の記号・短縮形を同じに扱う）
// ふつうの入れ物だと、生徒が書いた constructor などの語で仕組みの部品が返る＝中身だけの入れ物にする
const CONTR = Object.assign(Object.create(null), { "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not",
  "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not", "couldn't": "could not", "wouldn't": "would not",
  "shouldn't": "should not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not", "i'm": "i am",
  "they're": "they are", "we're": "we are", "you're": "you are", "i'll": "i will", "we'll": "we will",
  "they'll": "they will", "she'll": "she will", "he'll": "he will", "i've": "i have", "we've": "we have", "they've": "they have",
  "you'll": "you will", "it'll": "it will", "you've": "you have", "let's": "let us", "needn't": "need not" });
const CONTR2 = { "'s": ["is", "has"], "'d": ["would", "had"] };
const S_WORDS = new Set(["he", "she", "it", "that", "there", "here", "what", "who", "where", "when", "how"]);
const D_WORDS = new Set(["i", "you", "he", "she", "we", "they", "it", "that"]);
function tidy(s) {   // 小文字・全角半角・引用符・空白をそろえ、前後の記号を外す
  const t = String(s || "").normalize("NFKC").toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
  return t.replace(/^[("'「『【［\[〈《]+|[.,!?;:)"'。、」』】］\]〉》・…]+$/g, "").trim();
}
function normBase(s) { return tidy(s).split(" ").map(w => CONTR[w] || w).join(" "); }
function norms(s) {
  let outs = [""];
  for (const w of normBase(s).split(" ")) {
    const m = /^([a-z]+)('s|'d)$/.exec(w);
    const alts = m && (m[2] === "'s" ? S_WORDS : D_WORDS).has(m[1]) ? CONTR2[m[2]].map(x => m[1] + " " + x) : [w];
    const next = [];
    for (const o of outs) for (const a of alts) next.push(o ? o + " " + a : a);
    outs = next.slice(0, 8);
  }
  return outs;
}
const norm = s => norms(s)[0];
function lev(a, b) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
function nearMiss(x, a) {
  const xs = x.split(" "), as = a.split(" ");
  if (xs.length !== as.length) return false;
  const diff = xs.map((w, i) => [w, as[i]]).filter(([w, v]) => w !== v);
  if (diff.length !== 1) return false;
  const [w, v] = diff[0];
  return v.length >= 4 && lev(w, v) <= (v.length >= 8 ? 2 : 1);
}
function gradeBlank(input, blank, isQ3) {
  const raw = String(input || "").trim();
  if (!raw) return { ok: false };
  const acc = [...new Set([blank.answer, ...(blank.accept || []), ...(blank.quiet || [])].filter(Boolean).flatMap(norms))];   // quiet＝正解にするが、習わない語なので「これも正解」の見本（colorDiff）には出さない別解
  let xs = norms(raw);
  if (isQ3) xs = [...xs, ...xs.filter(x => /^because,? /.test(x)).map(x => x.replace(/^because,? /, ""))];
  xs = xs.filter(Boolean);
  if (xs.some(x => acc.includes(x))) return { ok: true };
  return { ok: false, near: xs.some(x => acc.some(a => nearMiss(x, a))) };
}
function gradeSz2(it, st) {
  st.grade = {};
  for (const q of it.questions) q.blanks.forEach((b, k) => { const key = q.no + "-" + k; st.grade[key] = gradeBlank(st.inputs[key], b, q.no === 3); });   // 紙に書いたときも、画面に書いて合っている質問は正解のまま（空なら ok: false＝自分で採点・12/26 検証A 中1）
  // 順番を問わない質問（any_order・「AとB」と物を2つ並べるだけ）＝①と②を逆に書いて、両方とも合うときだけ正解にする（同じ語を2回書いた答えは通らない）
  for (const q of it.questions) {
    if (!q.any_order || q.blanks.length !== 2) continue;
    const sw = [0, 1].map(k => gradeBlank(st.inputs[q.no + "-" + k], q.blanks[1 - k], q.no === 3));
    if (sw.every(x => x.ok)) sw.forEach((x, k) => { st.grade[q.no + "-" + k] = x; });
  }
}
// 空のままの質問（空白だけも）＝自分で採点を聞かずに、「違っていた」を押したときと同じ印（0点）を付ける。紙に書くとき・片方だけ書いてあるときは、本人に聞く
const isEmptyQ = (q, st) => !st.paper && !st.plain && q.blanks.every((_, k) => !String((st.inputs || {})[q.no + "-" + k] || "").trim());
function markEmpty(it, st) {
  st.self = cloneObj(st.self || {});
  for (const q of it.questions) if (st.self[q.no] == null && isEmptyQ(q, st)) st.self[q.no] = false;
}
// 本番の形だけ：空のままで、まだどうするか決めていない質問。1つでもあれば、点と模範解答を出す前に1回だけ聞く（vExamAsk）。
// 画面の旗ではなく答えの中身から見る＝聞いている間に閉じても、開き直せばまた聞く。ふだんの練習は、何も書いていないと答えるボタンが押せないので聞かない
function emptyLeft(E) {
  const it = ITEMS[E.e.sz2], st = E.st[it.id];
  return E.saved ? [] : it.questions.filter(q => st.self[q.no] == null && isEmptyQ(q, st));
}
function qResult(it, q, st) {
  const oks = q.blanks.map((_, k) => !!(st.grade[q.no + "-" + k] || {}).ok);
  const all = oks.every(Boolean);
  const half = q.blanks.length === 2 && oks.some(Boolean) && !all;
  if (st.self[q.no] != null) return { pt: st.self[q.no] ? 2 : 0, half: half && !st.self[q.no] };
  return { pt: all ? 2 : 0, half };
}
// ----- 違う文字に色（記述・解説のある問題）。答えの分類（綴り・語形・聞き違い）は言わない＝違う所を見せるだけ -----
// 比べ先＝模範解答がいつも先。模範解答とは遠く、別解（accept）のどれかに近いときだけ、その別解と比べる。どれとも遠ければ色を付けない。
// 語ごとに並べ、似た語どうし（nearWord）だけ文字まで色を付ける。似ていない語は語まるごと（his と her の h だけ同じ、のような偶然に色を付けない）
function lcsMask(a, b) {   // 最長共通部分列に入る文字の印（a の側・b の側）と、その長さ
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ma = new Array(n).fill(false), mb = new Array(m).fill(false);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { ma[i] = mb[j] = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { ma, mb, len: L[0][0] };
}
// 似た語か。短い語（4字まで）は1字違いまで＝tea と site・had と made に色を付けない。2字までの語は比べない。
// 5字以上は、共通の文字が3分の2以上、または頭の4字以上（短いほうが丸ごと頭に入るときは3字以上）が同じで半分以上が共通（cloth と clothing）
function nearWord(a, b) {
  const max = Math.max(a.length, b.length), min = Math.min(a.length, b.length);
  if (max <= 2) return false;
  const len = lcsMask(a, b).len;
  if (max <= 4) return len >= max - 1;
  if (len * 3 >= max * 2) return true;
  let h = 0; while (h < min && a[h] === b[h]) h++;
  return len * 2 >= max && (h >= 4 || (h === min && h >= 3));
}
function answerWords(s, isQ3) {   // [{ raw 書いたまま, w 比べる形 }]。短縮形は採点と同じく開いて比べる・枠にある because は比べない
  const out = [];
  String(s || "").normalize("NFKC").trim().split(/\s+/).forEach((raw, at) => {
    const t = tidy(raw);
    if (!raw) return;
    if (!t || (isQ3 && at === 0 && t === "because")) out.push({ raw, w: "", at });
    else for (const w of (CONTR[t] || t).split(" ")) out.push({ raw, w, at });
  });
  return out;
}
function pairDiff(input, model, isQ3) {
  const A = answerWords(input, isQ3), B = answerWords(model, false), a = A.filter(x => x.w), b = B.filter(x => x.w);
  if (!a.length || !b.length) return null;
  const sc = (x, y) => (x.w === y.w ? 3 : nearWord(x.w, y.w) ? 2 : 0), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const s = sc(a[i], b[j]); L[i][j] = Math.max(L[i + 1][j], L[i][j + 1], s ? L[i + 1][j + 1] + s : 0); }
  let hit = 0;
  for (let i = 0, j = 0; i < n && j < m;) {
    const s = sc(a[i], b[j]);
    if (s && L[i][j] === L[i + 1][j + 1] + s) { hit++; a[i].pair = b[j].w; b[j].pair = a[i].w; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  if (hit * 2 < Math.max(n, m)) return null;   // 語の半分も合わない＝近くない
  const segs = X => {   // [{ t 文字, d 色を付ける }]
    const out = [], put = (t, d) => { const last = out[out.length - 1]; if (last && last.d === d) last.t += t; else out.push({ t, d }); };
    for (let k = 0; k < X.length; k++) {
      if (k && X[k].at === X[k - 1].at) continue;   // 開いた短縮形は、元の1語として1回だけ
      if (out.length) put(" ", false);
      const parts = X.filter(x => x.at === X[k].at), x = X[k];
      if (parts.every(p => !p.w || p.pair === p.w)) put(x.raw, false);
      else if (parts.length > 1 || x.pair === undefined) put(x.raw, true);
      else {
        const show = x.raw.length === x.w.length ? x.raw : x.w, mask = lcsMask(x.w, x.pair).ma;
        for (let c = 0; c < show.length; c++) put(show[c], !mask[c]);
      }
    }
    return out;
  };
  return { mine: segs(A), model: segs(B), rank: L[0][0] / Math.max(n, m) };
}
// 返り値＝null（色なし）か { mine 自分の答え, model 比べ先, alt 比べ先が別解のときその語（模範解答なら ""） }
function colorDiff(input, blank, isQ3) {
  if (!tidy(input)) return null;
  const main = pairDiff(input, blank.answer, isQ3);
  if (main) return { mine: main.mine, model: main.model, alt: "" };
  let best = null;
  for (const c of blank.accept || []) {
    const d = isNonEmptyStr(c) ? pairDiff(input, c, isQ3) : null;
    if (d && (!best || d.rank > best.rank + 1e-9)) best = { mine: d.mine, model: d.model, alt: c, rank: d.rank };
  }
  return best && { mine: best.mine, model: best.model, alt: best.alt };
}
const hasSz2Input = st => Object.values((st && st.inputs) || {}).some(v => String(v || "").trim());
function sz2Score(it, st) {
  let pt = 0, pending = 0;
  for (const q of it.questions) {
    const r = qResult(it, q, st); pt += r.pt;
    if (!r.pt && st.self[q.no] == null) pending++;
  }
  return { pt, pending };
}

// ----- 下のプレイヤー -----
// 問題：答える前＝「答える」の段と、頭から聞くボタン・▶・時間と速さの段（対話＝「最初から再生」／質問のあるスピーチ＝「質問から」と「スピーチから」。本番で流れる順）。−5秒 は、長く流す流し聞きだけ／答えたあと＝▶・時間・速さ・次へ の1段だけ（解説を読む所を広くする）。
// 波の飾りは、本番と流し聞きだけ。「質問を聞く」は、質問の見出しの横（qHead）
function vPlayer() {
  const wave = `<div class="wave" aria-hidden="true">${"<i></i>".repeat(14)}</div>`;
  if (V.name === "exam") {
    return `<div class="player" id="player"><div class="in">${wave}<div class="ctl">
      <button class="btn sm" data-act="examQuit">やめる</button>
      <button class="play" data-act="examPause" aria-label="一時停止">${V.paused ? playIcon() : pauseIcon()}</button>
      <span class="chip num" style="display:grid;place-items:center" aria-label="速さ（本番の途中では変えない）">${fmtRate(V.rate || curRate())}倍</span></div>
      <div class="time" id="ptime"></div></div></div>`;
  }
  const rateChip = `<button class="chip num" data-act="rate" aria-expanded="${rateOpen}" aria-label="再生の速さ">${fmtRate(curRate())}倍</button>`;
  const rateBox = rateOpen ? `<div class="ratebox">${vRatePanel()}</div>` : "", time = `<div class="time" id="ptime"></div>`;
  const loopBtn = `<button class="play" data-act="play" aria-label="再生・一時停止">${V.paused ? playIcon() : pauseIcon()}</button>`;
  if (V.name === "flowPlay") {
    return `<div class="player" id="player"><div class="in">${rateBox}${wave}<div class="ctl"><div class="row" style="gap:8px"><button class="chip" data-act="back5">−5秒</button><button class="chip" data-act="flowNext">次へ</button></div>
      ${loopBtn}${rateChip}</div>${time}</div></div>`;
  }
  if (V.name === "shadow") {   // ④は止まらずに通す＝「この文をもう一度」は出さない
    return `<div class="player low" id="player"><div class="in">${rateBox}<div class="bar3"><div class="l">${V.mode === "shadow" ? "" : `<button class="chip" data-act="shadowAgain">この文を<wbr>もう一度</button>`}</div>${loopBtn}<div class="r">${time}${rateChip}</div></div></div></div>`;
  }
  const it = curItem(), st = V.st, play = `<button class="play" data-act="play" aria-label="再生">${playIcon()}</button>`;
  if (V.review || st.done) {
    const [act, label] = V.review ? ["endBack", reviewBack()] : ["next", V.i + 1 < V.ids.length ? "次へ" : "結果を見る"];
    return `<div class="player low" id="player"><div class="in">${rateBox}<div class="bar1">${play}${time}${rateChip}<button class="btn pri" data-act="${act}">${esc(label)}</button></div></div></div>`;
  }
  // 答えを送るボタン＝横に「答える」の見出し。対話は絵を選んだら出る・記述は1つ書いてから押せる（紙に書くときは押せる）
  const talk = it.type === "sz1-pick", paper = !talk && st.paper, off = !isOwner || st.submitting || (!talk && !paper && !hasSz2Input(st)) ? " disabled" : "";
  const decide = talk && !st.sel ? "" : `<div class="decide"><span class="dhead">${paper ? "答えを見る" : "答える"}：<br>自信は？</span><button class="btn" data-act="answer" data-c="maybe"${off}>たぶん</button><button class="btn sure" data-act="answer" data-c="sure"${off}>自信あり</button></div>`;
  const left = talk ? `<button class="chip top" data-act="fromTop" aria-label="最初から再生">最初から<br>再生</button>`
    : `<button class="chip top" data-act="playQ" aria-label="質問を最初から再生">質問<br>から</button><button class="chip top" data-act="fromTop" aria-label="スピーチを最初から再生">スピーチ<br>から</button>`;
  return `<div class="player" id="player"><div class="in">${rateBox}${decide}<div class="bar3 ${talk ? "solo" : "duo"}"><div class="l">${left}</div>${play}<div class="r">${time}${rateChip}</div></div></div></div>`;
}
const playIcon = () => `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>`;
const pauseIcon = () => `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;
function paintPlayer() {
  const p = document.getElementById("player"); if (!p) return;
  const playing = !au.paused && !au.ended;
  p.classList.toggle("playing", playing);
  paintXp();
  const b = p.querySelector('[data-act="play"]');
  if (b) b.innerHTML = (isLoopView() ? !V.paused : playing) ? pauseIcon() : playIcon();
  const t = document.getElementById("ptime");
  const mine = (V.name === "q" ? !!V.st.on : V.name === "flowPlay") && curFile && Object.values(curItem().audio || {}).some(a => a.file === curFile);
  p.querySelectorAll(".duo .top").forEach(e => e.classList.toggle("on", !!mine && (curFile === mainFile(curItem()) || au.ended) === (e.dataset.act === "fromTop")));   // ▶ で鳴るほうの縁に色＝いま聞いているほう。質問が終わったら、次に鳴るスピーチへ移す
  if (!t) return;
  if (V.name === "exam") { t.textContent = V.finished ? TXT.examNotYet : V.cue || ""; t.classList.toggle("fin", !!V.finished); }
  else if (V.name === "flowPlay") t.textContent = `${V.i + 1} / ${V.ids.length}　` + (mine ? fmt(au.currentTime) + " / " + fmt(au.duration) : "");
  else if (V.name === "shadow") t.textContent = V.sents ? `文 ${Math.min(V.k + 1, V.sents.length)}\u00a0/\u00a0${V.sents.length}` : "";
  else t.textContent = mine ? fmt(au.currentTime) + "\u00a0/ " + fmt(au.duration) : "";   // 幅がせまいときは「/」のあとで折り返す
}

// ----- 解いたあとの結果 -----
// 先に「おわり」の区切り（正解数・題名・○×）→「今日はここまで」と、任意の次の一手を1つ（間違い・たぶんの1問を英文で確かめる）。
// 誘いの文で「残っています」と言わない。時間は「今回の時間」でなく、ホームと同じ「今日の練習」を出す
function vEnd() {
  const r = V.results.filter(x => ITEMS[x.id]), ok = r.filter(x => x.ok).length;
  const from = V.from; V.from = null;   // 輪が動くのは、この画面に入ったときの1回だけ（描き直しでは動かさない）
  const nextX = r.find(x => !x.ok) || r.find(x => x.conf === "maybe");
  const isToday = V.mode === "today", more = !nextX && todayLeft() > 0 && (isToday || S.today.done.length > 0);   // more＝「1問だけ」や苦手の箱で始めていて、今日の3問がまだある
  const boxX = r.length && !nextX && !more ? boxIds().find(id => isDue(id) && !r.some(x => x.id === id)) : "";   // 全部「自信あり」で正解＝日の来た苦手があれば1問
  // 正解したのに箱に残る問題には、次に出る日を添える。保存された記録（この回に解いた1件）から読む
  const boxNote = x => {
    const a = S.rec[x.id], h = a && a.hist[a.hist.length - 1];
    if (!x.ok || !h || h.t < (V.t0 || 0)) return "";
    return h.out ? "・" + TXT.endOut : a.box ? "・" + TXT.endDue(mdOf(a.box.due)) : "";
  };
  const need = goalSec() - todaySec(), near = !goalHidden() && need > 0 && need <= 240;   // めやすまであと4分以内
  // 記述の部分点（1〜5点）は「△」＝不正解の「×」と分ける。正解の数（○）の数え方は変えない
  const half = x => !x.ok && x.pt > 0;
  const mark = x => x.ok ? "○" : half(x) ? "△" : "×";
  const mkCls = x => x.ok ? "ok" : half(x) ? "half" : "ng";
  const detail = x => (x.pt != null ? `${x.pt}/6点` : x.ok ? "正解" : "不正解") + (x.conf === "maybe" ? "・たぶん" : "") + boxNote(x);
  return `<div class="stack">
    ${isToday ? "" : `<div class="lab">${esc(V.label || "")}</div>`}
    <h1>${isToday && !todayLeft() ? "今日の3問おわり" : "おわり"}</h1>
    <p class="sub" style="margin:0">${r.length}問中 <b class="num" style="color:var(--t);font-size:20px">${ok}</b>問 正解${isToday && r.length < 3 ? "（今回解いた分）" : ""}</p>
    ${vToday(from)}
    ${V.ask ? `<div class="card stack ask"><b>${twoLines(TXT.goalAsk(V.ask.n, V.ask.next))}</b><span class="sub">${esc(TXT.goalWhat(V.ask.next, goalWork(V.ask.next)))}</span>
      <div class="two"><button class="btn" data-act="goalUp"${isOwner ? "" : " disabled"}>${esc(TXT.goalUp(V.ask.next))}</button><button class="btn" data-act="goalKeep"${isOwner ? "" : " disabled"}>${esc(TXT.goalKeep(V.ask.min))}</button></div></div>` : ""}
    <div class="textlist">${r.map(x => { const row = `<span class="rt"><span class="mk ${mkCls(x)}">${mark(x)}</span>${titleHtml(x.id)}</span>`; return x.st ? `<button class="r rbtn" data-act="again" data-i="${V.results.indexOf(x)}">${row}<span class="sub">${esc(detail(x))}　›</span></button>` : `<div class="r">${row}<span class="sub">${esc(detail(x))}</span></div>`; }).join("")}</div>
    ${nextX || more || boxX ? `<div class="card stack endNext"><span class="sub">${esc(more ? TXT.endRest : near ? TXT.goalNear(goalMin()) : TXT.endMore)}</span><b>${nextX ? titleHtml(nextX.id) : esc(more ? TXT.restTitle : titleOf(boxX))}</b>
      ${nextX ? `<button class="btn big" data-act="toRead" data-id="${esc(nextX.id)}">英文と和訳で確かめる</button>` : more ? `<button class="btn big" data-act="today"${isOwner ? "" : " disabled"}>つづける</button>` : `<button class="btn big" data-act="boxOne" data-id="${esc(boxX)}"${isOwner ? "" : " disabled"}>${esc(TXT.endBox)}</button>`}</div>` : ""}
    ${V.save ? vUnsaved() : ""}
    <button class="btn pri big" data-act="home">今日はここまで</button>
  </div>`;
}

// ---------- 本番モード（和訳は一切なし） ----------
function vExamIntro() {
  const e = PACK.exams.find(x => x.no === V.no);
  const dis = isOwner ? "" : " disabled";
  return `<div class="stack">
    <div class="row"><button class="btn sm" data-act="back">← 戻る</button></div>
    <div class="hd"><div class="lab">本番の形 No.${e.no}</div><h1>本番の形で通す</h1><p class="sub">対話 4問＋スピーチ 1話（質問3つ）。聞き終わるまで約7分（1.0倍のとき）で、そのあと答え合わせです。一時停止はできます（聞き直しはできません）。途中で閉じると、はじめからになります。</p></div>
    <div class="opts">${vMore("rate", `<p class="small examRateTxt" style="margin:0">${esc(TXT.examRate(fmtRate(curRate())))}</p>${vRatePanel()}`, `再生の速さ <b class="rateLbl nums">${fmtRate(curRate())}倍</b>`)}
    <label class="paper"><input type="checkbox" data-act="paper" ${S.settings.paper ? "checked" : ""}${dis}>スピーチは紙に書いて、あとで自分で採点する</label></div>
    <button class="btn pri big" data-act="examStart"${dis}>はじめる</button>
    ${vMore("how", `<p class="ja">(1) 対話を聞いて絵を選ぶ 4問：対話と質問を<b>2回</b>ずつ。答える時間は約6秒。<br>(2) スピーチ 1話（質問3つ）：質問を1回読んだあと、スピーチを<b>2回</b>。答える時間は約20秒。</p>`)}
  </div>`;
}
function vExam() {
  const E = V;
  if (E.part === 1) {
    const it = ITEMS[E.e.sz1[E.k]];
    return `<div class="stack"><div class="qhead"><span class="pos">(1) ${"ABCD"[E.k]}</span><span class="sub">本番の形 No.${E.e.no}</span><span class="gap"></span></div>
      <div class="cue">${esc(E.cue || "")}</div>${speakersLine(it)}${vFigure(it, E.st[it.id], !isOwner)}</div>`;
  }
  const it = ITEMS[E.e.sz2];
  return `<div class="stack"><div class="qhead"><span class="pos">(2)</span><span class="sub">本番の形 No.${E.e.no}</span><span class="gap"></span></div>
    <div class="cue">${esc(E.cue || "")}</div><div class="who"><b>${esc(it.speaker.name)}</b> のスピーチ</div>
    <div class="qset">${it.questions.map(q => `<div class="qq"><div class="lab">質問 ${q.no}</div><div class="q">${esc(q.q)}</div><div class="frame">${frameHtml(q, E.st[it.id], q.no, q === it.questions[it.questions.length - 1])}</div></div>`).join("")}</div>
    ${E.finished ? `<button class="btn pri big" data-act="examGrade"${isOwner ? "" : " disabled"}>答え合わせ</button>` : ""}</div>`;
}
let examTok = 0;
async function wait(sec) {
  const tok = examTok; let left = sec * 1000;
  while (left > 0) {
    await new Promise(r => setTimeout(r, 100));
    if (tok !== examTok) throw new Error("stop");
    if (!V.paused) left -= 100;
  }
}
async function examPlay(file) {
  const tok = examTok, was = V.cue;
  for (;;) {
    const ok = await playFile(file);
    if (tok !== examTok) throw new Error("stop");
    if (ok) return;
    V.paused = true; V.retry = true;
    cue("音が出ませんでした。▶ で続けます");
    mountPlayer(vPlayer()); paintPlayer();
    while (V.paused) { await new Promise(r => setTimeout(r, 100)); if (tok !== examTok) throw new Error("stop"); }
    V.retry = false;
    cue(was);
  }
}
function cue(s, b) { V.cue = s; if (b) beep(); const c = document.querySelector(".cue"); if (c) c.textContent = s; paintPlayer(); }
async function runExam() {
  const E = V, tok = ++examTok;
  try {
    E.part = 1; render();
    cue("対話と質問は2回くり返します", false); await wait(3);
    for (E.k = 0; E.k < 4; E.k++) {
      const it = ITEMS[E.e.sz1[E.k]];
      render();
      cue(`${"ABCD"[E.k]}　1回目`, true); await wait(1.6);
      cue(`${"ABCD"[E.k]}　1回目`); await examPlay(it.audio.main.file);
      await wait(2.1);
      cue(`${"ABCD"[E.k]}　2回目`, true); await wait(2.1);
      await examPlay(it.audio.main.file);
      cue("答える時間"); await wait(6.1);
    }
    const it = ITEMS[E.e.sz2];
    E.part = 2; render();
    cue("質問を読みます（質問1〜3）", true); await wait(1.6);
    await examPlay(it.audio.q.file); await wait(4.1);
    cue("スピーチ　1回目", true); await wait(1.6);
    await examPlay(it.audio.speech.file);
    cue("（2回目まで約20秒）"); await wait(20.1);
    cue("スピーチ　2回目", true); await wait(1.6);
    await examPlay(it.audio.speech.file);
    cue("答える時間（約20秒）"); await wait(20.2);
    cue("終わり"); E.finished = true; render();
  } catch (e) { if (String(e.message) !== "stop") toast(TXT.stopped); }
  if (tok === examTok) keepAwake(false);
}
// 本番の対話4問の加算は、DB の中の「この試行は記録済み」の鍵（ansDone の exam-sz1-<採点の番号>）で1回だけ。
// 画面側の sz1Recorded の印だけに頼らない（保存の失敗・離脱の保存の重なりでも二重にしない）
const examSz1Key = id => (id ? "exam-sz1-" + id : "");
function recordExamSz1Into(s, res, id) {
  if (!Array.isArray(res)) return;
  const key = examSz1Key(id);
  if (key && hasAnsDone(s, key)) return;
  for (const x of res) addRecordTo(s, x.id, x.ok, "exam", "exam");
  if (key) markAnsDoneInto(s, key);
}
async function examGrade() {
  if (!isOwner || V.name !== "exam" || V.grading) return;
  const E = V, res = [];
  E.grading = true;
  // 押した時点の解答で採点・表示・途中保存をそろえる：入力欄は押せなくし（日本語入力の確定とぶつからないよう戻さない）、解答は複製して固定する
  document.querySelectorAll("[data-in]").forEach(i => { i.disabled = true; });
  { const s2 = E.st[E.e.sz2]; if (s2) s2.inputs = cloneObj(s2.inputs || {}); }
  try {
    let p1 = 0;
    for (const id of E.e.sz1) {
      const it = ITEMS[id], st = E.st[id], ok = st.sel === it.answer;
      if (ok) p1 += 2;
      st.done = true;
      res.push({ id, ok });
    }
    const it2 = ITEMS[E.e.sz2], st2 = E.st[it2.id];
    st2.done = true; gradeSz2(it2, st2);   // 空のままの質問は、ここでは0点にしない（結果の画面が先に聞く）。聞いている間に離れても消えないように、途中として残しておく
    const sc = sz2Score(it2, st2);
    const rateVal = isNum(E.rate) && E.rate > 0 ? clampRate(E.rate) : null;
    const examView = { name: "examEnd", e: E.e, st: E.st, p1, res, saved: false, sz1Recorded: false, rate: rateVal, ansId: fbRid(), draftT: draftStamp() };
    if (!sc.pending) {
      const tx = await commitState(s => { saveExamInto(s, examView, false); });
      if (tx.ok && !tx.aborted) { examView.sz1Recorded = true; examView.saved = true; }
    } else {
      const tx = await commitState(s => { putExamDraft(s, examView); });
      if (tx.ok && !tx.aborted) examView.sz1Recorded = examView.kept = true;
    }
    go(examView);
  } finally {
    E.grading = false;
  }
}
// 書いていない質問があるまま答え合わせを押した＝点と模範解答を出す前に、1回だけ聞く。押し間違えないように、大きいボタンを離して縦に並べる
function vExamAsk(E, qs) {
  const all = qs.length === ITEMS[E.e.sz2].questions.length;
  const btn = (act, main, sub) => `<button class="btn big" data-act="${act}"${isOwner ? "" : " disabled"}><b>${esc(main)}</b><span class="sub">${esc(sub)}</span></button>`;
  return `<div class="stack askEmpty">
    <div class="lab">本番の形 No.${E.e.no} の答え合わせ</div>
    <h1>${esc(TXT.askEmpty(qs.length))}</h1>
    ${all ? "" : `<p class="sub">${qs.map(q => "質問 " + q.no).join("・")}</p>`}
    ${btn("examPaper", TXT.askPaper, TXT.askPaperSub)}
    ${btn("examAsIs", TXT.askAsIs, TXT.askAsIsSub)}
  </div>`;
}
// 上の2つの答え。paper＝この回だけ「紙に書く」と同じ（設定は変えない）・そうでなければ、書いていない質問を0点にして進む
async function answerEmpty(paper) {
  if (!isOwner) { toast(roMsg(), 3500); return; }
  const E = V; if (E.name !== "examEnd" || !emptyLeft(E).length) return;
  const it = ITEMS[E.e.sz2], st = E.st[it.id];
  if (paper) { st.paper = true; gradeSz2(it, st); } else markEmpty(it, st);
  if (sz2Score(it, st).pending) await draftSave(); else await saveExam(E);
  if (V === E) go(E);
}
function vExamEnd() {
  const E = V, it2 = ITEMS[E.e.sz2], st2 = E.st[it2.id], ask = emptyLeft(E);
  if (ask.length) return vExamAsk(E, ask);
  const sc = sz2Score(it2, st2), total = E.p1 + sc.pt, left = E.saved ? 0 : sc.pending;   // 記録が済んでいれば（ほかのタブで済んだときも）、のこりは数えない＝出口をふさがない
  const statusMsg = E.saved
    ? `<p class="sub" style="margin:0">${esc(TXT.examSaved(sc.pending ? "" : `${total} / 14点`))}</p>`
    : left
      ? `<p class="sub" style="margin:0;color:var(--ng)">自分で採点する質問が、あと${left}つあります。質問ごとに「合っていた／違っていた」を押してください。</p>`
      : `<p class="sub" style="margin:0">自分で採点が終わりました。「記録する」を押す前なら直せます。</p>`;
  // 1行＝1問。記録が済んだら押せる形（「›」）にして、その問題の英文と和訳（②）へ。採点の前に答えや和訳を見せないように、記録の前は押せない
  const row = (id, head, color, text) => {
    const in_ = `<span class="rt">${head ? `<span>${head}</span>` : ""}${titleHtml(id)}</span><span class="sub"${color ? ` style="color:var(--${color})"` : ""}>${text}${E.saved ? "　›" : ""}</span>`;
    return E.saved ? `<button class="r rbtn" data-act="toRead" data-id="${esc(id)}">${in_}</button>` : `<div class="r">${in_}</div>`;
  };
  return `<div class="stack">
    <div class="lab">本番の形 No.${E.e.no} の結果</div>
    <h1>${total}<span class="sub" style="font-size:18px"> / 14 点</span></h1>
    ${E.rate ? `<p class="sub" style="margin:0">${esc(TXT.examEndRate(fmtRate(E.rate)))}</p>` : ""}
    <div class="stats"><div class="card"><div class="lab">(1) 対話</div><b>${E.p1}<span class="sub"> / 8</span></b><span class="sub">正答率 ${Math.round(E.p1 / 8 * 100)}%</span></div>
      <div class="card"><div class="lab">(2) スピーチ</div><b>${sc.pt}<span class="sub"> / 6</span></b><span class="sub">${left ? '自分で採点 <span class="ib">あと' + left + "</span>" : "正答率 " + Math.round(sc.pt / 6 * 100) + "%"}</span></div></div>
    <h2>(1) の答え${E.saved ? ` <span class="sub">${esc(TXT.examRows)}</span>` : ""}</h2>
    <div class="textlist">${E.res.map((x, k) => row(x.id, "ABCD"[k] + "・", x.ok ? "ac" : "ng", x.ok ? "正解" : `不正解<span class="ib">（正解：${ITEMS[x.id].answer}）</span>`)).join("")}</div>
    <h2>(2) の答え</h2>
    ${E.saved ? `<div class="textlist">${row(it2.id, "", "", sc.pending ? "" : `${sc.pt} / 6点`)}</div>` : ""}
    <div class="qset">${it2.questions.map(q => vQBlock(it2, q, st2, false)).join("")}</div>
    ${statusMsg}
    <button class="btn big pri" data-act="examSave" ${left ? "disabled" : ""}>${E.saved ? "一覧へ戻る" : "記録する"}</button>
    <p class="small">${esc(TXT.boxHow(boxGap(dayKey()) === 7 ? "1週間" : boxGap(dayKey()) + "日") + (E.saved ? "" : TXT.examHow))}</p>
  </div>`;
}

// 自己採点の途中管理（すべて単一トランザクション内で原子的に処理）
// s.draft＝ホームに「続ける」を出す途中・s.draftMore＝取ってある、ほかの途中。1つ終わると、次の1つが s.draft に上がる。
// ほかの採点の途中を、のこり0点で黙って閉じる所は無い＝閉じるのは、本人が「記録して閉じる」を押したときだけ。
// どの採点かは番号（ansId）で見分ける。t は「続ける」を出す版の古い決まり（t が draftEnd より後の物だけが生きている）に合わせるために付ける
const draftId = d => d.ansId || (d.kind || "q") + "-" + (d.t || 0);
const draftsOf = s => [s.draft, ...(Array.isArray(s.draftMore) ? s.draftMore : [])].filter(isObj);
const hasDraft = (s, id) => draftsOf(s).some(d => draftId(d) === id);
// その採点は、もう済んだか：記録した印がある／一度は途中として保存した（kept）のに、もう無い（ほかのタブで記録した）
const draftOver = (s, id, kept) => hasAnsDone(s, id) || (!!kept && !hasDraft(s, id));
const knownDraft = d => isObj(d) && !!ITEMS[d.id] && (d.kind !== "exam" || d.ids.every(id => ITEMS[id]));
const examId = E => E.ansId || (E.ansId = fbRid());
const draftStamp = () => Math.max(Date.now(), (S.draftEnd || 0) + 1, (S.draft ? S.draft.t || 0 : 0) + 1);
function putDraft(s, d) {   // 同じ採点なら入れ替え・別の採点の途中は、後ろに取っておく
  s.draftMore = draftsOf(s).filter(x => draftId(x) !== draftId(d));
  s.draft = Object.assign(d, { t: Math.max(d.t || 0, (s.draftEnd || 0) + 1) });
}
function nextDraft(s, left) {
  const d = left.find(knownDraft) || left[0] || null;
  s.draftMore = left.filter(x => x !== d);
  s.draft = d && Object.assign(d, { ansId: draftId(d), t: Math.max(d.t || 0, (s.draftEnd || 0) + 1) });
}
function endDraft(s, id) {
  const all = draftsOf(s), mine = all.find(d => draftId(d) === id);
  if (!mine) return;
  s.draftEnd = Math.max(s.draftEnd || 0, mine.t || 0);
  nextDraft(s, all.filter(d => d !== mine));
}
function putExamDraft(s, E) {
  if (!E.sz1Recorded) recordExamSz1Into(s, E.res, examId(E));
  putDraft(s, makeExamDraft(E));
}
function makeQDraft(it, st, mode, label, t) {
  return { kind: "q", id: it.id, inputs: cloneObj(st.inputs), self: cloneObj(st.self), paper: !!st.paper, conf: st.conf || null, mode, label: label || "", ansId: st.ansId || fbRid(), t };
}
function makeExamDraft(E) {
  const id = E.e.sz2, st = E.st[id];
  const rVal = isNum(E.rate) && E.rate > 0 ? clampRate(E.rate) : null;
  return { kind: "exam", id, inputs: cloneObj(st.inputs), self: cloneObj(st.self), paper: !!st.paper, no: E.e.no, ids: [...E.e.sz1, id], p1: E.p1, res: cloneObj(E.res), rate: rVal, sz1Recorded: true, ansId: examId(E), t: E.draftT || draftStamp() };
}
function saveExamInto(s, E, force) {
  const it2 = ITEMS[E.e.sz2], st2 = E.st[it2.id], sc = sz2Score(it2, st2);
  if ((sc.pending && !force) || E.saved) return "skip";
  const myId = examId(E);
  if (draftOver(s, myId, E.kept)) return "already";
  endDraft(s, myId); markAnsDoneInto(s, myId);
  if (!E.sz1Recorded) recordExamSz1Into(s, E.res, myId);
  addRecordTo(s, it2.id, sc.pt === 6, "exam", "exam", { pt: sc.pt });
  s.exams = s.exams || {};
  const ids = [...E.e.sz1, E.e.sz2], total = E.p1 + sc.pt, prev = s.exams[E.e.no], same = prev && String(prev.ids) === String(ids);
  const rVal = isNum(E.rate) && E.rate > 0 ? clampRate(E.rate) : null;
  s.exams[E.e.no] = { best: same ? Math.max(total, prev.best) : total, last: total, n: (prev ? prev.n : 0) + 1, t: Date.now(), rate: rVal, ids };
  return "ok";
}
function closeDraftInto(s, d) {   // のこりを0点にして記録する（「記録して閉じる」だけが呼ぶ）
  const id = draftId(d);
  if (!knownDraft(d)) { endDraft(s, id); return; }
  const it = ITEMS[d.id], st = draftState(d, it);
  if (d.kind === "exam") {
    const E = { e: { no: d.no, sz1: d.ids.slice(0, 4), sz2: d.id }, st: { [d.id]: st }, p1: d.p1, res: d.res, rate: isNum(d.rate) && d.rate > 0 ? d.rate : null, saved: false, sz1Recorded: d.sz1Recorded !== false, ansId: id, kept: true };
    saveExamInto(s, E, true);
  } else {
    const sc = sz2Score(it, st);
    endDraft(s, id);
    if (!hasAnsDone(s, id)) {
      addRecordTo(s, it.id, sc.pt === 6, d.conf, d.mode || "practice", { pt: sc.pt });
      markAnsDoneInto(s, id);
    }
  }
}
async function draftSave() {
  if (!isOwner) return { ok: false, reason: "not_owner" };
  const E = V, q = E.name === "q", st = E.st;
  let put = null, id = "";
  if (q) {
    const it = curItem();
    if (it.type !== "sz2-fill" || !st.done || st.recorded) return { ok: true };
    const t = st.draftT || (st.draftT = draftStamp());
    id = st.ansId || (st.ansId = fbRid());
    put = s => putDraft(s, makeQDraft(it, st, E.mode, E.label, t));
  } else if (E.name === "examEnd" && !E.saved) {
    id = examId(E);
    put = s => putExamDraft(s, E);
  } else return { ok: true };
  let already = false;
  const res = await commitState(s => {
    if (draftOver(s, id, (q ? st : E).kept)) { already = true; return false; }
    put(s);
  });
  if (already) {
    if (q) st.recorded = true; else E.saved = true;
    return { ok: true, already: true };
  }
  if (res.ok) { if (q) st.kept = true; else E.sz1Recorded = E.kept = true; }
  return res;
}
async function closeDraft(d) {
  let missed = false;
  const res = await commitState(s => {
    const cur = draftsOf(s).find(x => draftId(x) === draftId(d));
    if (!cur) { missed = true; return false; }
    closeDraftInto(s, cur);
  });
  return res.ok && !missed;
}
function draftState(d, it) {
  const st = Object.assign(freshQ(), { inputs: cloneObj(d.inputs || {}), self: cloneObj(d.self || {}), paper: !!d.paper, conf: d.conf || null, done: true, ansId: draftId(d), kept: true, draftT: d.t });
  gradeSz2(it, st);
  // 前の版で「違っていた」を押した質問が、いまの採点では全部の空欄が合う（紙に書いたとき・足した別解・逆の順）＝正解にそろえる。残すと、直すボタンの無い0点になる
  for (const q of it.questions) if (q.blanks.every((_, k) => (st.grade[q.no + "-" + k] || {}).ok)) delete st.self[q.no];
  if (d.kind !== "exam") markEmpty(it, st);   // 本番の形は、まだ聞いていなければ、開いたときに聞く（「記録して閉じる」では、のこりと同じく0点になる）
  return st;
}
function vDraft() {
  const d = S.draft;
  if (!knownDraft(d)) return "";
  const dis = isOwner ? "" : " disabled", more = S.draftMore.filter(knownDraft).length;
  return `<div class="notice ac stack"><b>${esc(d.kind === "exam" ? TXT.draftExam(d.no) : TXT.draftQ(d.id))}</b><span class="sub">${esc(TXT.draftNote + (more ? TXT.draftMore(more) : ""))}</span>
    <div class="row"><button class="btn sm pri" data-act="draftGo"${dis}>${esc(TXT.draftGo)}</button><button class="btn sm" data-act="draftClose"${dis}>${esc(TXT.draftClose)}</button></div></div>`;
}
// 記述で自分で採点がのこっている（答えた・まだ記録していない・押していない質問がある）＝②へ・次へ・結果を見るを止める。
// 見るだけのタブは採点のボタンが押せないので止めない（isOwner）。✕でやめるときは止めない（途中のまま残す＝quit）。
function selfGradeLeft() {
  if (V.name !== "q" || !isOwner) return false;
  const it = curItem(), st = V.st;
  return it.type === "sz2-fill" && st.done && !st.recorded && sz2Score(it, st).pending > 0;
}
// 答える前に「和訳」をオンにしていたら、答えたあとの「✓ 和訳」（全文と質問の和訳をいっしょに）もオンでそろえる
// ＝ボタンの見た目と質問の和訳の表示をずらさない
function syncJaOnDone(it, st) { if (hasFullJa(it)) st.showFullJa = !!st.showJa; }
const SELF_LEFT_MSG = "先に、質問ごとに「合っていた／違っていた」を押してください";
async function recordPendingSz2() {
  if (V.name !== "q") return true;
  const it = curItem(), st = V.st;
  if (it.type !== "sz2-fill" || !st.done || st.recorded) return true;
  const sc = sz2Score(it, st);
  let already = false;
  const res = await commitState(s => {
    if (draftOver(s, st.ansId, st.kept)) { already = true; return false; }
    endDraft(s, st.ansId);
    addRecordTo(s, it.id, sc.pt === 6, st.conf, V.mode, { pt: sc.pt });
    markAnsDoneInto(s, st.ansId);
  });
  if (!res.ok && !already) return false;
  st.recorded = true;
  const r = V.results.find(x => x.id === it.id); if (r) Object.assign(r, { ok: sc.pt === 6, pt: sc.pt });
  return true;
}
async function saveExam(E, force) {
  const it2 = ITEMS[E.e.sz2], st2 = E.st[it2.id], sc = sz2Score(it2, st2);
  if ((sc.pending && !force) || E.saved) return false;
  let status = "skip";
  const res = await commitState(s => {
    status = saveExamInto(s, E, force);
    if (status === "skip" || status === "already") return false;
  });
  if (!res.ok) return false;
  if (status === "already" || status === "ok") {
    E.sz1Recorded = true;
    E.saved = true;
    return status === "ok";
  }
  return false;
}

// ---------- 押したときの動き ----------
function fbReset() {
  const f = fbState();
  f.open = false; f.kind = ""; f.text = "";
}
const ACT = {
  async save() { await savePack(); },
  // 保存し直す＝消さずに、1本ずつ大きさを照らして壊れたものだけ取り直す（途中で切れても、いまの保存で使い続けられる）。
  // 壊れた・切れたの判定は savePack の goodAudio（0バイト・HTML・pack.json の大きさと SHA-256 を照合）。
  async resave() { await savePack(); },
  async takeover() { await takeoverOwner(); },
  toggleJa() { if (V.name !== "q" || !hasPracticeJa(curItem())) return; V.st.showJa = !V.st.showJa; render(); },
  // 答えたあとの「和訳」は1つ＝全文の和訳と質問の和訳をいっしょに出し入れ
  toggleFullJa() { if (V.name !== "q" || !V.st.done || !hasFullJa(curItem())) return; V.st.showFullJa = !V.st.showFullJa; V.st.showJa = V.st.showFullJa; render(); },
  // ②へ：解説の画面（q）・結果の画面（end）・本番の結果（examEnd）から、同じ問題の②を開く。「戻る」で元の画面へ（ret）。
  // 記述で自分で採点がのこっているときは先に採点してもらう（のこりを0点にしない）・のこりが無ければ「次へ」と同じく記録してから
  async toRead(d) {
    if (!ITEMS[d.id] || (V.name === "examEnd" && !V.saved)) return;   // 本番の結果は、記録が済むまで答えも和訳も見せない
    if (V.name === "q") {
      if (selfGradeLeft()) { toast(SELF_LEFT_MSG); showSelfLeft(); return; }
      if (isOwner && !(await recordPendingSz2())) { render(); return; }
    }
    stopAudio();
    V.backY = window.scrollY;   // 戻ったときに、読んでいた所から続ける
    ACT.shadow(d, null, V);
  },
  install() { if (installEvt) { installEvt.prompt(); installEvt = null; render(); } },
  settings() { go({ name: "settings" }); },
  back() { go({ name: TAB }); },
  home() { TAB = "home"; keepAwake(false); go({ name: "home" }); },
  async accent(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const idx = +d.i;
    if (!Number.isInteger(idx) || idx < 0 || idx >= ACCENTS.length) return;
    const res = await commitState(s => { s.settings.accent = idx; });
    if (res.ok) render();
  },
  async today() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    let t = pickToday();
    let left = t.ids.filter(id => !t.done.includes(id));
    if (!left.length) {
      const res = await commitState(s => { s.today = null; });
      if (!res.ok) return;
      S.today = null;
      t = pickToday();
      left = t.ids;
    }
    startSession(left, "today", "今日の3問");
  },
  box() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    // まだ日の来ていない問題が混ざるときは、見出しで分かるようにする
    const ids = boxTurn().slice(0, BOX_ONCE);
    startSession(ids, "box", ids.some(id => !isDue(id)) ? TXT.boxEarly : "苦手の箱");
  },
  boxOne(d) { if (ITEMS[d.id] && inBox(d.id)) startSession([d.id], "box", "苦手の箱"); },   // 結果の画面の「苦手の箱から1問」
  kind(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    startSession(pickKind(d.kind, d.kind === "sz2" ? 1 : 5), "practice", (KINDS.find(k => k.key === d.kind) || {}).label);
  },
  // ✕と端末の「戻る」：自分で採点がのこっていれば、途中のまま残す（0点にしない・続きはホームの「続ける」から＝本番の結果と同じ・12/26 検証A 中2）
  async quit() {
    const E = V, left = selfGradeLeft();
    if (left) { if (!(await draftSave()).ok) return; if (V !== E) return; }
    else if (isOwner) await recordPendingSz2();
    stopAudio(); keepAwake(false); go({ name: TAB }); if (left && !E.st.recorded) toast(TXT.draftLater, 4000);
  },
  pick(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    if (V.name === "exam") {
      const it = ITEMS[V.e.sz1[V.k]], st = V.st[it.id];
      if (st.done) return;
      st.sel = togglePick(st.sel, d.m, null);
      vibe(); render(); return;
    }
    if (V.st.done || V.st.submitting) return;   // 確定待ちに選び直させない（保存した正誤と解説をずらさない）
    V.st.sel = togglePick(V.st.sel, d.m, null);
    vibe(); render(); seeAbove(document.querySelector('.choice[aria-pressed="true"]'));
  },
  async play() {
    if (isLoopView()) {   // 流し聞き・②〜④＝一時停止と続き
      if (V.name === "shadow" && !V.started) { if (V.sents) { V.one = false; ACT.shadowStart(); } return; }
      V.paused = !V.paused;
      if (V.paused) au.pause();
      else if (V.stalled) unlockAudio();   // 鳴らせなかったあと＝押した中で解錠してから、同じ所を鳴らし直す（ループが続ける）
      else if (pending) { const p = au.play(); if (p && p.catch) p.catch(() => { if (pending) failPlay(); }); }
      mountPlayer(vPlayer()); paintPlayer();
      return;
    }
    if (!au.paused && curFile) { au.pause(); return; }   // curFile が空＝解錠の無音が鳴っているだけ（止めずに問題の音声へ）
    const it = curItem(), st = V.st;
    const file = mainFile(it);
    const onQ = !!it.audio.q && curFile === it.audio.q.file;
    // 途中で止めた続き（文のタップのあとは続きではなく頭から）。質問を途中で止めたときは、その質問の続き（終わりまで聞いたあとは、スピーチへ進む）
    if (st.on && !lastSeg && au.currentTime > 0 && !au.ended && (onQ || (curFile === file && au.currentTime < (au.duration || 1e9) - 0.2))) { au.play().catch(playErr); return; }
    if (!onQ || !st.plays || st.full) st.wait = true;   // 質問からスピーチへ進むときの数え方は「スピーチから」（fromTop）と同じ
    await playFile(file);
  },
  // 最初から再生・スピーチから＝いつ押しても、本文（対話かスピーチ）の頭から鳴らす（止まっているとき・鳴り終わったあとも）。質問の頭からは「質問から」（playQ）。
  // 聞いた回数（右上の丸）に数えるのは、はじめてのときと、終わりまで聞いたあとだけ＝途中で頭に戻しただけでは増やさない
  async fromTop() {
    if (V.name !== "q" || V.review || V.st.done) return;
    const st = V.st, file = mainFile(curItem());
    if (!st.plays || st.full) st.wait = true;
    await playFile(file);
  },
  async playQ() { const it = curItem(); V.st.qplays++; V.st.wait = false; await playFile(it.audio.q.file); },
  back5() {   // いまの問題の音声を鳴らしているときだけ
    const it = curItem();
    if (!curFile || !Object.values(it.audio || {}).some(a => a.file === curFile)) return;
    au.currentTime = Math.max(0, au.currentTime - 5); if (au.paused) au.play().catch(playErr);
  },
  rate() { rateOpen = !rateOpen; mountPlayer(vPlayer()); paintPlayer(); },
  // 速さを選ぶ＝端末に保存（次に開いても続く）・鳴っている音にもすぐ効かせる
  async setRate(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const x = +d.r; if (!DISP.includes(x)) return; const r = clampRate(toReal(x));   // d.r は表示の値
    const res = await commitState(s => { s.settings.rate = r; s.settings.rateMine = true; });
    if (!res.ok) return;
    ratePreview = null; pendingRate = null;
    rateFix = 0; applyRate();
    if (hasPlayer()) { mountPlayer(vPlayer()); paintPlayer(); } else render();
  },
  flowStart(d) {
    const wk = Date.now() - 7 * 864e5;
    const reg = (S.flow || []).filter(id => ITEMS[id]);
    const recent = reg.filter(id => S.rec[id] && S.rec[id].last >= wk);
    const ids = recent.length && !(d && d.all) ? recent : reg;
    if (!ids.length) { toast("登録したスピーチがありません"); return; }
    unlockAudio();   // 押した中で同期に（自動再生制限の解除）
    go({ name: "flowPlay", ids, i: 0, round: 1, paused: false });
    runFlow();
  },
  flowJump(d) { V.i = +d.i; V.paused = false; unlockAudio(); runFlow(); mountPlayer(vPlayer()); },
  flowNext() { V.i = (V.i + 1) % V.ids.length; if (V.i === 0) V.round++; V.paused = false; unlockAudio(); runFlow(); mountPlayer(vPlayer()); },
  // ②〜④の画面＝開いた時点では鳴らさない（まず読む）。▶ か文を押すと始まる
  shadow(d, el, ret = null) {   // ret＝✕で戻る画面（解説・結果から来たとき）。無ければ「聞いて読む」のタブへ
    if (!ITEMS[d.id]) return;
    const list = V.name === "flow" ? V : null; if (list) V.backY = window.scrollY;   // 一覧から来た＝戻ったとき、開いていた所・見ていた所のまま
    go({ name: "shadow", id: d.id, ids: [d.id], i: 0, k: 0, round: 1, paused: true, started: false, sents: null, phase: "prep", mode: "read", showEn: true, showJa: true, gap: true, one: false, ret, list });
    keepAwake(true);
    runShadow();
  },
  shadowStart() { V.started = true; V.paused = false; unlockAudio(); runShadow(); mountPlayer(vPlayer()); paintLoop(); },
  shadowJump(d) { if (!V.sents) return; V.k = +d.k; V.one = V.mode === "read"; ACT.shadowStart(); },
  shadowAgain() { if (!V.sents) return; if (V.k >= V.sents.length) V.k = 0; V.one = V.mode === "read"; ACT.shadowStart(); },
  shadowMode(d) {
    if (!TXT.modeName[d.m] || V.mode === d.m) return;
    if (V.sents) stopAudio();   // 文の区切りを調べている途中は止めない（止めると区切りが入らない）
    const show = { read: [true, true], over: [true, false], shadow: [false, false] }[d.m];
    Object.assign(V, { mode: d.m, started: false, paused: true, one: false, k: 0, round: 1, phase: V.sents ? "ready" : "prep", showEn: show[0], showJa: show[1] });
    render();
  },
  togEn() { if (V.mode === "over") return; V.showEn = !V.showEn; render(); },
  togJa() { V.showJa = !V.showJa; render(); },
  togGap() { V.gap = !V.gap; render(); },
  more(d) { (V.open ||= {})[d.k] = true; newScene(); render(); },   // 一覧の「もっと見る」。押した所に次の行が来る＝二度押しで、その行を開かない
  loopStop() {
    const ret = V.name === "shadow" ? V.ret : null, list = V.list;
    stopAudio();
    if (ret) { keepAwake(ret.name === "q"); go(ret); if (ret.backY) window.scrollTo(0, ret.backY); return; }   // 元の流れ（解説の「次へ」・結果の画面）へ、離れた所のまま戻る
    keepAwake(false); TAB = "flow"; go(list || { name: "flow" }); if (list) window.scrollTo(0, list.backY || 0);
  },
  async line(d) {
    const it = curItem(), rows = lineRows(it), s = rows[+d.k];
    if (!s) return;
    if (rows.length > 1) document.querySelectorAll(".ln").forEach((b, k) => b.classList.toggle("now", k === +d.k));
    await playFile(mainFile(it), s.start, s.end);
  },
  // 3段の解説：聞くボタン（data-xb＝readExplain の plays の名前・末尾の "~" はゆっくり）と、押した文だけ
  xpPlay(d) {
    const x = explainOf(curItem()), slow = d.xb.endsWith("~"), sids = x && x.plays[slow ? d.xb.slice(0, -1) : d.xb];
    if (!sids) return;
    runXp(d.xb, sids[0], spansOf(x, sids), slow);
    const c = document.querySelector(`[data-xp] [data-cap="${CSS.escape(d.xb)}"]`);
    if (c && !c.hidden) showXp(c);   // ボタンの下に出る英文が、下のプレイヤーに隠れないように
  },
  xpLine(d) {
    const x = explainOf(curItem()), s = x && x.by[d.sid];
    if (s) runXp(d.xb, d.sid, [{ start: s.start, end: s.end }], false);
  },
  // 解説の「和訳」の出し入れ（描き直さない＝押したボタンも読んでいる所も動かない）。次の問題でも同じ
  xpJa(d, el) {
    const on = V.xpJa = V.xpJa === false, root = el.closest("[data-xp]");
    if (root) root.classList.toggle("noJa", !on);
    el.classList.toggle("on", on); el.setAttribute("aria-pressed", String(on)); el.textContent = (on ? "✓ " : "") + "和訳";
  },
  // 「この解説が分からない」＝「問題の誤りを知らせる」と同じ欄を、種類を選んだ形で開く
  xpUnclear() { const f = fbState(); fbTake(); f.open = true; f.kind = FB_UNCLEAR; render(); showXp(".fbf"); },
  async answer(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const it = curItem(), st = V.st, V0 = V, mode = V.mode, label = V.label;   // 押した時点の画面で固定（確定待ちに画面が変わっても、その試行の記録として書く）
    if (st.done || st.submitting || (st.paper && it.type === "sz2-fill" && tooSoon(st.at))) return;   // 紙に書くときの「答えを見る」は、問題が出てすぐ押せる＝前の問題の「次へ」の二度押しで開かないように
    st.submitting = true;
    document.querySelectorAll("[data-in]").forEach(i => { i.disabled = true; });   // 押した時点の解答で固定（本番と同じ扱い）
    mountPlayer(vPlayer()); paintPlayer();
    try {
      stopAudio();
      const ansId = st.ansId || (st.ansId = fbRid()), conf = d.c;
      if (it.type === "sz1-pick") {
        const ok = st.sel === it.answer, cheer = ok ? cheerOf(it.id, conf, mode) : "";
        let already = false;
        const res = await commitState(s => {
          if (hasAnsDone(s, ansId)) { already = true; return false; }
          addRecordTo(s, it.id, ok, conf, mode);
          markAnsDoneInto(s, ansId);
          if (mode === "today" && s.today && !s.today.done.includes(it.id)) s.today.done.push(it.id);
        });
        if (!res.ok) { st.submitting = false; render(); return; }
        if (!already) vibe(ok ? 20 : 8);
        if (!already && ok) okTone();
        st.conf = conf; st.done = true; st.doneAt = performance.now(); st.recorded = true; st.cheer = cheer; syncJaOnDone(it, st);
        if (!already || !V0.results.some(x => x.id === it.id)) V0.results.push({ id: it.id, ok, conf, st });   // st＝結果の画面から、答えた時のまま見返すため
        st.submitting = false; st.pop = ok && !already; newScene(); render(); st.pop = false; revealXp();
        return;
      }
      const snapInputs = cloneObj(st.inputs || {});
      const tmp = Object.assign({}, st, { inputs: snapInputs, grade: null, conf, ansId });
      gradeSz2(it, tmp); markEmpty(it, tmp);
      const sc = sz2Score(it, tmp);
      const needDraft = sc.pending > 0, cheer = cheerOf(it.id, conf, mode);   // 自分で採点して満点になったときも、同じ一言を出す
      const draftT = needDraft ? draftStamp() : 0;
      let already = false;
      const res = await commitState(s => {
        if (hasAnsDone(s, ansId)) { already = true; return false; }
        if (mode === "today" && s.today && !s.today.done.includes(it.id)) s.today.done.push(it.id);
        if (!needDraft) {
          addRecordTo(s, it.id, sc.pt === 6, conf, mode, { pt: sc.pt });
          markAnsDoneInto(s, ansId);
        } else putDraft(s, makeQDraft(it, tmp, mode, label, draftT));
      });
      if (!res.ok) { st.submitting = false; render(); return; }
      st.inputs = snapInputs;
      st.grade = tmp.grade; st.self = tmp.self;
      st.conf = conf;
      if (!already && sc.pt === 6) okTone();
      st.done = true; st.doneAt = performance.now(); st.cheer = cheer; syncJaOnDone(it, st);
      if (!needDraft || already) st.recorded = true;
      else { st.draftT = draftT; st.kept = true; }
      if (!already || !V0.results.some(x => x.id === it.id)) V0.results.push({ id: it.id, ok: sc.pt === 6, pt: sc.pt, pending: sc.pending, conf, st });
      st.submitting = false; st.pop = sc.pt === 6 && !already; newScene(); render(); st.pop = false; revealXp();
    } finally {
      st.submitting = false;
    }
  },
  async self(d, el) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const y0 = el && el.getBoundingClientRect ? el.getBoundingClientRect().top : null;
    const st = V.name === "examEnd" ? V.st[ITEMS[V.e.sz2].id] : V.st;
    if (V.name === "examEnd" && (V.saved || emptyLeft(V).length)) return;   // 記録したあとは変えない・書いていない質問をどうするか聞いている間は、まだ採点しない
    if (V.name === "q" && st.recorded) { toast("記録したあとは変えられません"); return; }
    const q = +d.q, nextVal = d.v === "1", it = V.name === "examEnd" ? ITEMS[V.e.sz2] : curItem(), qq = it.questions.find(z => z.no === q), blank = !!qq && isEmptyQ(qq, st);
    if (blank && st.self[q] === false) return;   // 空のままの質問は、聞かない（ボタンも出していない）
    const prevSelf = cloneObj(st.self);
    const curVal = q in st.self ? st.self[q] : undefined;
    st.self[q] = togglePick(curVal, nextVal, blank ? false : null);   // 前の版で「合っていた」を押した、空のままの質問を取り消した＝0点に戻す（決まらないままにすると、押すボタンが無いのに「のこり」に数えられる）
    vibe();
    const ok = (await draftSave()).ok;
    if (!ok && !V.saved && !(V.name === "q" && st.recorded)) {
      st.self = prevSelf;
    }
    render();
    // 押したボタンを同じ位置に保つ（上の文が短くなっても画面が飛ばない）
    if (y0 != null) {
      const b = document.querySelector(`[data-act="self"][data-q="${q}"][data-v="${d.v}"]`);
      if (b) window.scrollBy(0, b.getBoundingClientRect().top - y0);
    }
  },
  // ホームの「自己採点の途中」：続ける＝採点画面へ戻る／記録して閉じる＝残りを0点として記録
  draftGo() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const d = S.draft;
    if (!knownDraft(d)) return;
    const st = draftState(d, ITEMS[d.id]);
    if (d.kind === "exam") {
      const rateVal = isNum(d.rate) && d.rate > 0 ? clampRate(d.rate) : null;
      go({ name: "examEnd", e: { no: d.no, sz1: d.ids.slice(0, 4), sz2: d.id }, st: { [d.id]: st }, p1: d.p1, res: cloneObj(d.res), saved: false, sz1Recorded: d.sz1Recorded !== false, rate: rateVal, ansId: draftId(d), kept: true, draftT: d.t });
    } else {
      const sc = sz2Score(ITEMS[d.id], st);
      go({ name: "q", mode: d.mode || "practice", label: d.label || "", ids: [d.id], i: 0, results: [{ id: d.id, ok: sc.pt === 6, pt: sc.pt, pending: sc.pending, conf: d.conf || null, st }], st, t0: Date.now(), sec0: todaySec() });
    }
  },
  async draftClose() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const d = S.draft; if (!d) return;
    const known = knownDraft(d);
    if ((await closeDraft(d)) && known) toast("記録しました。");
    render();
  },
  report() { const f = fbState(); fbTake(); f.open = !f.open; render(); if (f.open) showXp(".fbf"); },   // 問題の「問題の誤りを知らせる」と「閉じる」
  fbOpen() { const f = fbState(); fbTake(); f.open = !f.open; render(); },   // 設定の「書く」と「閉じる」
  fbKind(d) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const kinds = V.name === "settings" ? FB_KINDS_SET : FB_KINDS_Q;
    const k = kinds[+d.k]; if (!k) return;
    fbTake();
    const f = fbState();
    f.kind = togglePick(f.kind, k, "");
    render();
  },
  async fbSave() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const r = fbBuild(); if (!r) return;
    const saved = await commitState(s => { s.reports.push(cloneObj(r)); });
    if (!saved.ok) return;
    fbReset();
    toast(FEEDBACK_URL ? TXT.fbSavedLater : TXT.fbSaved, 3500);
    render();
  },
  async fbGo() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const r = fbBuild(); if (!r) return;
    const saved = await commitState(s => { s.reports.push(cloneObj(r)); });
    if (!saved.ok) return;
    fbReset();
    render();
    toast(TXT.fbSending, 1500);
    const res = await fbSend(r);
    toast(fbMsg(res), res === "ok" ? 2600 : 4500);
    if (V.name === "settings") render();
  },
  async fbAll() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    if (fbBusy || !FEEDBACK_URL) return;
    const list = S.reports.filter(r => !r.sent); if (!list.length) return;
    fbBusy = true; render();
    let n = 0, res = "ok";
    for (const r of list) {
      if (!isOwner) { res = "fail"; break; }
      res = await fbSend(r);
      if (res !== "ok") break;
      n++;
    }   // closed・limit・つながらないで止める
    fbBusy = false;
    // 途中で止まったとき：つながらない＝残りの知らせ／受付の休み・上限＝届いた件数のあとにその知らせ
    toast(res === "ok" ? `${n}件 ${TXT.fbOk}` : n && res === "fail" ? TXT.fbAllPart(n) : (n ? `${n}件 届きました。` : "") + fbMsg(res), 4500);
    if (V.name === "settings") render();
  },
  async fbDel(d, el) {   // 2回押しで消す（3秒たつと戻る）
    if (!isOwner) { toast(roMsg(), 3500); return; }
    if (el.dataset.sure !== "1") { el.dataset.sure = "1"; newScene(); el.textContent = "もう一度押すと消えます"; setTimeout(() => { el.dataset.sure = ""; el.textContent = "消す"; }, 3000); return; }
    const res = await commitState(s => { s.reports = s.reports.filter(r => r.rid !== d.rid); });
    if (res.ok) render();
  },
  async flowReg() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const id = curItem().id;
    const res = await commitState(s => { s.flow = s.flow || []; if (!s.flow.includes(id)) s.flow.push(id); });
    if (res.ok) render();
  },
  async paper(d, el) {
    if (!isOwner) { el.checked = !!S.settings.paper; toast(roMsg(), 3500); return; }
    const chk = !!el.checked;
    const res = await commitState(s => { s.settings.paper = chk; });
    if (!res.ok) { el.checked = !!S.settings.paper; render(); return; }
    if (V.name === "q") V.st.paper = chk;
    render();
  },
  // 結果の画面の行 → その問題の解説を、答えた時のまま見返す
  again(d) {
    const x = V.name === "end" && V.results[+d.i];
    if (x && x.st && ITEMS[x.id]) openReview(x.id, x.st, V);
  },
  // ②の画面 → その問題の解説。いま解いたばかり（結果の画面から来た）なら答えた時のまま。一覧から来たときは、前の答えが記録に無い＝正解の側の解説だけ（plain）
  toXp() {
    const E = V, it = ITEMS[E.id]; if (E.name !== "shadow" || !it) return;
    stopAudio(); Object.assign(E, { started: false, paused: true, one: false, phase: E.sents ? "ready" : "prep" });
    const ret = E.ret || {}, was = ret.name === "end" ? (ret.results.find(r => r.id === E.id && r.st) || {}).st : ret.name === "examEnd" ? ret.st[E.id] : null;   // 本番の結果：採点の途中から開き直したときの対話には、答えが残っていない
    const st = was || Object.assign(freshQ(), { done: true, plain: true, paper: false, conf: null });
    if (st.plain && it.type === "sz2-fill") { for (const q of it.questions) q.blanks.forEach((b, k) => { st.inputs[q.no + "-" + k] = b.answer; }); gradeSz2(it, st); }
    openReview(E.id, st, E);
  },
  endBack() {
    const ret = V.review && V.ret; if (!ret) return;
    ret.xpJa = V.xpJa; stopAudio(); keepAwake(ret.name === "shadow"); go(ret); window.scrollTo(0, ret.backY || 0);
    if (ret.name === "shadow" && !ret.sents) runShadow();   // 文の区切りを調べている途中に離れた＝調べ直す
  },
  async next() {
    if (V.review) { ACT.endBack(); return; }
    if (tooSoon(V.st.doneAt ?? -1e9)) return;   // 「自信あり」の二度押しで、解説を見ないまま次へ進まない
    if (selfGradeLeft()) { toast(SELF_LEFT_MSG); showSelfLeft(); return; }   // のこりを黙って0点にしない（②へと同じ知らせ）
    if (isOwner && !(await recordPendingSz2())) { render(); return; }
    stopAudio();
    if (V.i + 1 < V.ids.length) { V.i++; V.st = freshQ(); newScene(); window.scrollTo(0, 0); render(); }
    else { keepAwake(false); go({ name: "end", results: V.results, mode: V.mode, label: V.label, t0: V.t0, sec0: V.sec0 }); }
  },
  // 「めやすを上げてみる？」の答え・設定で選ぶ・正解の音・休み明けの「1問だけ」
  async goalUp() {
    const a = V.ask; if (!a) return;
    const res = await commitState(s => { s.goal = { min: a.next, askAt: Date.now(), was: a.min }; }); if (!res.ok) return;
    V.ask = null; toast(TXT.goalUpDone(a.next)); newScene(); render();
  },
  async goalKeep() {
    if (!V.ask) return;
    const res = await commitState(s => { s.goal.askAt = Date.now(); }); if (!res.ok) return;
    V.ask = null; newScene(); render();
  },
  async goalSet(d) {
    const min = +d.m; if (!GOALS.includes(min)) return;
    const res = await commitState(s => { s.goal = { min, askAt: s.goal.askAt }; }); if (res.ok) render();
  },
  async okSound(d, el) {
    const on = !!el.checked, res = await commitState(s => { s.settings.okSound = on; });
    if (!res.ok) { el.checked = S.settings.okSound !== false; return; }
    if (on) okTone();   // 入れたときに、どんな音かを1回鳴らす
  },
  one() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const t = pickToday(), id = t.ids.find(x => !t.done.includes(x)); if (id) startSession([id], "today", "今日の3問");
  },
  exam(d) { go({ name: "examIntro", no: +d.no }); },
  examStart() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const e = PACK.exams.find(x => x.no === V.no);
    if (!e || draftFirst([e.sz2])) return;
    const st = {}; for (const id of [...e.sz1, e.sz2]) st[id] = freshQ();
    st[e.sz2].paper = !!S.settings.paper;
    unlockAudio();   // 押した中で同期に（自動再生制限・合図の音の AudioContext も）
    go({ name: "exam", e, st, part: 1, k: 0, paused: false, cue: "", rate: curRate() });   // 速さは始めたときの値（本番の途中では変えない）
    keepAwake(true);
    runExam();
  },
  examPause() {
    V.paused = !V.paused;
    if (!V.paused && V.held != null) { cue(V.held); V.held = null; }   // 「止まりました」から元の合図に戻す
    if (V.paused) au.pause();
    else if (V.retry) unlockAudio();   // 鳴らし直しの前に、押した中で解錠し直す
    else if (pending) startPlay(pending.tok);   // 戻せなかった＝examPlay が一時停止にして鳴らし直す
    mountPlayer(vPlayer()); paintPlayer();
  },
  examQuit(d, el) {
    if (el.dataset.sure !== "1") { el.dataset.sure = "1"; newScene(); el.textContent = "本当にやめる"; setTimeout(() => { el.dataset.sure = ""; el.textContent = "やめる"; }, 3000); return; }
    examTok++; stopAudio(); keepAwake(false); go({ name: "practice" });
  },
  async examGrade() { await examGrade(); },
  async examPaper() { await answerEmpty(true); },
  async examAsIs() { await answerEmpty(false); },
  // 本番の結果で端末の「戻る」：採点が済んでいれば、記録して一覧へ。のこっていれば、途中のまま残して一覧へ（続きはホームの「続ける」から＝記録は消えない）
  async examLeave() {
    if (!V.saved && !isOwner) { toast(TXT.stayUnsaved, 5000); return; }   // 見るだけの間は保存できない＝ここで離れると、まだ保存していない答えが消える（保存ずみの採点は、操作が移ったときに閉じてある）
    const E = V, left = !E.saved && sz2Score(ITEMS[E.e.sz2], E.st[E.e.sz2]).pending > 0;
    if (left) { if (!(await draftSave()).ok) return; }
    else if (!E.saved) { await saveExam(E); if (!E.saved) return; }
    if (V !== E) return;
    TAB = "practice"; go({ name: "practice" }); if (left && !E.saved) toast(TXT.draftLater, 4000);
  },
  // 「記録する」＝記録して、この画面にのこる（上の問題を押して、英文と和訳・解説を見られるように）。そのあとは「一覧へ戻る」
  async examSave(d, el) {
    const E = V, sc = sz2Score(ITEMS[E.e.sz2], E.st[E.e.sz2]);
    if (E.saved) { TAB = "practice"; go({ name: "practice" }); return; }
    if (sc.pending) { toast("自分で採点が終わっていない質問があります（質問ごとに「合っていた／違っていた」を押してください）"); return; }
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const y0 = el && el.getBoundingClientRect ? el.getBoundingClientRect().top : null;
    await saveExam(E);
    if (!E.saved || V !== E) return;
    newScene(); render();   // 同じ所に「一覧へ戻る」が来る＝二度押しで、結果の画面を見ないまま出ない
    const b = y0 != null && document.querySelector('[data-act="examSave"]'); if (b) window.scrollBy(0, b.getBoundingClientRect().top - y0);   // 上に行が増えても、押したボタンを同じ位置に保つ
  },
  export() {
    const data = recordJson();
    let link = "";
    if (ACT.export.url) URL.revokeObjectURL(ACT.export.url);
    try { const u = ACT.export.url = URL.createObjectURL(new Blob([data], { type: "application/json" })); link = `<a class="btn sm" data-bak href="${u}" download="${recordName()}" style="display:inline-grid;place-items:center;text-decoration:none">ファイルに保存</a>`; } catch (_) {}
    $("#ioBox").innerHTML = `<div class="stack"><textarea readonly id="ioTxt">${esc(data)}</textarea><div class="row">${link}<button class="btn sm" data-act="copy">コピー</button></div></div>`;
  },
  async copy() {
    try { await navigator.clipboard.writeText($("#ioTxt").value); toast("コピーしました"); }
    catch (_) { $("#ioTxt").select(); toast("選んだ状態にしました。長押しでコピーしてください"); return; }
    markBak("at");
  },
  // ホームの声かけ：「控えを保存」＝設定を開かずに、書き出しと同じ中身のファイルをそのまま保存する／「あとで」＝7日後まで出さない
  async bakSave() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    try { saveFile(recordName(), recordJson()); } catch (_) { toast(TXT.bakFail, 4000); return; }
    await markBak("at"); toast(TXT.bakDone, 7000); newScene(); render();
  },
  async bakLater() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const res = await markBak("ask"); if (!res.ok) { toastSave(res.why || TXT.saveFail); return; }
    newScene(); render();
  },
  importOpen() {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    $("#ioBox").innerHTML = `<div class="stack"><input type="file" accept="application/json,.json" id="ioFile"><textarea id="ioTxt" placeholder="${esc(TXT.importPh)}"></textarea><div class="row"><button class="btn sm pri" data-act="importGo">読み込む（今の記録と入れ替え）</button><button class="btn sm" data-act="importRedo" hidden>${esc(TXT.importRedo)}</button></div><p class="sub" id="ioNote" style="margin:0;color:var(--ng)" hidden>${esc(TXT.importDraft)}</p></div>`;
    // 取り込みは一本道：①ファイル・本文を用意（読み込み中は押せない・最後に選んだファイルの結果だけ使う）→②1回目で検査し、入力欄を閉じて確認だけの状態へ→③2回目で、検査した本文のまま入れ替える。「やり直す」で①へ戻る
    let seq = 0;
    $("#ioFile").addEventListener("change", async e => {
      const my = ++seq, f = e.target.files[0], txt = $("#ioTxt"), go = document.querySelector('[data-act="importGo"]');
      importReset();
      if (!txt || !go) return;
      txt.value = "";
      // 読み込み中に選び直して取り消した（空の change）＝前の読み込みは my !== seq で戻さないので、ここで押せる状態に戻す
      if (!f) { go.disabled = false; txt.readOnly = false; txt.placeholder = TXT.importPh; return; }
      go.disabled = true; txt.readOnly = true; txt.placeholder = TXT.importReading;
      try { const v = await f.text(); if (my === seq) txt.value = v; }
      catch (_) { if (my === seq) { txt.value = ""; toast(TXT.importBad(TXT.importReadFail), 4000); } }
      finally { if (my === seq) { go.disabled = false; txt.readOnly = false; txt.placeholder = TXT.importPh; } }
    });
    $("#ioTxt").addEventListener("input", importReset);
  },
  importRedo() { importReset(); },
  async importGo(d, el) {
    if (!isOwner) { toast(roMsg(), 3500); return; }
    const raw = $("#ioTxt").value;
    if (el.dataset.sure === "1" && raw !== importChecked) { importReset(); return; }   // 確認したものと本文が違えば、入れ替えずに最初から
    if (!raw.trim()) { importReset(); toast(TXT.importNone, 4000); return; }
    let x; try { x = JSON.parse(raw); } catch (_) { importReset(); toast(TXT.importBad(TXT.importCut), 6000); return; }
    // 検査は importProblem の1か所だけ。1つでも合わなければ、直さずに断り、今の記録はそのまま
    const why = importProblem(x);
    if (why) { importReset(); toast(TXT.importBad(importWhy(why)), 6000); return; }
    if (el.dataset.sure !== "1") {
      el.dataset.sure = "1"; newScene(); el.textContent = "もう一度押すと入れ替えます"; importChecked = raw;
      $("#ioTxt").readOnly = true; $("#ioFile").disabled = true;
      const rb = document.querySelector('[data-act="importRedo"]'); if (rb) rb.hidden = false;
      const n = document.getElementById("ioNote"); if (n) n.hidden = !S.draft;   // 途中の採点は、書き出したファイルに入らない
      return;
    }
    const settings = cleanSettings(x.settings);
    const mergedSettings = Object.assign({ accent: 0, paper: false }, S.settings, settings);
    if ("rate" in settings && !("rateMine" in settings)) delete mergedSettings.rateMine;
    // 今日の進み具合は、今日の分で問題が全部そろっているときだけ戻す（別の日・別の版なら作り直す）
    const t = x.today && x.today.date === dayKey() && x.today.ids.every(id => ITEMS[id]) ? { date: x.today.date, ids: x.today.ids.slice(), done: x.today.done.filter(id => x.today.ids.includes(id)) } : null;
    const exams = cloneObj(x.exams || {});
    fillLegacyExamIds(exams);
    await flushPending();   // まだ書いていない秒は、入れ替える前の記録の分＝先に書く（読み込んだ記録に足さない）
    const res = await commitState(async (s, cur, store) => {
      // 置き換える前の記録を、同じトランザクションで IDB の別キーへ1世代だけ退避（退避が書けなければ入れ替えもしない）
      await idbPut(store, { at: Date.now(), state: cloneObj(cur) }, PRE_IMPORT_KEY);
      s.settings = mergedSettings;
      s.rec = cloneObj(x.rec || {});
      s.flow = cloneObj(x.flow || []);
      s.listen = cloneObj(x.listen || {});
      s.bg = cloneObj(x.bg || {});
      s.bak = { at: Date.now(), ask: 0 };   // 読み込んだファイルが、そのまま控え
      s.goal = goodGoal(x.goal);   // 前の版のファイルには無い＝5分から
      s.reports = cloneObj(x.reports || []);
      s.exams = exams;
      s.today = t;
      s.draft = null; s.draftMore = [];
      s.ansDone = [];
    });
    if (!res.ok) { render(); return; }
    importChecked = null;
    ratePreview = null; pendingRate = null; applyRate();
    toast("読み込みました");
    render();
  },
};

// 二度押し（TWICE の所の決まり）。ほかのどの聞き手よりも先に見る。キーボードで押したとき（detail が 0）は場所が分からないので見ない
document.addEventListener("click", e => {
  const last = tapped, x = e.clientX, y = e.clientY;
  if (last && e.detail && last.scene !== scene && tooSoon(sceneAt) && Math.hypot(x - last.x, y - last.y) < 48) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  tapped = { scene, x, y };
}, true);
// 自動再生の制限対策：問題の ▶ は play() の前に保存からの読み出し（await）を挟むため、最初に押した操作で同期解錠しておく
let unlocked = false;
document.addEventListener("click", () => { clickSeq++; if (!unlocked && !pending) { unlocked = true; unlockAudio(); } }, true);
document.addEventListener("click", e => {
  // 速さのバーは、右下のボタンをもう一度押すか、バーの外を押すと閉じる（外を押した操作はそのまま効かせる）
  if (rateOpen && !e.target.closest('.ratebox, [data-act="rate"]')) { rateOpen = false; mountPlayer(vPlayer()); paintPlayer(); }
  const tab = e.target.closest("[data-tab]");
  const el0 = e.target.closest("[data-act]");
  if ((tab || el0) && uiBusy()) { e.preventDefault(); return; }   // 保存の確定待ち＝押しても何もしない
  if (tab) { TAB = tab.dataset.tab; stopAudio(); go({ name: TAB }); return; }
  const el = el0;
  if (!el || el.disabled) return;
  const f = ACT[el.dataset.act];
  if (f && el.type !== "checkbox") { e.preventDefault(); f(el.dataset, el); }
});
// 解説の見出し：開け閉めを覚える（描き直しても開いたまま）。押して開いた中身が下のプレイヤーに隠れるときは、見える所まで動かす
document.addEventListener("toggle", e => {
  const d = e.target; if (!d.matches || !d.isConnected) return;
  if (V.name === "q" && V.st && d.matches("details[data-fold]")) (V.st.open ||= {})[d.dataset.fold] = d.open;
  if (d.matches("details[data-more]")) (V.open ||= {})[d.dataset.more] = d.open;
}, true);
document.addEventListener("click", e => { if (e.target.closest("a[data-bak]")) markBak("at"); });   // 設定の「ファイルに保存」（リンクの動きはそのまま）
document.addEventListener("click", e => {
  const d = e.target.closest("details[data-fold] > summary") && e.target.closest("details[data-fold]");
  if (d && !d.open) setTimeout(() => { if (d.isConnected && d.open) showXp(d); }, 220);   // 開く動き（0.2秒）が済んでから
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.matches('input[type="checkbox"][data-act]')) {
    if (uiBusy()) { el.checked = !el.checked; return; }   // 保存の確定待ちは押す前に戻す
    ACT[el.dataset.act](el.dataset, el);
  }
  if (el.matches("input[data-rate]")) onRateInput(el, true);
});
document.addEventListener("input", e => {
  if (e.target.matches && e.target.matches("input[data-rate]")) { onRateInput(e.target, false); return; }
  if (!isOwner) return;
  if (e.target.id === "fbTxt") { fbState().text = e.target.value; return; }   // チップで描き直しても消えないように
  const el = e.target.closest("[data-in]"); if (!el) return;
  if (uiBusy() || V.grading || (V.st && V.st.submitting)) return;   // 採点・保存の確定待ちの間は解答を変えない
  const st = V.name === "exam" ? V.st[V.e.sz2] : V.st;
  if (st) st.inputs[el.dataset.in] = el.value;
  // 記述は1つ書いたら「答える」を押せる（描き直さずにボタンだけ切り替える＝入力中のキーボードを閉じない）
  if (V.name === "q" && st && !st.done && !st.paper) {
    const off = !isOwner || st.submitting || !hasSz2Input(st);
    document.querySelectorAll('#player [data-act="answer"]').forEach(b => { b.disabled = off; });
  }
});

// ホーム画面への追加（Android の Chrome）
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (V.name === "home" || V.name === "settings") render(); });

// ---------- はじまり ----------
(async () => {
  await initStorage();
  applyAccent();
  render();
  syncHist();   // ほかの画面にいるときに読み込み直された（新しい版が届いた など）＝残っている控えを片づける
  if ("serviceWorker" in navigator) {
    // 新しい版の画面（SHELL の名前が変わった sw.js）が入ったら、問題や本番の途中でなければ読み込み直す。
    // 最初の1回（まだ持ち主がいない）は入れ替えではないので読み込み直さない。名前は、公開の前に道具が中身から決める。
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloadPending) return;
      reloadPending = true;
      if (inQuestion()) toast("新しい版が届きました（ホームに戻ると入れ替わります）", 4000);   // 本番の結果画面も＝記録の前に読み込み直さない
      else location.reload();
    });
    try {
      const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      // ホーム画面のアプリは開きっぱなしで更新の確認が走りにくい＝表に戻ったときに確かめる
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    } catch (_) {}
  }
  try {
    await loadPack(true);
    render();
  } catch (e) {
    // 保存が無い・消えていた＝ネットから。それも駄目なら案内
    loadBad = true; render();
  }
  await reconcileState();
  askPersist();
  if (PACK) render();
  // 新しい版の確かめは後追い（保存済みなら、つながらない回線でも待たずに開く）
  await checkRemote();
  if (PACK && (V.name === "home" || V.name === "settings")) render();
})();

// 閉じる・裏に回るときに、残っている記録を同期トランザクションで可能な限り書き切る。
// 自己採点の残りがあるときは0点にせず途中として残す。残りが無ければ記録する
window.addEventListener("pageshow", () => { reconcileState(); });
window.addEventListener("pagehide", () => {
  studyTick();
  try {
    let extra = null, onCommitted = null;
    if (V.name === "examEnd" && !V.saved) {
      const E = V, it2 = ITEMS[E.e.sz2], st2 = E.st[it2.id], sc = sz2Score(it2, st2);
      extra = s => {
        if (!sc.pending) return saveExamInto(s, E, false) === "ok";
        if (draftOver(s, examId(E), E.kept)) return false;
        putExamDraft(s, E);
        return true;
      };
      onCommitted = () => {
        E.sz1Recorded = true;
        if (!sc.pending) E.saved = true; else E.kept = true;
        if (V.name === "examEnd") render();
      };
    } else if (V.name === "q" && curItem() && curItem().type === "sz2-fill" && V.st.done && !V.st.recorded) {
      const it = curItem(), st = V.st, sc = sz2Score(it, st), mode = V.mode, label = V.label;
      const myT = st.draftT || (st.draftT = draftStamp());
      const ansId = st.ansId || (st.ansId = fbRid());
      extra = s => {
        if (draftOver(s, ansId, st.kept)) return false;
        if (!sc.pending) {
          endDraft(s, ansId);
          addRecordTo(s, it.id, sc.pt === 6, st.conf, mode, { pt: sc.pt });
          markAnsDoneInto(s, ansId);
          return true;
        } else {
          putDraft(s, makeQDraft(it, st, mode, label, myT));
          return true;
        }
      };
      onCommitted = () => {
        if (!sc.pending) {
          st.recorded = true;
          const r = V.results.find(x => x.id === it.id);
          if (r) Object.assign(r, { ok: sc.pt === 6, pt: sc.pt, pending: 0 });
          if (V.name === "q") render();
        }
      };
    }
    syncSaveOnLeave(extra, onCommitted);
  } catch (_) {}
});
